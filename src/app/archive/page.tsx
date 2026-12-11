import type { Metadata } from 'next';
import EventDirectory from '@/components/EventDirectory';

export const metadata: Metadata = { title: 'Event Archive' };

export default function Archive() {
  return <EventDirectory archive />;
}
