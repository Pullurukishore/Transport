const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // Generate next request number
  async function getNextRequestNumber() {
    const lastRequest = await prisma.dispatchRequest.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    if (!lastRequest) return 'REQ-001';
    const num = parseInt(lastRequest.requestNumber.split('-')[1]) + 1;
    return `REQ-${String(num).padStart(3, '0')}`;
  }

  const INCLUDE_ALL = {
    vendor: true,
    transporter: true,
    route: true,
    vehicleType: true,
    user: { select: { id: true, name: true, email: true, role: true } },
    tripStop: { include: { trip: true } },
  };

  // ─── POST /api/requests — Create dispatch request ─────────
  router.post('/', async (req, res) => {
    try {
      const { requestType, userId, vendorId, transporterId, routeId, vehicleTypeId, weight, overDimensional, notes } = req.body;

      if (!vendorId || !transporterId || !routeId || !vehicleTypeId || !weight) {
        return res.status(400).json({ error: 'Missing required fields: vendorId, transporterId, routeId, vehicleTypeId, weight' });
      }

      const requestNumber = await getNextRequestNumber();

      const newRequest = await prisma.dispatchRequest.create({
        data: {
          requestNumber,
          requestType: requestType || 'PICKUP',
          userId: userId || 'system',
          vendorId,
          transporterId,
          routeId,
          vehicleTypeId,
          weight: parseFloat(weight),
          overDimensional: overDimensional || false,
          notes,
          status: 'REQUESTED',
        },
        include: INCLUDE_ALL,
      });

      res.status(201).json(newRequest);
    } catch (error) {
      console.error('Create request error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/requests — List all requests ────────────────
  router.get('/', async (req, res) => {
    try {
      const { status, vendorId, transporterId, routeId, requestType } = req.query;
      const where = {};

      if (status) {
        if (status.includes(',')) {
          where.status = { in: status.split(',') };
        } else {
          where.status = status;
        }
      }
      if (vendorId) where.vendorId = vendorId;
      if (transporterId) where.transporterId = transporterId;
      if (routeId) where.routeId = routeId;
      if (requestType) where.requestType = requestType;

      const requests = await prisma.dispatchRequest.findMany({
        where,
        include: INCLUDE_ALL,
        orderBy: { createdAt: 'desc' },
      });

      res.json(requests);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── GET /api/requests/:id — Single request ───────────────
  router.get('/:id', async (req, res) => {
    try {
      const request = await prisma.dispatchRequest.findUnique({
        where: { id: req.params.id },
        include: INCLUDE_ALL,
      });
      if (!request) return res.status(404).json({ error: 'Request not found' });
      res.json(request);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/requests/:id/accept — Transport team accepts ─
  router.post('/:id/accept', async (req, res) => {
    try {
      const request = await prisma.dispatchRequest.findUnique({ where: { id: req.params.id } });
      if (!request) return res.status(404).json({ error: 'Request not found' });
      if (request.status !== 'REQUESTED') {
        return res.status(400).json({ error: `Cannot accept request with status ${request.status}` });
      }

      const updated = await prisma.dispatchRequest.update({
        where: { id: req.params.id },
        data: { status: 'ACCEPTED' },
        include: INCLUDE_ALL,
      });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── POST /api/requests/:id/reject — Transport team rejects ─
  router.post('/:id/reject', async (req, res) => {
    try {
      const { reason } = req.body;
      const request = await prisma.dispatchRequest.findUnique({ where: { id: req.params.id } });
      if (!request) return res.status(404).json({ error: 'Request not found' });
      if (request.status !== 'REQUESTED') {
        return res.status(400).json({ error: `Cannot reject request with status ${request.status}` });
      }
      if (!reason) {
        return res.status(400).json({ error: 'Rejection reason is required' });
      }

      const updated = await prisma.dispatchRequest.update({
        where: { id: req.params.id },
        data: { status: 'REJECTED', rejectedReason: reason },
        include: INCLUDE_ALL,
      });
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── PUT /api/requests/:id — Update request ───────────────
  router.put('/:id', async (req, res) => {
    try {
      const { requestType, vendorId, transporterId, routeId, vehicleTypeId, weight, overDimensional, notes, status } = req.body;
      const data = {};

      if (requestType) data.requestType = requestType;
      if (vendorId) data.vendorId = vendorId;
      if (transporterId) data.transporterId = transporterId;
      if (routeId) data.routeId = routeId;
      if (vehicleTypeId) data.vehicleTypeId = vehicleTypeId;
      if (weight) data.weight = parseFloat(weight);
      if (overDimensional !== undefined) data.overDimensional = overDimensional;
      if (notes !== undefined) data.notes = notes;
      if (status) data.status = status;

      const updated = await prisma.dispatchRequest.update({
        where: { id: req.params.id },
        data,
        include: INCLUDE_ALL,
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // ─── DELETE /api/requests/:id — Delete request ────────────
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.dispatchRequest.delete({ where: { id: req.params.id } });
      res.json({ message: 'Request deleted' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
