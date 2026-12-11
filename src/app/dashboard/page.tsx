import type { Metadata } from 'next';
import ProgramDashboard from '@/components/ProgramDashboard';

export const metadata: Metadata = { title: 'My Programs' };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ registered?: string }> }) {
  const { registered } = await searchParams;
  return <ProgramDashboard highlighted={typeof registered === 'string' ? registered : undefined} />;
}
