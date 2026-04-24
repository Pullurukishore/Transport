const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function normalize() {
  const users = await prisma.user.findMany();
  for (const u of users) {
    await prisma.user.update({
      where: { id: u.id },
      data: { email: u.email.trim().toLowerCase() }
    });
  }
  console.log('Normalized existing users.');
  await prisma.$disconnect();
}

normalize().catch(console.error);
