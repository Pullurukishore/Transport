const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/vendors
  router.get('/', async (req, res) => {
    try {
      const { location, city } = req.query;
      const where = { isActive: true };
      if (location) where.location = location;
      if (city) where.city = city;

      const vendors = await prisma.vendor.findMany({ where, orderBy: { name: 'asc' } });
      res.json(vendors);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/vendors
  router.post('/', async (req, res) => {
    try {
      const { name, address, city, location, contact, email } = req.body;
      if (!name || !address || !city) return res.status(400).json({ error: 'name, address, city required' });

      // Auto-generate vendor code
      const lastVendor = await prisma.vendor.findFirst({ where: { code: { not: null } }, orderBy: { createdAt: 'desc' } });
      let nextNum = 1;
      if (lastVendor && lastVendor.code) {
        const match = lastVendor.code.match(/VND-(\d+)/);
        if (match) nextNum = parseInt(match[1]) + 1;
      }
      const code = `VND-${String(nextNum).padStart(3, '0')}`;

      const vendor = await prisma.vendor.create({
        data: { name, code, address, city, location, contact, email },
      });
      res.status(201).json(vendor);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // GET /api/vendors/:id
  router.get('/:id', async (req, res) => {
    try {
      const vendor = await prisma.vendor.findUnique({
        where: { id: req.params.id },
        include: { requests: true, deliveries: true },
      });
      if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
      res.json(vendor);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/vendors/:id
  router.put('/:id', async (req, res) => {
    try {
      const { name, code, address, city, location, contact, email, isActive } = req.body;
      const data = {};
      if (name) data.name = name;
      if (code !== undefined) data.code = code;
      if (address) data.address = address;
      if (city) data.city = city;
      if (location !== undefined) data.location = location;
      if (contact !== undefined) data.contact = contact;
      if (email !== undefined) data.email = email;
      if (isActive !== undefined) data.isActive = isActive;

      const vendor = await prisma.vendor.update({ where: { id: req.params.id }, data });
      res.json(vendor);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/vendors/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.vendor.update({ where: { id: req.params.id }, data: { isActive: false } });
      res.json({ message: 'Vendor deactivated' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
