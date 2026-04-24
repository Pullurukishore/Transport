const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/exceptions — List all (optionally filter by status)
  router.get('/', async (req, res) => {
    try {
      const { status } = req.query;
      const where = {};
      if (status) where.status = status;

      const exceptions = await prisma.exception.findMany({
        where,
        include: {
          trip: {
            include: {
              transporter: true,
              route: true,
              vehicleType: true,
              stops: { include: { request: { include: { vendor: true } } } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      res.json(exceptions);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/exceptions/:id/approve
  router.post('/:id/approve', async (req, res) => {
    try {
      const { reviewedBy, reviewNotes } = req.body;
      const exception = await prisma.exception.update({
        where: { id: req.params.id },
        data: {
          status: 'APPROVED',
          reviewedBy: reviewedBy || 'Warehouse Manager',
          reviewedAt: new Date(),
          reviewNotes,
        },
        include: { trip: true },
      });

      // Also move trip to VALIDATED if all exceptions approved
      const pendingExceptions = await prisma.exception.count({
        where: { tripId: exception.tripId, status: 'PENDING' },
      });

      if (pendingExceptions === 0) {
        await prisma.trip.update({
          where: { id: exception.tripId },
          data: { status: 'VALIDATED' },
        });
        // Update requests too
        const stops = await prisma.tripStop.findMany({ where: { tripId: exception.tripId } });
        await prisma.dispatchRequest.updateMany({
          where: { id: { in: stops.map(s => s.requestId) } },
          data: { status: 'VALIDATED' },
        });
      }

      res.json(exception);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/exceptions/:id/reject
  router.post('/:id/reject', async (req, res) => {
    try {
      const { reviewedBy, reviewNotes } = req.body;
      const exception = await prisma.exception.update({
        where: { id: req.params.id },
        data: {
          status: 'REJECTED',
          reviewedBy: reviewedBy || 'Warehouse Manager',
          reviewedAt: new Date(),
          reviewNotes,
        },
        include: { trip: { include: { stops: true } } },
      });

      // Release requests back to ACCEPTED
      const reqIds = exception.trip.stops.map(s => s.requestId);
      
      // Delete trip stops first
      await prisma.tripStop.deleteMany({ where: { tripId: exception.tripId } });
      await prisma.exception.deleteMany({ where: { tripId: exception.tripId } });
      await prisma.trip.delete({ where: { id: exception.tripId } });

      await prisma.dispatchRequest.updateMany({
        where: { id: { in: reqIds } },
        data: { status: 'ACCEPTED' },
      });

      res.json({ message: 'Exception rejected, trip dissolved, requests released' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
