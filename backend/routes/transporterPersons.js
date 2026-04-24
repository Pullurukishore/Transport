const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/transporter-persons
  router.get('/', async (req, res) => {
    try {
      const { transporterId } = req.query;
      const where = {};
      if (transporterId) where.transporterId = transporterId;

      const persons = await prisma.transporterPerson.findMany({
        where,
        orderBy: { name: 'asc' },
      });
      res.json(persons);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/transporter-persons
  router.post('/', async (req, res) => {
    try {
      const { name, role, phone, email, transporterId } = req.body;
      if (!name || !transporterId) {
        return res.status(400).json({ error: 'name and transporterId required' });
      }
      const person = await prisma.transporterPerson.create({
        data: { name, role, phone, email, transporterId },
      });
      res.status(201).json(person);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/transporter-persons/:id
  router.put('/:id', async (req, res) => {
    try {
      const { name, role, phone, email } = req.body;
      const person = await prisma.transporterPerson.update({
        where: { id: req.params.id },
        data: { name, role, phone, email },
      });
      res.json(person);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/transporter-persons/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.transporterPerson.delete({ where: { id: req.params.id } });
      res.json({ message: 'Person deleted' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
