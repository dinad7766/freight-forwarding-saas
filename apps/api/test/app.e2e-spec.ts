import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('API (e2e)', () => {
  let app: INestApplication<App>;
  let createdInquiryId: string | undefined;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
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

  afterEach(async () => {
    if (createdInquiryId) {
      await app.get(PrismaService).inquiry.delete({
        where: { id: createdInquiryId },
      });
      createdInquiryId = undefined;
    }

    await app.close();
  });
});
