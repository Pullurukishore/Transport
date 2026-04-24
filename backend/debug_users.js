const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: { email: true, password: true, role: true, transporterId: true }
  });
  console.log('--- User List ---');
  users.forEach(u => {
    console.log(`Email: ${u.email} | Pass: ${u.password} | Role: ${u.role} | Transporter: ${u.transporterId}`);
  });
  await prisma.$disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
