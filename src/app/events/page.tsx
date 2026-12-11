import type { Metadata } from 'next';
import EventDirectory from '@/components/EventDirectory';

export const metadata: Metadata = { title: 'Events' };

export default function Events() {
  return <EventDirectory />;
}
