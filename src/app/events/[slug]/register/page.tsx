import RegistrationForm from '@/components/RegistrationForm';

export default async function RegisterPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const [{ slug }, { ref }] = await Promise.all([params, searchParams]);
  return <RegistrationForm slug={slug} referral={typeof ref === 'string' && /^[A-Z0-9]{10}$/.test(ref) ? ref : undefined} />;
}
