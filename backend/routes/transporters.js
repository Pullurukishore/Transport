const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/transporters
  router.get('/', async (req, res) => {
    try {
      const transporters = await prisma.transporter.findMany({
        where: { isActive: true },
        include: { 
          vehicles: { include: { vehicleType: true } },
          persons: true,
          users: { select: { id: true, name: true, email: true, role: true } }
        },
        orderBy: { name: 'asc' },
      });
      res.json(transporters);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/transporters
  router.post('/', async (req, res) => {
    try {
      const { name, contact, phone, email, address } = req.body;
      if (!name) return res.status(400).json({ error: 'name is required' });
      const transporter = await prisma.transporter.create({
        data: { name, contact, phone, email, address },
      });
      res.status(201).json(transporter);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/transporters/:id
  router.put('/:id', async (req, res) => {
    try {
      const { name, contact, phone, email, address, isActive } = req.body;
      const data = {};
      if (name) data.name = name;
      if (contact !== undefined) data.contact = contact;
      if (phone !== undefined) data.phone = phone;
      if (email !== undefined) data.email = email;
      if (address !== undefined) data.address = address;
      if (isActive !== undefined) data.isActive = isActive;

      const transporter = await prisma.transporter.update({
        where: { id: req.params.id },
        data,
      });
      res.json(transporter);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/transporters/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.transporter.update({ where: { id: req.params.id }, data: { isActive: false } });
      res.json({ message: 'Transporter deactivated' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
