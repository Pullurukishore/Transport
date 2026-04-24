const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const managerEmail = 'manager@transport.com';
  const managerPassword = 'password123'; // In a real app, use bcrypt hashing
  const managerName = 'Warehouse Manager';

  console.log('🚀 Creating Warehouse Manager...');

  try {
    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: managerEmail }
    });

    if (existing) {
      console.log(`⚠️ User with email ${managerEmail} already exists.`);
      return;
    }

    const user = await prisma.user.create({
      data: {
        name: managerName,
        email: managerEmail,
        password: managerPassword,
        role: 'WAREHOUSE'
      }
    });

    console.log('✅ Warehouse Manager created successfully!');
    console.log('-----------------------------------');
    console.log(`Email: ${user.email}`);
    console.log(`Password: ${managerPassword}`);
    console.log(`Role: ${user.role}`);
    console.log('-----------------------------------');
  } catch (error) {
    console.error('❌ Error creating user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
