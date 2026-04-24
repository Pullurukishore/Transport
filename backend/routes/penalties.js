const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/penalties — List all
  router.get('/', async (req, res) => {
    try {
      const { tripId } = req.query;
      const where = {};
      if (tripId) where.tripId = tripId;
      const penalties = await prisma.penalty.findMany({
        where,
        include: { trip: true },
        orderBy: { createdAt: 'desc' },
      });
      res.json(penalties);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/penalties — Add penalty to trip
  router.post('/', async (req, res) => {
    try {
      const { tripId, amount, reason, proofImage, addedBy } = req.body;
      if (!tripId || !amount || !reason) {
        return res.status(400).json({ error: 'tripId, amount, reason required' });
      }
      const penalty = await prisma.penalty.create({
        data: {
          tripId,
          amount: parseFloat(amount),
          reason,
          proofImage,
          addedBy,
        },
        include: { trip: true },
      });
      res.status(201).json(penalty);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/penalties/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.penalty.delete({ where: { id: req.params.id } });
      res.json({ message: 'Penalty removed' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
