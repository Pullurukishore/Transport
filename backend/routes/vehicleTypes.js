const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/vehicle-types
  router.get('/', async (req, res) => {
    try {
      const types = await prisma.vehicleType.findMany({ orderBy: { capacity: 'asc' } });
      res.json(types);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/vehicle-types
  router.post('/', async (req, res) => {
    try {
      const { label, capacity } = req.body;
      if (!label || !capacity) return res.status(400).json({ error: 'label and capacity required' });
      const vt = await prisma.vehicleType.create({ data: { label, capacity: parseFloat(capacity) } });
      res.status(201).json(vt);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/vehicle-types/:id
  router.put('/:id', async (req, res) => {
    try {
      const { label, capacity } = req.body;
      const data = {};
      if (label) data.label = label;
      if (capacity) data.capacity = parseFloat(capacity);
      const vt = await prisma.vehicleType.update({ where: { id: req.params.id }, data });
      res.json(vt);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/vehicle-types/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.vehicleType.delete({ where: { id: req.params.id } });
      res.json({ message: 'Vehicle type deleted' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
