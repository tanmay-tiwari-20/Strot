import type { Metadata } from 'next';
import { CommunityDirectory } from '@/components/CommunityCalendars';

export const metadata: Metadata = { title: 'Community Calendars' };

export default function Calendars() {
  return <CommunityDirectory />;
}
