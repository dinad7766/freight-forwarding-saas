import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client.js';
import {
  DEMO_SITE_CONTENT,
  siteContentToJson,
} from '../src/site/site-content.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL must be set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The local demo seed must not run in production');
  }

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'transbest' },
    update: { displayName: 'Transbest India' },
    create: {
      slug: 'transbest',
      displayName: 'Transbest India',
    },
  });

  const initialSiteContent = siteContentToJson(DEMO_SITE_CONTENT);
  await prisma.siteProfile.upsert({
    where: { tenantId: tenant.id },
    update: {},
    create: {
      tenantId: tenant.id,
      draftContent: initialSiteContent,
      publishedContent: initialSiteContent,
      publishedAt: new Date(),
    },
  });

  const email = process.env.DEMO_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.DEMO_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12) {
    throw new Error(
      'Set DEMO_ADMIN_EMAIL and a DEMO_ADMIN_PASSWORD of at least 12 characters in apps/api/.env',
    );
  }

  const admin = await prisma.appUser.upsert({
    where: { email },
    update: {
      fullName: 'Transbest Demo Administrator',
      passwordHash: await hash(password, 12),
      isActive: true,
    },
    create: {
      email,
      fullName: 'Transbest Demo Administrator',
      passwordHash: await hash(password, 12),
    },
  });

  await prisma.membership.upsert({
    where: {
      userId_tenantId: { userId: admin.id, tenantId: tenant.id },
    },
    update: { role: 'COMPANY_ADMIN' },
    create: {
      userId: admin.id,
      tenantId: tenant.id,
      role: 'COMPANY_ADMIN',
    },
  });
} finally {
  await prisma.$disconnect();
}
