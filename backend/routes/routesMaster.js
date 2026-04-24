const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/routes — List all routes
  router.get('/', async (req, res) => {
    try {
      const routes = await prisma.route.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      });
      // Parse priceJson for frontend
      const parsed = routes.map(r => ({
        ...r,
        prices: JSON.parse(r.priceJson || '{}'),
      }));
      res.json(parsed);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/routes — Create route
  router.post('/', async (req, res) => {
    try {
      const { name, source, destination, prices } = req.body;
      if (!name || !source || !destination) {
        return res.status(400).json({ error: 'name, source, destination are required' });
      }
      const route = await prisma.route.create({
        data: {
          name,
          source,
          destination,
          priceJson: JSON.stringify(prices || {}),
        },
      });
      res.status(201).json({ ...route, prices: JSON.parse(route.priceJson) });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/routes/:id — Update route
  router.put('/:id', async (req, res) => {
    try {
      const { name, source, destination, prices, isActive } = req.body;
      const data = {};
      if (name) data.name = name;
      if (source) data.source = source;
      if (destination) data.destination = destination;
      if (prices) data.priceJson = JSON.stringify(prices);
      if (isActive !== undefined) data.isActive = isActive;

      const route = await prisma.route.update({
        where: { id: req.params.id },
        data,
      });
      res.json({ ...route, prices: JSON.parse(route.priceJson) });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/routes/:id — Soft delete
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.route.update({ where: { id: req.params.id }, data: { isActive: false } });
      res.json({ message: 'Route deactivated' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
