import EventDetail from '@/components/EventDetail';

export default async function EventPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const [{ slug }, { ref }] = await Promise.all([params, searchParams]);
  return <EventDetail key={slug} slug={slug} referral={typeof ref === 'string' && /^[A-Z0-9]{10}$/.test(ref) ? ref : undefined} />;
}
