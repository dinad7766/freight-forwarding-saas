import { Test, TestingModule } from '@nestjs/testing';
import {
  BadGatewayException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import cookieParser from 'cookie-parser';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from './../src/app.module.js';
import { SmtpMailService } from './../src/mail/smtp-mail.service.js';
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
  const createdQuoteIds: string[] = [];
  const createdShipmentIds: string[] = [];
  const createdProviderOfferIds: string[] = [];
  const smtpSendMock = vi.fn().mockResolvedValue(undefined);

  beforeEach(async () => {
    smtpSendMock.mockReset().mockResolvedValue(undefined);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SmtpMailService)
      .useValue({
        send: smtpSendMock,
        isConfigured: vi.fn().mockReturnValue(false),
      })
      .compile();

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
        service: '',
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

  it('creates tenant customers and links them to tenant inquiries only', async () => {
    const prisma = app.get(PrismaService);
    const tenant = await prisma.tenant.create({
      data: {
        slug: `customers-e2e-${randomUUID()}`,
        displayName: 'Customers E2E Tenant',
      },
    });
    const otherTenant = await prisma.tenant.create({
      data: {
        slug: `other-customers-e2e-${randomUUID()}`,
        displayName: 'Other Customers E2E Tenant',
      },
    });
    createdTenantIds.push(tenant.id, otherTenant.id);
    const user = await prisma.appUser.create({
      data: {
        email: `customers-admin-${randomUUID()}@example.test`,
        fullName: 'Customers E2E Admin',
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
        name: 'Inquiry Contact',
        email: 'contact@example.test',
        company: 'Inquiry Company',
        message: 'Keep this inquiry history.',
      },
    });
    const secondInquiry = await prisma.inquiry.create({
      data: {
        tenantId: tenant.id,
        name: 'Second Contact',
        email: 'second@example.test',
        message: 'Link an existing customer.',
      },
    });
    const otherInquiry = await prisma.inquiry.create({
      data: {
        tenantId: otherTenant.id,
        name: 'Other Contact',
        email: 'other@example.test',
        message: 'Must not be visible.',
      },
    });
    const foreignCustomer = await prisma.customer.create({
      data: {
        tenantId: otherTenant.id,
        name: 'Other Tenant Customer',
        contactName: 'Other Contact',
        email: 'other-customer@example.test',
      },
    });

    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/dev/login')
      .send({ email: user.email, password: 'E2e-test-password-2026!' })
      .expect(201);

    await agent
      .post('/api/staff/customers')
      .send({
        name: 'Invalid Customer',
        contactName: 'Invalid Contact',
        email: 'not-an-email',
      })
      .expect(400);

    const customerResponse = await agent
      .post('/api/staff/customers')
      .send({
        name: 'Existing Customer',
        contactName: 'Primary Contact',
        email: 'primary@example.test',
      })
      .expect(201);
    expect(customerResponse.body).toEqual({
      id: expect.any(String),
      name: 'Existing Customer',
      contactName: 'Primary Contact',
      email: 'primary@example.test',
      createdAt: expect.any(String),
    });

    await agent
      .get('/api/staff/customers')
      .expect(200)
      .expect(({ body }) => {
        expect(body.map((customer: { id: string }) => customer.id)).toEqual([
          customerResponse.body.id,
        ]);
      });

    await agent
      .post(`/api/staff/inquiries/${ownInquiry.id}/customer`)
      .expect(201)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          name: 'Inquiry Company',
          contactName: 'Inquiry Contact',
          email: 'contact@example.test',
        });
      });
    const createdFromInquiry = await prisma.inquiry.findUniqueOrThrow({
      where: { id: ownInquiry.id },
      select: { customerId: true },
    });
    expect(createdFromInquiry.customerId).toBeTruthy();

    await agent
      .post(`/api/staff/inquiries/${ownInquiry.id}/customer`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.id).toBe(createdFromInquiry.customerId);
      });

    await agent
      .patch(`/api/staff/inquiries/${secondInquiry.id}/customer`)
      .send({ customerId: customerResponse.body.id })
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(customerResponse.body.id);
        expect(body.name).toBe('Existing Customer');
      });

    await agent
      .patch(`/api/staff/inquiries/${secondInquiry.id}/customer`)
      .send({ customerId: foreignCustomer.id })
      .expect(404);
    await agent
      .patch(`/api/staff/inquiries/${otherInquiry.id}/customer`)
      .send({ customerId: customerResponse.body.id })
      .expect(404);

    await agent
      .get('/api/staff/inquiries')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(2);
        expect(
          body.find((inquiry: { id: string }) => inquiry.id === ownInquiry.id)
            .customer,
        ).toMatchObject({
          id: createdFromInquiry.customerId,
          name: 'Inquiry Company',
        });
        expect(
          body.find(
            (inquiry: { id: string }) => inquiry.id === secondInquiry.id,
          ).customer,
        ).toMatchObject({
          id: customerResponse.body.id,
          name: 'Existing Customer',
        });
      });

    const unchangedInquiry = await prisma.inquiry.findUniqueOrThrow({
      where: { id: ownInquiry.id },
    });
    expect(unchangedInquiry.message).toBe('Keep this inquiry history.');
    expect(unchangedInquiry.company).toBe('Inquiry Company');
  });

  it('creates tenant quotes, calculates totals, and records the customer decision', async () => {
    const prisma = app.get(PrismaService);
    const tenant = await prisma.tenant.create({
      data: {
        slug: `quotes-e2e-${randomUUID()}`,
        displayName: 'Quotes E2E Tenant',
      },
    });
    const otherTenant = await prisma.tenant.create({
      data: {
        slug: `other-quotes-e2e-${randomUUID()}`,
        displayName: 'Other Quotes E2E Tenant',
      },
    });
    createdTenantIds.push(tenant.id, otherTenant.id);
    const user = await prisma.appUser.create({
      data: {
        email: `quotes-admin-${randomUUID()}@example.test`,
        fullName: 'Quotes E2E Admin',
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
    const inquiry = await prisma.inquiry.create({
      data: {
        tenantId: tenant.id,
        name: 'Quote Contact',
        email: 'quote-contact@example.test',
        company: 'Quote Customer',
        message: 'Preserve this request with the quote.',
      },
    });
    const unlinkedInquiry = await prisma.inquiry.create({
      data: {
        tenantId: tenant.id,
        name: 'Unlinked Contact',
        email: 'unlinked@example.test',
        message: 'A customer is required before quoting.',
      },
    });
    const customer = await prisma.customer.create({
      data: {
        tenantId: tenant.id,
        name: 'Quote Customer',
        contactName: 'Quote Contact',
        email: 'quote-contact@example.test',
      },
    });
    await prisma.inquiry.update({
      where: { id: inquiry.id },
      data: { customerId: customer.id },
    });
    const otherInquiry = await prisma.inquiry.create({
      data: {
        tenantId: otherTenant.id,
        name: 'Other Contact',
        email: 'other-quote@example.test',
        message: 'Different tenant.',
      },
    });
    const otherCustomer = await prisma.customer.create({
      data: {
        tenantId: otherTenant.id,
        name: 'Other Quote Customer',
        contactName: 'Other Contact',
        email: 'other-customer@example.test',
      },
    });
    const foreignQuote = await prisma.quote.create({
      data: {
        tenantId: otherTenant.id,
        inquiryId: otherInquiry.id,
        customerId: otherCustomer.id,
        currency: 'USD',
        validUntil: new Date('2027-01-31T00:00:00.000Z'),
        subtotal: '0.00',
        taxTotal: '0.00',
        total: '0.00',
      },
    });
    createdQuoteIds.push(foreignQuote.id);

    const agent = request.agent(app.getHttpServer());
    await agent
      .post('/api/auth/dev/login')
      .send({ email: user.email, password: 'E2e-test-password-2026!' })
      .expect(201);
    await agent
      .post(`/api/staff/inquiries/${unlinkedInquiry.id}/quotes`)
      .send({
        currency: 'USD',
        lines: [
          {
            description: 'Ocean transport',
            quantity: 1,
            unit: 'shipment',
            unitPrice: 1,
          },
        ],
      })
      .expect(400);

    await agent
      .post(`/api/staff/inquiries/${inquiry.id}/quotes`)
      .send({
        currency: 'GBP',
        lines: [
          {
            description: 'Ocean transport',
            quantity: 1,
            unit: 'shipment',
            unitPrice: 1,
          },
        ],
      })
      .expect(400);
    await agent
      .post(`/api/staff/inquiries/${inquiry.id}/quotes`)
      .send({
        currency: 'INR',
        lines: [
          {
            description: 'Ocean transport',
            quantity: 0,
            unit: 'shipment',
            unitPrice: 1,
          },
        ],
      })
      .expect(400);

    const expectedValidUntil = new Date();
    expectedValidUntil.setUTCHours(0, 0, 0, 0);
    expectedValidUntil.setUTCDate(expectedValidUntil.getUTCDate() + 30);
    const response = await agent
      .post(`/api/staff/inquiries/${inquiry.id}/quotes`)
      .send({
        currency: 'INR',
        terms: 'Subject to final booking confirmation.',
        lines: [
          {
            description: 'Ocean transport',
            quantity: 2.5,
            unit: 'container',
            unitPrice: 100.55,
          },
        ],
        taxes: [
          { label: 'Service tax', rate: 5 },
          { label: 'Additional tax', rate: 2.5 },
        ],
      })
      .expect(201);
    createdQuoteIds.push(response.body.id);
    expect(response.body).toMatchObject({
      currency: 'INR',
      status: 'DRAFT',
      validUntil: expectedValidUntil.toISOString(),
      terms: 'Subject to final booking confirmation.',
      subtotal: '251.38',
      taxTotal: '18.85',
      total: '270.23',
      customer: { id: customer.id, name: 'Quote Customer' },
      lines: [
        {
          description: 'Ocean transport',
          quantity: '2.5',
          unit: 'container',
          unitPrice: '100.55',
          lineTotal: '251.38',
        },
      ],
      taxes: [
        { label: 'Service tax', rate: '5', amount: '12.57' },
        { label: 'Additional tax', rate: '2.5', amount: '6.28' },
      ],
    });

    await agent
      .patch(`/api/staff/quotes/${response.body.id}/status`)
      .send({ status: 'ACCEPTED' })
      .expect(400);
    await agent
      .post(`/api/staff/quotes/${response.body.id}/shipment`)
      .expect(400);
    await agent
      .patch(`/api/staff/quotes/${response.body.id}/status`)
      .send({ status: 'SENT' })
      .expect(400);
    await agent
      .post(`/api/staff/quotes/${response.body.id}/send`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.status).toBe('SENT');
        expect(body.deliveryMode).toBe('SMTP');
        expect(body.sentAt).toEqual(expect.any(String));
      });
    expect(smtpSendMock).toHaveBeenCalledOnce();
    await agent
      .patch(`/api/staff/quotes/${response.body.id}/status`)
      .send({ status: 'ACCEPTED' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.status).toBe('ACCEPTED');
        expect(body.decidedAt).toEqual(expect.any(String));
        expect(body.total).toBe('270.23');
      });
    const shipmentResponse = await agent
      .post(`/api/staff/quotes/${response.body.id}/shipment`)
      .expect(201);
    createdShipmentIds.push(shipmentResponse.body.id);
    expect(shipmentResponse.body).toMatchObject({
      id: expect.any(String),
      createdAt: expect.any(String),
      quote: {
        id: response.body.id,
        currency: 'INR',
        total: '270.23',
        inquiry: {
          id: inquiry.id,
          name: 'Quote Contact',
        },
        customer: { id: customer.id, name: 'Quote Customer' },
      },
    });
    await agent
      .post(`/api/staff/quotes/${response.body.id}/shipment`)
      .expect(201)
      .expect(({ body }) => {
        expect(body.id).toBe(shipmentResponse.body.id);
      });
    await agent
      .patch(`/api/staff/quotes/${response.body.id}/status`)
      .send({ status: 'DECLINED' })
      .expect(400);

    await agent
      .get(`/api/staff/inquiries/${inquiry.id}/quotes`)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toHaveLength(1);
        expect(body[0].id).toBe(response.body.id);
        expect(body[0].status).toBe('ACCEPTED');
      });
    await agent
      .get(`/api/staff/inquiries/${otherInquiry.id}/quotes`)
      .expect(404);
    await agent
      .patch(`/api/staff/quotes/${foreignQuote.id}/status`)
      .send({ status: 'SENT' })
      .expect(404);
    await agent
      .post(`/api/staff/quotes/${foreignQuote.id}/shipment`)
      .expect(404);

    await prisma.quote.update({
      where: { id: foreignQuote.id },
      data: { status: 'ACCEPTED' },
    });
    const foreignShipment = await prisma.shipment.create({
      data: { tenantId: otherTenant.id, quoteId: foreignQuote.id },
    });
    createdShipmentIds.push(foreignShipment.id);
    await agent
      .get('/api/staff/shipments')
      .expect(200)
      .expect(({ body }) => {
        expect(body.map((shipment: { id: string }) => shipment.id)).toEqual([
          shipmentResponse.body.id,
        ]);
      });

    const unchangedInquiry = await prisma.inquiry.findUniqueOrThrow({
      where: { id: inquiry.id },
    });
    expect(unchangedInquiry.message).toBe('Preserve this request with the quote.');
    expect(unchangedInquiry.customerId).toBe(customer.id);
    await agent
      .get(`/api/staff/inquiries/${inquiry.id}/quotes`)
      .expect(200)
      .expect(({ body }) => {
        expect(body[0]).toMatchObject({
          id: response.body.id,
          status: 'ACCEPTED',
          subtotal: '251.38',
          taxTotal: '18.85',
          total: '270.23',
          shipment: { id: shipmentResponse.body.id },
          lines: response.body.lines,
          taxes: response.body.taxes,
        });
      });
  });

  it('compares tenant provider offers, applies markup, and emails only customer pricing', async () => {
      const prisma = app.get(PrismaService);
      const tenant = await prisma.tenant.create({
        data: {
          slug: `provider-offers-e2e-${randomUUID()}`,
          displayName: 'Provider Offers E2E Tenant',
        },
      });
      const otherTenant = await prisma.tenant.create({
        data: {
          slug: `other-provider-offers-e2e-${randomUUID()}`,
          displayName: 'Other Provider Offers E2E Tenant',
        },
      });
      createdTenantIds.push(tenant.id, otherTenant.id);
      const user = await prisma.appUser.create({
        data: {
          email: `provider-offers-${randomUUID()}@example.test`,
          fullName: 'Provider Offers E2E Admin',
          passwordHash: await hash('E2e-test-password-2026!', 4),
          memberships: {
            create: { tenantId: tenant.id, role: 'COMPANY_ADMIN' },
          },
        },
      });
      createdUserIds.push(user.id);
      const inquiry = await prisma.inquiry.create({
        data: {
          tenantId: tenant.id,
          name: 'Provider Offers Contact',
          email: 'provider-contact@example.test',
          company: 'Provider Offers Customer',
          message: 'Compare provider offers and prepare a customer quote.',
        },
      });
      const customer = await prisma.customer.create({
        data: {
          tenantId: tenant.id,
          name: 'Provider Offers Customer',
          contactName: 'Provider Offers Contact',
          email: 'provider-contact@example.test',
        },
      });
      await prisma.inquiry.update({
        where: { id: inquiry.id },
        data: { customerId: customer.id },
      });
      const otherInquiry = await prisma.inquiry.create({
        data: {
          tenantId: otherTenant.id,
          name: 'Foreign Provider Contact',
          email: 'foreign-provider@example.test',
          message: 'Different tenant.',
        },
      });
      const foreignOffer = await prisma.providerOffer.create({
        data: {
          tenantId: otherTenant.id,
          inquiryId: otherInquiry.id,
          providerName: 'Foreign Shipping Line',
          currency: 'USD',
          buyTotal: '700.00',
        },
      });
      createdProviderOfferIds.push(foreignOffer.id);
      const offerValidUntil = new Date();
      offerValidUntil.setUTCDate(offerValidUntil.getUTCDate() + 60);
      const offerValidUntilDate = offerValidUntil.toISOString().slice(0, 10);

      const agent = request.agent(app.getHttpServer());
      await agent
        .post('/api/auth/dev/login')
        .send({ email: user.email, password: 'E2e-test-password-2026!' })
        .expect(201);

      const firstOffer = await agent
        .post(`/api/staff/inquiries/${inquiry.id}/provider-offers`)
        .send({
          providerName: 'North Ocean Line',
          reference: 'NOL-101',
          currency: 'USD',
          buyTotal: 1200,
          validUntil: offerValidUntilDate,
          terms: 'Provider rate includes origin handling.',
        })
        .expect(201);
      createdProviderOfferIds.push(firstOffer.body.id);
      const selectedOffer = await agent
        .post(`/api/staff/inquiries/${inquiry.id}/provider-offers`)
        .send({
          providerName: 'Blue Sea Shipping',
          reference: 'BSS-202',
          currency: 'USD',
          buyTotal: 1000,
          validUntil: offerValidUntilDate,
        })
        .expect(201);
      createdProviderOfferIds.push(selectedOffer.body.id);
      await agent
        .get(`/api/staff/inquiries/${inquiry.id}/provider-offers`)
        .expect(200)
        .expect(({ body }) => {
          expect(body).toHaveLength(2);
          expect(body.map((offer: { id: string }) => offer.id)).toContain(
            firstOffer.body.id,
          );
          expect(body.map((offer: { id: string }) => offer.id)).toContain(
            selectedOffer.body.id,
          );
        });
      await agent
        .get(`/api/staff/inquiries/${otherInquiry.id}/provider-offers`)
        .expect(404);
      await agent
        .post(`/api/staff/inquiries/${inquiry.id}/provider-offers`)
        .send({
          providerName: 'Invalid Provider',
          currency: 'GBP',
          buyTotal: 100,
        })
        .expect(400);

      const quote = await agent
        .post(`/api/staff/inquiries/${inquiry.id}/quotes/from-provider-offer`)
        .send({
          providerOfferId: foreignOffer.id,
          description: 'Ocean freight service',
          markupPercent: 15,
        })
        .expect(404);
      expect(quote.body.message).toBe('Provider offer not found');

      const customerQuote = await agent
        .post(`/api/staff/inquiries/${inquiry.id}/quotes/from-provider-offer`)
        .send({
          providerOfferId: selectedOffer.body.id,
          description: 'Ocean freight service',
          markupPercent: 15,
          taxes: [{ label: 'Service tax', rate: 5 }],
        })
        .expect(201);
      createdQuoteIds.push(customerQuote.body.id);
      expect(customerQuote.body).toMatchObject({
        currency: 'USD',
        status: 'DRAFT',
        subtotal: '1150',
        taxTotal: '57.5',
        total: '1207.5',
        buyCost: '1000',
        markupPercent: '15',
        providerOffer: {
          id: selectedOffer.body.id,
          providerName: 'Blue Sea Shipping',
          buyTotal: '1000',
        },
        lines: [
          {
            description: 'Ocean freight service',
            quantity: '1',
            unitPrice: '1150',
            lineTotal: '1150',
          },
        ],
      });

      smtpSendMock.mockRejectedValueOnce(
        new BadGatewayException(
          'SMTP could not send the quote email. The quote status was not changed.',
        ),
      );
      await agent
        .post(`/api/staff/quotes/${customerQuote.body.id}/send`)
        .expect(502);
      await agent
        .get(`/api/staff/inquiries/${inquiry.id}/quotes`)
        .expect(200)
        .expect(({ body }) => {
          expect(body[0].status).toBe('DRAFT');
        });

      await agent
        .post(`/api/staff/quotes/${customerQuote.body.id}/send`)
        .expect(201)
        .expect(({ body }) => {
          expect(body.status).toBe('SENT');
          expect(body.sentAt).toEqual(expect.any(String));
        });
      expect(smtpSendMock).toHaveBeenLastCalledWith(
        expect.objectContaining({
          to: customer.email,
          subject: expect.stringContaining('Transbest India'),
          text: expect.stringContaining('Total: USD 1207.5'),
        }),
      );
      const outgoingEmail = smtpSendMock.mock.calls.at(-1)?.[0];
      expect(outgoingEmail.text).not.toContain('Blue Sea Shipping');
      expect(outgoingEmail.text).not.toContain('1000');
      await agent
        .post(`/api/staff/quotes/${customerQuote.body.id}/send`)
        .expect(201);
      expect(smtpSendMock).toHaveBeenCalledTimes(2);

      const demoQuote = await agent
        .post(`/api/staff/inquiries/${inquiry.id}/quotes/from-provider-offer`)
        .send({
          providerOfferId: firstOffer.body.id,
          description: 'Demo freight service',
          markupPercent: 10,
        })
        .expect(201);
      createdQuoteIds.push(demoQuote.body.id);
      const preview = await agent
        .get(`/api/staff/quotes/${demoQuote.body.id}/email-preview`)
        .expect(200);
      expect(preview.body).toMatchObject({
        to: customer.email,
        subject: expect.stringContaining('Transbest India'),
        text: expect.stringContaining('Total: USD 1320'),
        smtpConfigured: expect.any(Boolean),
      });
      expect(preview.body.text).not.toContain('North Ocean Line');
      expect(preview.body.text).not.toContain('1200');

      await agent
        .post(`/api/staff/quotes/${demoQuote.body.id}/send-demo`)
        .expect(201)
        .expect(({ body }) => {
          expect(body.status).toBe('SENT');
          expect(body.deliveryMode).toBe('DEMO');
          expect(body.sentAt).toEqual(expect.any(String));
        });
      await agent
        .get(`/api/staff/quotes/${demoQuote.body.id}/email-preview`)
        .expect(200)
        .expect(({ body }) => {
          expect(body.text).toContain('Total: USD 1320');
        });
      expect(smtpSendMock).toHaveBeenCalledTimes(2);
      await agent
        .post(`/api/staff/quotes/${demoQuote.body.id}/send`)
        .expect(201)
        .expect(({ body }) => {
          expect(body.status).toBe('SENT');
          expect(body.deliveryMode).toBe('SMTP');
        });
      expect(smtpSendMock).toHaveBeenCalledTimes(3);
      await agent
        .post(`/api/staff/quotes/${demoQuote.body.id}/send`)
        .expect(201);
      expect(smtpSendMock).toHaveBeenCalledTimes(3);

      const acceptedDemoQuote = await agent
        .post(`/api/staff/inquiries/${inquiry.id}/quotes/from-provider-offer`)
        .send({
          providerOfferId: firstOffer.body.id,
          description: 'Accepted demo freight service',
          markupPercent: 10,
        })
        .expect(201);
      createdQuoteIds.push(acceptedDemoQuote.body.id);
      await agent
        .post(`/api/staff/quotes/${acceptedDemoQuote.body.id}/send-demo`)
        .expect(201);
      await agent
        .patch(`/api/staff/quotes/${acceptedDemoQuote.body.id}/status`)
        .send({ status: 'ACCEPTED' })
        .expect(200);
      await agent
        .get(`/api/staff/quotes/${acceptedDemoQuote.body.id}/email-preview`)
        .expect(200);
      await agent
        .post(`/api/staff/quotes/${acceptedDemoQuote.body.id}/send`)
        .expect(201)
        .expect(({ body }) => {
          expect(body.status).toBe('ACCEPTED');
          expect(body.deliveryMode).toBe('SMTP');
        });
      expect(smtpSendMock).toHaveBeenCalledTimes(4);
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

  it('rejects staff requests without an authenticated session', async () => {
    await request(app.getHttpServer()).get('/api/staff/me').expect(401);
    await request(app.getHttpServer()).get('/api/staff/customers').expect(401);
    await request(app.getHttpServer()).get('/api/staff/shipments').expect(401);
  });

  afterEach(async () => {
    if (!app) {
      return;
    }
    const prisma = app.get(PrismaService);
    if (createdShipmentIds.length > 0) {
      await prisma.shipment.deleteMany({
        where: { id: { in: createdShipmentIds } },
      });
      createdShipmentIds.length = 0;
    }
    if (createdQuoteIds.length > 0) {
      await prisma.quote.deleteMany({
        where: { id: { in: createdQuoteIds } },
      });
      createdQuoteIds.length = 0;
    }
    if (createdProviderOfferIds.length > 0) {
      await prisma.providerOffer.deleteMany({
        where: { id: { in: createdProviderOfferIds } },
      });
      createdProviderOfferIds.length = 0;
    }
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
