const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/deliveries — List all deliveries
  router.get('/', async (req, res) => {
    try {
      const { vendorId } = req.query;
      const where = {};
      if (vendorId) where.vendorId = vendorId;

      const deliveries = await prisma.delivery.findMany({
        where,
        include: {
          vendor: true,
          tripStop: { include: { trip: true, request: true } },
        },
        orderBy: { deliveredAt: 'desc' },
      });
      res.json(deliveries);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/deliveries — Record delivery for a trip stop
  router.post('/', async (req, res) => {
    try {
      const { tripStopId, vendorId, deliveredQty, receivedBy, proofImage, notes } = req.body;
      if (!tripStopId || !vendorId || deliveredQty === undefined) {
        return res.status(400).json({ error: 'tripStopId, vendorId, deliveredQty required' });
      }

      // Check if delivery already exists
      const existing = await prisma.delivery.findUnique({ where: { tripStopId } });
      if (existing) {
        return res.status(400).json({ error: 'Delivery already recorded for this stop' });
      }

      const delivery = await prisma.delivery.create({
        data: {
          tripStopId,
          vendorId,
          deliveredQty: parseFloat(deliveredQty),
          receivedBy,
          proofImage,
          notes,
        },
        include: {
          vendor: true,
          tripStop: { include: { trip: true, request: true } },
        },
      });

      res.status(201).json(delivery);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
