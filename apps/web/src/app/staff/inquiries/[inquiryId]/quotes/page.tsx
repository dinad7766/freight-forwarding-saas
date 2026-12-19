import StaffInquiryQuotesPage from "./quotes-client";

export const instant = false;

export default async function Page({
  params,
}: {
  params: Promise<{ inquiryId: string }>;
}) {
  const { inquiryId } = await params;
  return <StaffInquiryQuotesPage inquiryId={inquiryId} />;
}
