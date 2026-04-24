const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  const TRIP_INCLUDE = {
    transporter: true,
    route: true,
    vehicleType: true,
    vehicle: true,
    stops: {
      include: {
        request: { include: { vendor: true, transporter: true, route: true, vehicleType: true } },
        delivery: true,
      },
      orderBy: { sequence: 'asc' },
    },
    exceptions: true,
    penalties: true,
  };

  // Generate next trip number
  async function getNextTripNumber() {
    const lastTrip = await prisma.trip.findFirst({ orderBy: { createdAt: 'desc' } });
    if (!lastTrip) return 'TRIP-001';
    const num = parseInt(lastTrip.tripNumber.split('-')[1]) + 1;
    return `TRIP-${String(num).padStart(3, '0')}`;
  }

  // Get price from route for vehicle type
  function getPrice(route, vehicleTypeLabel) {
    try {
      const prices = JSON.parse(route.priceJson || '{}');
      return prices[vehicleTypeLabel] || 0;
    } catch { return 0; }
  }

  // ─── POST /api/trips/consolidate — Create trip from selected requests ─
  router.post('/consolidate', async (req, res) => {
    try {
      const { requestIds } = req.body;

      if (!requestIds || !Array.isArray(requestIds) || requestIds.length === 0) {
        return res.status(400).json({ error: 'requestIds array is required' });
      }

      // Fetch all selected requests
      const requests = await prisma.dispatchRequest.findMany({
        where: { id: { in: requestIds }, status: 'ACCEPTED' },
        include: { vendor: true, transporter: true, route: true, vehicleType: true },
      });

      if (requests.length === 0) {
        return res.status(400).json({ error: 'No accepted requests found with the given IDs' });
      }

      // ⚠️ BUSINESS RULE: Minimum 4 requests per trip
      const needsPriority = requests.length < 4;

      // All requests should have same transporter and route for a trip
      const transporterId = requests[0].transporterId;
      const routeId = requests[0].routeId;
      const route = requests[0].route;

      // Calculate total weight
      const totalWeight = requests.reduce((sum, r) => sum + r.weight, 0);

      // Select best vehicle type based on total weight
      const vehicleTypes = await prisma.vehicleType.findMany({ orderBy: { capacity: 'asc' } });
      let selectedVehicleType = vehicleTypes[vehicleTypes.length - 1]; // default to largest
      for (const vt of vehicleTypes) {
        if (vt.capacity >= totalWeight) {
          selectedVehicleType = vt;
          break;
        }
      }

      const vehicleCapacity = selectedVehicleType.capacity;
      const utilization = Math.round((totalWeight / vehicleCapacity) * 100);

      // ❌ OVERLOAD CHECK
      if (totalWeight > vehicleCapacity) {
        return res.status(400).json({
          error: 'OVERLOAD: Total weight exceeds vehicle capacity. Cannot proceed.',
          totalWeight,
          vehicleCapacity,
          vehicleType: selectedVehicleType.label,
        });
      }

      // Get cost from route master
      const estimatedCost = getPrice(route, selectedVehicleType.label);

      // Create the trip
      const tripNumber = await getNextTripNumber();
      let tripStatus = 'CONSOLIDATED';

      // If underutilization (< 80%), create exception
      const isUnderutilized = utilization < 80;

      const trip = await prisma.trip.create({
        data: {
          tripNumber,
          transporterId,
          routeId,
          vehicleTypeId: selectedVehicleType.id,
          totalWeight,
          vehicleCapacity,
          utilization,
          estimatedCost,
          status: needsPriority || isUnderutilized ? 'EXCEPTION' : 'VALIDATED',
          stops: {
            create: requests.map((r, i) => ({
              requestId: r.id,
              sequence: i + 1,
            })),
          },
        },
        include: TRIP_INCLUDE,
      });

      // Create exception if needed
      if (needsPriority) {
        await prisma.exception.create({
          data: {
            tripId: trip.id,
            type: 'PRIORITY',
            reason: `Trip has only ${requests.length} requests (minimum 4 required)`,
          },
        });
      }

      if (isUnderutilized) {
        await prisma.exception.create({
          data: {
            tripId: trip.id,
            type: 'UNDERUTILIZATION',
            reason: `Vehicle utilization is ${utilization}% (minimum 80% required). Total weight: ${totalWeight}T, Vehicle capacity: ${vehicleCapacity}T`,
          },
        });
      }

      // Update request statuses
      await prisma.dispatchRequest.updateMany({
        where: { id: { in: requestIds } },
        data: { status: needsPriority || isUnderutilized ? 'EXCEPTION' : 'CONSOLIDATED' },
      });

      // Fetch updated trip with exceptions
      const updatedTrip = await prisma.trip.findUnique({
        where: { id: trip.id },
        include: TRIP_INCLUDE,
      });

      res.status(201).json({
        trip: updatedTrip,
        validation: {
          totalWeight,
          vehicleCapacity,
          utilization,
          vehicleType: selectedVehicleType.label,
          estimatedCost,
          needsPriority,
          isUnderutilized,
          requestCount: requests.length,
        },
      });
    } catch (error) {
      console.error('Consolidation error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/trips — List all trips ──────────────────────
  router.get('/', async (req, res) => {
    try {
      const { status, transporterId } = req.query;
      const where = {};
      if (status) {
        if (status.includes(',')) {
          where.status = { in: status.split(',') };
        } else {
          where.status = status;
        }
      }
      if (transporterId) {
        where.transporterId = transporterId;
      }

      const trips = await prisma.trip.findMany({
        where,
        include: TRIP_INCLUDE,
        orderBy: { createdAt: 'desc' },
      });

      res.json(trips);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/trips/:id — Single trip ─────────────────────
  router.get('/:id', async (req, res) => {
    try {
      const trip = await prisma.trip.findUnique({
        where: { id: req.params.id },
        include: TRIP_INCLUDE,
      });
      if (!trip) return res.status(404).json({ error: 'Trip not found' });
      res.json(trip);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/trips/:id/approve — Approve trip ───────────
  router.post('/:id/approve', async (req, res) => {
    try {
      const { approvedBy } = req.body;
      const trip = await prisma.trip.findUnique({
        where: { id: req.params.id },
        include: { stops: true },
      });

      if (!trip) return res.status(404).json({ error: 'Trip not found' });

      const updated = await prisma.trip.update({
        where: { id: req.params.id },
        data: {
          status: 'APPROVED',
          approvedBy: approvedBy || 'Warehouse Manager',
          approvedAt: new Date(),
        },
        include: TRIP_INCLUDE,
      });

      // Update request statuses
      const reqIds = trip.stops.map(s => s.requestId);
      await prisma.dispatchRequest.updateMany({
        where: { id: { in: reqIds } },
        data: { status: 'APPROVED' },
      });

      // Approve any pending exceptions for this trip
      await prisma.exception.updateMany({
        where: { tripId: trip.id, status: 'PENDING' },
        data: { status: 'APPROVED', reviewedBy: approvedBy || 'Warehouse Manager', reviewedAt: new Date() },
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/trips/:id/reject — Reject trip ────────────
  router.post('/:id/reject', async (req, res) => {
    try {
      const { reason } = req.body;
      const trip = await prisma.trip.findUnique({
        where: { id: req.params.id },
        include: { stops: true },
      });
      if (!trip) return res.status(404).json({ error: 'Trip not found' });

      // Release requests back to ACCEPTED so they can be re-consolidated
      const reqIds = trip.stops.map(s => s.requestId);
      
      // Delete trip stops first
      await prisma.tripStop.deleteMany({ where: { tripId: trip.id } });
      
      // Delete exceptions
      await prisma.exception.deleteMany({ where: { tripId: trip.id } });

      // Delete the trip
      await prisma.trip.delete({ where: { id: trip.id } });

      // Reset requests back to ACCEPTED
      await prisma.dispatchRequest.updateMany({
        where: { id: { in: reqIds } },
        data: { status: 'ACCEPTED' },
      });

      res.json({ message: 'Trip rejected and requests released for re-consolidation' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/trips/:id/assign-vehicle — Assign vehicle ─
  router.post('/:id/assign-vehicle', async (req, res) => {
    try {
      const { vehicleId } = req.body;
      if (!vehicleId) return res.status(400).json({ error: 'vehicleId is required' });

      const trip = await prisma.trip.findUnique({ where: { id: req.params.id } });
      if (!trip) return res.status(404).json({ error: 'Trip not found' });
      if (trip.status !== 'APPROVED') {
        return res.status(400).json({ error: 'Only approved trips can have vehicles assigned' });
      }

      const updated = await prisma.trip.update({
        where: { id: req.params.id },
        data: { vehicleId },
        include: TRIP_INCLUDE,
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/trips/:id/dispatch — Dispatch trip ─────────
  router.post('/:id/dispatch', async (req, res) => {
    try {
      const trip = await prisma.trip.findUnique({
        where: { id: req.params.id },
        include: { stops: true },
      });
      if (!trip) return res.status(404).json({ error: 'Trip not found' });

      if (trip.status !== 'APPROVED') {
        return res.status(400).json({ error: 'Only approved trips can be dispatched' });
      }

      // ⚠️ BUSINESS RULE: Must have vehicle assigned
      if (!trip.vehicleId) {
        return res.status(400).json({ error: 'Vehicle must be assigned before dispatch' });
      }

      const updated = await prisma.trip.update({
        where: { id: req.params.id },
        data: { status: 'IN_PROGRESS', dispatchedAt: new Date() },
        include: TRIP_INCLUDE,
      });

      // Update request statuses
      const reqIds = trip.stops.map(s => s.requestId);
      await prisma.dispatchRequest.updateMany({
        where: { id: { in: reqIds } },
        data: { status: 'IN_PROGRESS' },
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/trips/:id/complete — Complete trip ─────────
  router.post('/:id/complete', async (req, res) => {
    try {
      const trip = await prisma.trip.findUnique({
        where: { id: req.params.id },
        include: { stops: { include: { delivery: true } }, penalties: true },
      });
      if (!trip) return res.status(404).json({ error: 'Trip not found' });

      // ⚠️ BUSINESS RULE: All stops must have delivery proof
      const undelivered = trip.stops.filter(s => !s.delivery);
      if (undelivered.length > 0) {
        return res.status(400).json({
          error: `Cannot complete: ${undelivered.length} stop(s) missing delivery proof`,
          undeliveredStops: undelivered.map(s => s.id),
        });
      }

      // Calculate actual cost = estimated + penalties
      const totalPenalties = trip.penalties.reduce((sum, p) => sum + p.amount, 0);
      const actualCost = (trip.estimatedCost || 0) + totalPenalties;

      const updated = await prisma.trip.update({
        where: { id: req.params.id },
        data: {
          status: 'COMPLETED',
          completedAt: new Date(),
          actualCost,
        },
        include: TRIP_INCLUDE,
      });

      // Update request statuses
      const reqIds = trip.stops.map(s => s.requestId);
      await prisma.dispatchRequest.updateMany({
        where: { id: { in: reqIds } },
        data: { status: 'COMPLETED' },
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
