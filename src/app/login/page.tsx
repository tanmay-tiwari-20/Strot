import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';
import { safeDestination } from '@/lib/events';

export const metadata: Metadata = { title: 'Sign In' };

export default async function Login({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const { redirect } = await searchParams;
  return <AuthForm destination={safeDestination(typeof redirect === 'string' ? redirect : undefined, '')} />;
}
