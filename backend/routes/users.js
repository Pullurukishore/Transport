const express = require('express');
const router = express.Router();

module.exports = function(prisma) {

  // GET /api/users
  router.get('/', async (req, res) => {
    try {
      const { role } = req.query;
      const where = {};
      if (role) where.role = role;
      const users = await prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, transporterId: true, createdAt: true },
        orderBy: { name: 'asc' },
      });
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/users
  router.post('/', async (req, res) => {
    try {
      let { name, email, password, role, transporterId } = req.body;
      if (!name || !email || !password) return res.status(400).json({ error: 'name, email, password required' });
      
      email = email.trim().toLowerCase();
      password = password.trim();

      const user = await prisma.user.create({
        data: { name, email, password, role: role || 'PURCHASE', transporterId },
        select: { id: true, name: true, email: true, role: true, transporterId: true },
      });
      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // PUT /api/users/:id
  router.put('/:id', async (req, res) => {
    try {
      const { name, email, password, role, transporterId } = req.body;
      const data = {};
      if (name) data.name = name;
      if (email) data.email = email;
      if (password) data.password = password;
      if (role) data.role = role;
      if (transporterId !== undefined) data.transporterId = transporterId;

      const user = await prisma.user.update({
        where: { id: req.params.id },
        data,
        select: { id: true, name: true, email: true, role: true, transporterId: true },
      });
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // DELETE /api/users/:id
  router.delete('/:id', async (req, res) => {
    try {
      await prisma.user.delete({ where: { id: req.params.id } });
      res.json({ message: 'User deleted' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // POST /api/users/login
  router.post('/login', async (req, res) => {
    try {
      let { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
      
      email = email.trim().toLowerCase();
      password = password.trim();

      const user = await prisma.user.findFirst({
        where: { 
          email: { equals: email, mode: 'insensitive' }, 
          password 
        }
      });
      
      if (!user) return res.status(401).json({ error: 'Invalid credentials' });
      
      // Don't send password back!
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  return router;
};
