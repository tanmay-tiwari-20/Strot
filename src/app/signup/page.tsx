import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';
import { safeDestination } from '@/lib/events';

export const metadata: Metadata = { title: 'Create an Account' };

export default async function Signup({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const { redirect } = await searchParams;
  return <AuthForm signup destination={safeDestination(typeof redirect === 'string' ? redirect : undefined, '')} />;
}
