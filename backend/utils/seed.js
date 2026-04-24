const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
  console.log('🌱 Seeding database...\n');

  // ─── Clear existing data ─────────────────────────────
  await prisma.penalty.deleteMany();
  await prisma.exception.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.tripStop.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.dispatchRequest.deleteMany();
  await prisma.vehicle.deleteMany();
  await prisma.vehicleType.deleteMany();
  await prisma.vendor.deleteMany();
  await prisma.transporter.deleteMany();
  await prisma.route.deleteMany();
  await prisma.user.deleteMany();
  console.log('  ✅ Cleared existing data');

  // ─── Vehicle Types ───────────────────────────────────
  const vehicleTypes = await Promise.all([
    prisma.vehicleType.create({ data: { label: '1T', capacity: 1 } }),
    prisma.vehicleType.create({ data: { label: '3T', capacity: 3 } }),
    prisma.vehicleType.create({ data: { label: '5T', capacity: 5 } }),
    prisma.vehicleType.create({ data: { label: '10T', capacity: 10 } }),
  ]);
  console.log(`  ✅ Created ${vehicleTypes.length} vehicle types`);

  // ─── Routes ──────────────────────────────────────────
  const routes = await Promise.all([
    prisma.route.create({ data: { name: 'North Zone', source: 'Plant Warehouse', destination: 'Noida / Ghaziabad', priceJson: JSON.stringify({ '1T': 500, '3T': 900, '5T': 1400, '10T': 2200 }) } }),
    prisma.route.create({ data: { name: 'South Zone', source: 'Plant Warehouse', destination: 'Faridabad / Gurgaon South', priceJson: JSON.stringify({ '1T': 600, '3T': 1000, '5T': 1500, '10T': 2400 }) } }),
    prisma.route.create({ data: { name: 'East Zone', source: 'Plant Warehouse', destination: 'Delhi East / Mayur Vihar', priceJson: JSON.stringify({ '1T': 450, '3T': 800, '5T': 1200, '10T': 2000 }) } }),
    prisma.route.create({ data: { name: 'West Zone', source: 'Plant Warehouse', destination: 'Delhi West / Dwarka', priceJson: JSON.stringify({ '1T': 550, '3T': 950, '5T': 1350, '10T': 2100 }) } }),
    prisma.route.create({ data: { name: 'Central Zone', source: 'Plant Warehouse', destination: 'Delhi Central / Connaught Place', priceJson: JSON.stringify({ '1T': 400, '3T': 750, '5T': 1100, '10T': 1800 }) } }),
  ]);
  console.log(`  ✅ Created ${routes.length} routes`);

  // ─── Transporters ────────────────────────────────────
  const transporters = await Promise.all([
    prisma.transporter.create({ data: { name: 'FastTrack Logistics', contact: 'Rajesh Kumar', phone: '9876543210', email: 'rajesh@fasttrack.com', address: 'Sector 62, Noida' } }),
    prisma.transporter.create({ data: { name: 'Metro Transport Co', contact: 'Sunil Sharma', phone: '9876543211', email: 'sunil@metrotransport.com', address: 'Okhla Industrial Area' } }),
    prisma.transporter.create({ data: { name: 'QuickShip India', contact: 'Amit Verma', phone: '9876543212', email: 'amit@quickship.in', address: 'Gurgaon Sector 18' } }),
    prisma.transporter.create({ data: { name: 'National Carriers', contact: 'Vijay Singh', phone: '9876543213', email: 'vijay@nationalcarriers.com', address: 'Dwarka, New Delhi' } }),
  ]);
  console.log(`  ✅ Created ${transporters.length} transporters`);

  // ─── Vehicles ────────────────────────────────────────
  const vehicles = await Promise.all([
    prisma.vehicle.create({ data: { number: 'DL-01-AB-1234', transporterId: transporters[0].id, vehicleTypeId: vehicleTypes[1].id } }),
    prisma.vehicle.create({ data: { number: 'DL-01-CD-5678', transporterId: transporters[0].id, vehicleTypeId: vehicleTypes[2].id } }),
    prisma.vehicle.create({ data: { number: 'HR-26-EF-9012', transporterId: transporters[1].id, vehicleTypeId: vehicleTypes[1].id } }),
    prisma.vehicle.create({ data: { number: 'HR-26-GH-3456', transporterId: transporters[1].id, vehicleTypeId: vehicleTypes[3].id } }),
    prisma.vehicle.create({ data: { number: 'UP-14-IJ-7890', transporterId: transporters[2].id, vehicleTypeId: vehicleTypes[0].id } }),
    prisma.vehicle.create({ data: { number: 'UP-14-KL-2345', transporterId: transporters[2].id, vehicleTypeId: vehicleTypes[2].id } }),
    prisma.vehicle.create({ data: { number: 'DL-05-MN-6789', transporterId: transporters[3].id, vehicleTypeId: vehicleTypes[1].id } }),
    prisma.vehicle.create({ data: { number: 'DL-05-OP-0123', transporterId: transporters[3].id, vehicleTypeId: vehicleTypes[3].id } }),
  ]);
  console.log(`  ✅ Created ${vehicles.length} vehicles`);

  // ─── Vendors ─────────────────────────────────────────
  const vendors = await Promise.all([
    prisma.vendor.create({ data: { name: 'Agarwal Enterprises', code: 'VND-001', address: '42 Industrial Area, Phase 2', city: 'Noida', location: 'North Zone', contact: '9811111111' } }),
    prisma.vendor.create({ data: { name: 'Bharat Steel Works', code: 'VND-002', address: '15 Steel Market', city: 'Ghaziabad', location: 'North Zone', contact: '9811111112' } }),
    prisma.vendor.create({ data: { name: 'City Electricals', code: 'VND-003', address: '78 Nehru Place', city: 'Delhi', location: 'East Zone', contact: '9811111113' } }),
    prisma.vendor.create({ data: { name: 'Delhi Auto Parts', code: 'VND-004', address: '23 Karol Bagh', city: 'Delhi', location: 'Central Zone', contact: '9811111114' } }),
    prisma.vendor.create({ data: { name: 'Excel Polymers', code: 'VND-005', address: '56 Industrial Estate', city: 'Faridabad', location: 'South Zone', contact: '9811111115' } }),
    prisma.vendor.create({ data: { name: 'Fortune Chemicals', code: 'VND-006', address: '89 MIDC Area', city: 'Gurgaon', location: 'South Zone', contact: '9811111116' } }),
    prisma.vendor.create({ data: { name: 'Global Hardware', code: 'VND-007', address: '12 Sector 18', city: 'Noida', location: 'North Zone', contact: '9811111117' } }),
    prisma.vendor.create({ data: { name: 'Hindustan Traders', code: 'VND-008', address: '34 Chandni Chowk', city: 'Delhi', location: 'West Zone', contact: '9811111118' } }),
    prisma.vendor.create({ data: { name: 'Imperial Supplies', code: 'VND-009', address: '67 MG Road', city: 'Gurgaon', location: 'West Zone', contact: '9811111119' } }),
    prisma.vendor.create({ data: { name: 'Jai Durga Mills', code: 'VND-010', address: '90 GT Road', city: 'Ghaziabad', location: 'North Zone', contact: '9811111120' } }),
  ]);
  console.log(`  ✅ Created ${vendors.length} vendors`);

  // ─── Users ───────────────────────────────────────────
  const users = await Promise.all([
    prisma.user.create({ data: { name: 'Warehouse Manager', email: 'warehouse@transport.com', password: 'password123', role: 'WAREHOUSE' } }),
    prisma.user.create({ data: { name: 'Purchase User 1', email: 'purchase1@transport.com', password: 'password123', role: 'PURCHASE' } }),
    prisma.user.create({ data: { name: 'Purchase User 2', email: 'purchase2@transport.com', password: 'password123', role: 'PURCHASE' } }),
    prisma.user.create({ data: { name: 'Transport Manager', email: 'transport@transport.com', password: 'password123', role: 'TRANSPORT' } }),
    prisma.user.create({ data: { name: 'Admin', email: 'admin@transport.com', password: 'password123', role: 'ADMIN' } }),
  ]);
  console.log(`  ✅ Created ${users.length} users`);

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📋 Summary:');
  console.log(`   Routes:       ${routes.length}`);
  console.log(`   Transporters: ${transporters.length}`);
  console.log(`   Vehicle Types: ${vehicleTypes.length}`);
  console.log(`   Vehicles:     ${vehicles.length}`);
  console.log(`   Vendors:      ${vendors.length}`);
  console.log(`   Users:        ${users.length}`);
}

seed()
  .catch(e => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
