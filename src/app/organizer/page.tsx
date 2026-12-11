import type { Metadata } from 'next';
import OrganizerConsole from '@/components/OrganizerConsole';

export const metadata: Metadata = { title: 'Organizer Console' };

export default async function Organizer({ searchParams }: { searchParams: Promise<{ event?: string; tab?: string }> }) {
  const { event, tab } = await searchParams;
  return <OrganizerConsole key={JSON.stringify([event, tab])} selectedId={typeof event === 'string' ? event : undefined} initialTab={typeof tab === 'string' ? tab : undefined} />;
}
