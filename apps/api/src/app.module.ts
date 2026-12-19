import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { InquiriesModule } from './inquiries/inquiries.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProviderOffersModule } from './provider-offers/provider-offers.module.js';
import { QuotesModule } from './quotes/quotes.module.js';
import { SiteModule } from './site/site.module.js';
import { ShipmentsModule } from './shipments/shipments.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    CustomersModule,
    InquiriesModule,
    ProviderOffersModule,
    QuotesModule,
    ShipmentsModule,
    SiteModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
