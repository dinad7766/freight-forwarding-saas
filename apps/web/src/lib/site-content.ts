export interface SiteServiceCard {
  label: string;
  title: string;
  description: string;
}

export interface SiteContent {
  companyName: string;
  brandSubtitle: string;
  heroEyebrow: string;
  heroLineOne: string;
  heroLineTwo: string;
  heroHighlight: string;
  heroDescription: string;
  approachEyebrow: string;
  approachTitle: string;
  approachDescription: string;
  inquiryEyebrow: string;
  inquiryTitle: string;
  inquiryDescription: string;
  services: SiteServiceCard[];
  contactEmail: string;
  contactPhone: string;
  footerNote: string;
}

export const DEMO_SITE_CONTENT: SiteContent = {
  companyName: "Transbest India",
  brandSubtitle: "INDIA · FREIGHT FORWARDING",
  heroEyebrow: "OCEAN FREIGHT · IMPORT & EXPORT",
  heroLineOne: "Every shipment",
  heroLineTwo: "has a",
  heroHighlight: "way forward.",
  heroDescription:
    "Ocean freight coordination for businesses moving cargo across borders. Tell us what you are shipping and where it needs to go.",
  approachEyebrow: "A BETTER START TO EVERY MOVE",
  approachTitle: "Good coordination starts with a clear picture.",
  approachDescription:
    "Origin, destination, cargo type, timing. Give us the essentials and our team can follow up with the right questions.",
  inquiryEyebrow: "LET’S GET YOUR SHIPMENT MOVING",
  inquiryTitle: "Tell us what you have in mind.",
  inquiryDescription:
    "Send a few details and we’ll have a starting point for the conversation. This demo form saves locally and does not send an email.",
  services: [
    {
      label: "FCL",
      title: "Full container loads",
      description:
        "A clear, coordinated process for FCL shipments, from booking through destination updates.",
    },
    {
      label: "LCL",
      title: "Less-than-container loads",
      description:
        "Flexible LCL options for cargo that does not need a container of its own.",
    },
    {
      label: "Ocean",
      title: "Import and export",
      description:
        "Ocean freight support for shipments moving in either direction, with the right details up front.",
    },
  ],
  contactEmail: "",
  contactPhone: "",
  footerNote:
    "Demo preview — contact details and company information to be confirmed.",
};

export function isSiteContent(value: unknown): value is SiteContent {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const content = value as Partial<SiteContent>;
  return (
    typeof content.companyName === "string" &&
    typeof content.brandSubtitle === "string" &&
    typeof content.heroEyebrow === "string" &&
    typeof content.heroLineOne === "string" &&
    typeof content.heroLineTwo === "string" &&
    typeof content.heroHighlight === "string" &&
    typeof content.heroDescription === "string" &&
    typeof content.approachEyebrow === "string" &&
    typeof content.approachTitle === "string" &&
    typeof content.approachDescription === "string" &&
    typeof content.inquiryEyebrow === "string" &&
    typeof content.inquiryTitle === "string" &&
    typeof content.inquiryDescription === "string" &&
    typeof content.contactEmail === "string" &&
    typeof content.contactPhone === "string" &&
    typeof content.footerNote === "string" &&
    Array.isArray(content.services) &&
    content.services.every(
      (service) =>
        typeof service.label === "string" &&
        typeof service.title === "string" &&
        typeof service.description === "string",
    )
  );
}
