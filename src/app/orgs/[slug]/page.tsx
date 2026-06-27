import { redirect } from 'next/navigation';

// Calendars are the new home for what used to be "organizations".
// Permanently redirect the legacy /orgs/[slug] path to /calendars/[slug].
export default async function OrgRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/calendars/${slug}`);
}
