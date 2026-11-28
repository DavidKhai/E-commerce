/**
 * Seed co kiem soat: roles + ADMIN dau tien tu bien moi truong.
 * Chay: npm run prisma:seed (sau khi migrate).
 * KHONG hardcode mat khau trong source.
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  for (const name of ['ADMIN', 'STAFF', 'CUSTOMER']) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description: `${name} role` },
    });
  }

  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;
  const fullName = process.env.SEED_ADMIN_NAME ?? 'Administrator';
  if (!email || !password) {
    console.log('Bo qua seed ADMIN (thieu SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD).');
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  const passwordHash = await bcrypt.hash(password, 12);
  const user =
    existing ??
    (await prisma.user.create({
      data: { fullName, email, passwordHash, status: 'ACTIVE' },
    }));

  const admin = await prisma.role.findUniqueOrThrow({ where: { name: 'ADMIN' } });
  const customer = await prisma.role.findUniqueOrThrow({ where: { name: 'CUSTOMER' } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: admin.id } },
    update: {},
    create: { userId: user.id, roleId: admin.id },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: customer.id } },
    update: {},
    create: { userId: user.id, roleId: customer.id },
  });
  console.log(`Seed xong: roles + admin ${email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());
