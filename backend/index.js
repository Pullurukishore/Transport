const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── API Routes ─────────────────────────────────────────
app.use('/api/routes', require('./routes/routesMaster')(prisma));
app.use('/api/transporters', require('./routes/transporters')(prisma));
app.use('/api/transporter-persons', require('./routes/transporterPersons')(prisma));
app.use('/api/vehicle-types', require('./routes/vehicleTypes')(prisma));
app.use('/api/vehicles', require('./routes/vehicles')(prisma));
app.use('/api/vendors', require('./routes/vendors')(prisma));
app.use('/api/users', require('./routes/users')(prisma));
app.use('/api/requests', require('./routes/requests')(prisma));
app.use('/api/trips', require('./routes/trips')(prisma));
app.use('/api/exceptions', require('./routes/exceptions')(prisma));
app.use('/api/penalties', require('./routes/penalties')(prisma));
app.use('/api/deliveries', require('./routes/deliveries')(prisma));
app.use('/api/dashboard', require('./routes/dashboard')(prisma));
app.use('/api/reports', require('./routes/reports')(prisma));

// Error handling
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚛 Transport Consolidation API running on http://localhost:${PORT}`);
  console.log(`📋 Health check: http://localhost:${PORT}/health`);
});
