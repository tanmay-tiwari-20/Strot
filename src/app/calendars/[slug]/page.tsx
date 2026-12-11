import { CommunityProfile } from '@/components/CommunityCalendars';

export default async function CalendarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CommunityProfile key={slug} slug={slug} />;
}
