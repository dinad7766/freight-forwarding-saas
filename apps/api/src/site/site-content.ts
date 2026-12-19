import { SiteContentDto } from './dto/site-content.dto.js';
import { Prisma } from '../generated/prisma/client.js';

export const DEMO_SITE_CONTENT = {
  companyName: 'Transbest India',
  brandSubtitle: 'INDIA · FREIGHT FORWARDING',
  heroEyebrow: 'OCEAN FREIGHT · IMPORT & EXPORT',
  heroLineOne: 'Every shipment',
  heroLineTwo: 'has a',
  heroHighlight: 'way forward.',
  heroDescription:
    'Ocean freight coordination for businesses moving cargo across borders. Tell us what you are shipping and where it needs to go.',
  approachEyebrow: 'A BETTER START TO EVERY MOVE',
  approachTitle: 'Good coordination starts with a clear picture.',
  approachDescription:
    'Origin, destination, cargo type, timing. Give us the essentials and our team can follow up with the right questions.',
  inquiryEyebrow: 'LET’S GET YOUR SHIPMENT MOVING',
  inquiryTitle: 'Tell us what you have in mind.',
  inquiryDescription:
    'Send a few details and we’ll have a starting point for the conversation. This demo form saves locally and does not send an email.',
  services: [
    {
      label: 'FCL',
      title: 'Full container loads',
      description:
        'A clear, coordinated process for FCL shipments, from booking through destination updates.',
    },
    {
      label: 'LCL',
      title: 'Less-than-container loads',
      description:
        'Flexible LCL options for cargo that does not need a container of its own.',
    },
    {
      label: 'Ocean',
      title: 'Import and export',
      description:
        'Ocean freight support for shipments moving in either direction, with the right details up front.',
    },
  ],
  contactEmail: '',
  contactPhone: '',
  footerNote:
    'Demo preview — contact details and company information to be confirmed.',
} satisfies SiteContentDto;

export function siteContentToJson(
  content: SiteContentDto,
): Prisma.InputJsonObject {
  return {
    companyName: content.companyName,
    brandSubtitle: content.brandSubtitle,
    heroEyebrow: content.heroEyebrow,
    heroLineOne: content.heroLineOne,
    heroLineTwo: content.heroLineTwo,
    heroHighlight: content.heroHighlight,
    heroDescription: content.heroDescription,
    approachEyebrow: content.approachEyebrow,
    approachTitle: content.approachTitle,
    approachDescription: content.approachDescription,
    inquiryEyebrow: content.inquiryEyebrow,
    inquiryTitle: content.inquiryTitle,
    inquiryDescription: content.inquiryDescription,
    services: content.services.map((service) => ({
      label: service.label,
      title: service.title,
      description: service.description,
    })),
    contactEmail: content.contactEmail,
    contactPhone: content.contactPhone,
    footerNote: content.footerNote,
  };
}
