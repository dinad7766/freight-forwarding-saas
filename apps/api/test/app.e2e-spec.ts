import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import cookieParser from 'cookie-parser';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';
import {
  DEMO_SITE_CONTENT,
  siteContentToJson,
} from './../src/site/site-content.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let createdInquiryId: string | undefined;
  const createdUserIds: string[] = [];
  const createdTenantIds: string[] = [];

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  it('reports API health', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('stores a valid public inquiry for a known tenant', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/public/tenants/transbest/inquiries')
      .send({
        name: 'Local E2E Tester',
        email: 'local-e2e@example.test',
        service: 'FCL',
        message: 'Test-only inquiry from the automated e2e suite.',
      })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      createdAt: expect.any(String),
    });
    createdInquiryId = response.body.id;
  });

  it('rejects invalid inquiry input', () => {
    return request(app.getHttpServer())
      .post('/api/public/tenants/transbest/inquiries')
      .send({ name: '', email: 'not-an-email', message: '' })
      .expect(400);
  });

  it('rejects inquiries for unknown tenants', () => {
    return request(app.getHttpServer())
      .post('/api/public/tenants/unknown/inquiries')
      .send({
        name: 'Local E2E Tester',
        email: 'local-e2e@example.test',
        message: 'Test-only inquiry.',
      })
      .expect(404);
  });

  it('authenticates a tenant member and scopes the session to that tenant', async () => {
    const prisma = app.get(PrismaService);
    const tenant = await prisma.tenant.findUniqueOrThrow({
      where: { slug: 'transbest' },
    });
    const user = await prisma.appUser.create({
      data: {
        email: 'staff-auth-e2e@example.test',
        fullName: 'Staff E2E Tester',
        passwordHash: await hash('E2e-test-password-2026!', 4),
        memberships: {
          create: {
            tenantId: tenant.id,
            role: 'COMPANY_ADMIN',
          },
        },
      },
    });
    createdUserIds.push(user.id);

    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/dev/login')
      .send({
        email: user.email,
        password: 'wrong-password-2026',
      })
      .expect(401);

    await agent
      .post('/api/auth/dev/login')
      .send({
        email: user.email,
        password: 'E2e-test-password-2026!',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.user.email).toBe(user.email);
        expect(body.user.tenant.slug).toBe('transbest');
        expect(body.user.role).toBe('COMPANY_ADMIN');
        expect(body.user.passwordHash).toBeUndefined();
      });

    await agent
      .get('/api/staff/me')
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(user.id);
        expect(body.tenant.id).toBe(tenant.id);
      });
  });

  it('keeps site drafts private until a company admin publishes them', async () => {
    const prisma = app.get(PrismaService);
    const tenant = await prisma.tenant.create({
      data: {
        slug: `site-e2e-${randomUUID()}`,
        displayName: 'Site E2E Tenant',
      },
    });
    createdTenantIds.push(tenant.id);
    await prisma.siteProfile.create({
      data: {
        tenantId: tenant.id,
        draftContent: siteContentToJson(DEMO_SITE_CONTENT),
        publishedContent: siteContentToJson(DEMO_SITE_CONTENT),
        publishedAt: new Date(),
      },
    });
    const user = await prisma.appUser.create({
      data: {
        email: `site-admin-${randomUUID()}@example.test`,
        fullName: 'Site E2E Admin',
        passwordHash: await hash('E2e-test-password-2026!', 4),
        memberships: {
          create: {
            tenantId: tenant.id,
            role: 'COMPANY_ADMIN',
          },
        },
      },
    });
    createdUserIds.push(user.id);
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/dev/login')
      .send({ email: user.email, password: 'E2e-test-password-2026!' })
      .expect(201);

    await agent
      .get('/api/staff/site')
      .expect(200)
      .expect(({ body }) => {
        expect(body.draftContent.companyName).toBe(
          DEMO_SITE_CONTENT.companyName,
        );
        expect(body.isPublished).toBe(true);
      });

    const updatedContent = {
      ...DEMO_SITE_CONTENT,
      companyName: 'Draft name not yet public',
    };
    await agent.patch('/api/staff/site/draft').send(updatedContent).expect(200);
    await request(app.getHttpServer())
      .get(`/api/public/tenants/${tenant.slug}/site`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.companyName).toBe(DEMO_SITE_CONTENT.companyName);
      });

    await agent.post('/api/staff/site/publish').expect(201);
    await request(app.getHttpServer())
      .get(`/api/public/tenants/${tenant.slug}/site`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.companyName).toBe(updatedContent.companyName);
      });
  });

  it('limits staff inquiries and status changes to the authenticated tenant', async () => {
    const prisma = app.get(PrismaService);
    const tenant = await prisma.tenant.create({
      data: {
        slug: `inbox-e2e-${randomUUID()}`,
        displayName: 'Inbox E2E Tenant',
      },
    });
    const otherTenant = await prisma.tenant.create({
      data: {
        slug: `other-inbox-e2e-${randomUUID()}`,
        displayName: 'Other Inbox E2E Tenant',
      },
    });
    createdTenantIds.push(tenant.id, otherTenant.id);
    const user = await prisma.appUser.create({
      data: {
        email: `inbox-admin-${randomUUID()}@example.test`,
        fullName: 'Inbox E2E Admin',
        passwordHash: await hash('E2e-test-password-2026!', 4),
        memberships: {
          create: {
            tenantId: tenant.id,
            role: 'COMPANY_ADMIN',
          },
        },
      },
    });
    createdUserIds.push(user.id);
    const ownInquiry = await prisma.inquiry.create({
      data: {
        tenantId: tenant.id,
        name: 'Own tenant',
        email: 'own@example.test',
        message: 'Visible to this tenant.',
      },
    });
    const otherInquiry = await prisma.inquiry.create({
      data: {
        tenantId: otherTenant.id,
        name: 'Other tenant',
        email: 'other@example.test',
        message: 'Must remain isolated.',
      },
    });

    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/dev/login')
      .send({ email: user.email, password: 'E2e-test-password-2026!' })
      .expect(201);
    await agent
      .get('/api/staff/inquiries')
      .expect(200)
      .expect(({ body }) => {
        expect(body.map((inquiry: { id: string }) => inquiry.id)).toEqual([
          ownInquiry.id,
        ]);
      });
    await agent
      .patch(`/api/staff/inquiries/${otherInquiry.id}/status`)
      .send({ status: 'CLOSED' })
      .expect(404);
    await agent
      .patch(`/api/staff/inquiries/${ownInquiry.id}/status`)
      .send({ status: 'CONTACTED' })
      .expect(200)
      .expect({ id: ownInquiry.id, status: 'CONTACTED' });
    const unchanged = await prisma.inquiry.findUniqueOrThrow({
      where: { id: otherInquiry.id },
    });
    expect(unchanged.status).toBe('NEW');
  });

  it('does not allow non-admin members to edit or publish site content', async () => {
    const prisma = app.get(PrismaService);
    const tenant = await prisma.tenant.create({
      data: {
        slug: `site-sales-e2e-${randomUUID()}`,
        displayName: 'Site Sales E2E Tenant',
      },
    });
    createdTenantIds.push(tenant.id);
    await prisma.siteProfile.create({
      data: {
        tenantId: tenant.id,
        draftContent: siteContentToJson(DEMO_SITE_CONTENT),
        publishedContent: siteContentToJson(DEMO_SITE_CONTENT),
      },
    });
    const user = await prisma.appUser.create({
      data: {
        email: `site-sales-${randomUUID()}@example.test`,
        fullName: 'Site E2E Sales',
        passwordHash: await hash('E2e-test-password-2026!', 4),
        memberships: {
          create: { tenantId: tenant.id, role: 'SALES' },
        },
      },
    });
    createdUserIds.push(user.id);
    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/dev/login')
      .send({ email: user.email, password: 'E2e-test-password-2026!' })
      .expect(201);
    await agent.get('/api/staff/site').expect(403);
    await agent.post('/api/staff/site/publish').expect(403);
  });

  it('rejects staff requests without an authenticated session', () => {
    return request(app.getHttpServer()).get('/api/staff/me').expect(401);
  });

  afterEach(async () => {
    if (!app) {
      return;
    }
    const prisma = app.get(PrismaService);
    if (createdUserIds.length > 0) {
      await prisma.appUser.deleteMany({
        where: { id: { in: createdUserIds } },
      });
      createdUserIds.length = 0;
    }

    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
      createdTenantIds.length = 0;
    }

    if (createdInquiryId) {
      await prisma.inquiry.delete({
        where: { id: createdInquiryId },
      });
      createdInquiryId = undefined;
    }

    await app.close();
  });
});
