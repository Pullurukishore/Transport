const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // ─── GET /api/reports/vendor — Vendor-wise report ─────────
  router.get('/vendor', async (req, res) => {
    try {
      const vendors = await prisma.vendor.findMany({
        where: { isActive: true },
        include: {
          requests: { include: { route: true, vehicleType: true } },
          deliveries: { include: { tripStop: { include: { trip: true } } } },
        },
      });

      const report = vendors.map(v => ({
        vendor: { id: v.id, name: v.name, code: v.code, city: v.city },
        totalRequests: v.requests.length,
        completedRequests: v.requests.filter(r => r.status === 'COMPLETED').length,
        totalDeliveries: v.deliveries.length,
        totalDeliveredQty: v.deliveries.reduce((s, d) => s + d.deliveredQty, 0),
      }));

      res.json(report);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/reports/transporter — Transporter-wise report ─
  router.get('/transporter', async (req, res) => {
    try {
      const transporters = await prisma.transporter.findMany({
        where: { isActive: true },
        include: {
          trips: {
            include: { stops: true, penalties: true },
          },
          requests: true,
        },
      });

      const report = transporters.map(t => {
        const completedTrips = t.trips.filter(tr => tr.status === 'COMPLETED');
        const totalCost = completedTrips.reduce((s, tr) => s + (tr.actualCost || tr.estimatedCost || 0), 0);
        const totalPenalties = t.trips.reduce((s, tr) => s + tr.penalties.reduce((ps, p) => ps + p.amount, 0), 0);
        const avgUtil = t.trips.length > 0
          ? Math.round(t.trips.reduce((s, tr) => s + (tr.utilization || 0), 0) / t.trips.length)
          : 0;

        return {
          transporter: { id: t.id, name: t.name, contact: t.contact, phone: t.phone },
          totalRequests: t.requests.length,
          acceptedRequests: t.requests.filter(r => r.status !== 'REJECTED').length,
          rejectedRequests: t.requests.filter(r => r.status === 'REJECTED').length,
          totalTrips: t.trips.length,
          completedTrips: completedTrips.length,
          totalRevenue: totalCost,
          totalPenalties,
          avgUtilization: avgUtil,
        };
      });

      res.json(report);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/reports/consolidation — Consolidation report ─
  router.get('/consolidation', async (req, res) => {
    try {
      const [totalRequests, totalTrips, exceptions] = await Promise.all([
        prisma.dispatchRequest.count(),
        prisma.trip.count(),
        prisma.exception.count(),
      ]);

      const trips = await prisma.trip.findMany({
        include: { stops: true },
      });

      const avgRequestsPerTrip = trips.length > 0
        ? (trips.reduce((s, t) => s + t.stops.length, 0) / trips.length).toFixed(1)
        : 0;

      const avgUtilization = trips.length > 0
        ? Math.round(trips.reduce((s, t) => s + (t.utilization || 0), 0) / trips.length)
        : 0;

      res.json({
        totalRequests,
        totalTrips,
        consolidationRatio: totalTrips > 0 ? (totalRequests / totalTrips).toFixed(1) : 0,
        avgRequestsPerTrip: parseFloat(avgRequestsPerTrip),
        avgUtilization,
        totalExceptions: exceptions,
        trips: trips.map(t => ({
          tripNumber: t.tripNumber,
          requestCount: t.stops.length,
          utilization: t.utilization,
          status: t.status,
          createdAt: t.createdAt,
        })),
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/reports/cost — Cost report ──────────────────
  router.get('/cost', async (req, res) => {
    try {
      const trips = await prisma.trip.findMany({
        where: { status: 'COMPLETED' },
        include: {
          route: true,
          vehicleType: true,
          penalties: true,
          stops: true,
        },
      });

      const totalEstimated = trips.reduce((s, t) => s + (t.estimatedCost || 0), 0);
      const totalActual = trips.reduce((s, t) => s + (t.actualCost || 0), 0);
      const totalPenalties = trips.reduce((s, t) => s + t.penalties.reduce((ps, p) => ps + p.amount, 0), 0);

      res.json({
        summary: {
          totalTrips: trips.length,
          totalEstimatedCost: totalEstimated,
          totalActualCost: totalActual,
          totalPenalties,
        },
        trips: trips.map(t => ({
          tripNumber: t.tripNumber,
          route: t.route?.name,
          vehicleType: t.vehicleType?.label,
          requestCount: t.stops.length,
          estimatedCost: t.estimatedCost,
          actualCost: t.actualCost,
          penalties: t.penalties.reduce((s, p) => s + p.amount, 0),
          utilization: t.utilization,
          completedAt: t.completedAt,
        })),
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
