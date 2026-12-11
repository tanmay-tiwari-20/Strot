import type { Metadata } from 'next';
import EventWizard from '@/components/EventWizard';

export const metadata: Metadata = { title: 'Create an Event' };

export default async function CreateEvent({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return <EventWizard eventId={typeof edit === 'string' ? edit : undefined} />;
}
