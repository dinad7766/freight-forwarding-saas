import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  await prisma.tenant.upsert({
    where: { slug: 'transbest' },
    update: { displayName: 'Transbest India' },
    create: {
      slug: 'transbest',
      displayName: 'Transbest India',
    },
  });
} finally {
  await prisma.$disconnect();
}
