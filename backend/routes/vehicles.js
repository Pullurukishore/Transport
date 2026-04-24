const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/vehicles
  router.get('/', async (req, res) => {
    try {
      const { transporterId } = req.query;
      const where = {};
      if (transporterId) where.transporterId = transporterId;

      const vehicles = await prisma.vehicle.findMany({
        where,
        include: { transporter: true, vehicleType: true },
        orderBy: { number: 'asc' },
      });
      res.json(vehicles);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/vehicles
  router.post('/', async (req, res) => {
    try {
      const { number, transporterId, vehicleTypeId, make, model, driverName, driverPhone } = req.body;
      if (!number || !transporterId || !vehicleTypeId) {
        return res.status(400).json({ error: 'number, transporterId, vehicleTypeId required' });
      }
      const vehicle = await prisma.vehicle.create({
        data: { number, transporterId, vehicleTypeId, make, model, driverName, driverPhone },
        include: { transporter: true, vehicleType: true },
      });
      res.status(201).json(vehicle);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/vehicles/:id
  router.put('/:id', async (req, res) => {
    try {
      const { number, transporterId, vehicleTypeId, make, model, driverName, driverPhone, isActive } = req.body;
      const data = {};
      if (number) data.number = number;
      if (transporterId) data.transporterId = transporterId;
      if (vehicleTypeId) data.vehicleTypeId = vehicleTypeId;
      if (make !== undefined) data.make = make;
      if (model !== undefined) data.model = model;
      if (driverName !== undefined) data.driverName = driverName;
      if (driverPhone !== undefined) data.driverPhone = driverPhone;
      if (isActive !== undefined) data.isActive = isActive;

      const vehicle = await prisma.vehicle.update({
        where: { id: req.params.id },
        data,
        include: { transporter: true, vehicleType: true },
      });
      res.json(vehicle);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/vehicles/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.vehicle.update({ where: { id: req.params.id }, data: { isActive: false } });
      res.json({ message: 'Vehicle deactivated' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
