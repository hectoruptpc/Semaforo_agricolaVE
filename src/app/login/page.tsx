import { redirect } from 'next/navigation';
import LoginClient from '@/components/LoginClient';
import { getCurrentUser, isGoogleAuthConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/');
  }
  return <LoginClient googleEnabled={isGoogleAuthConfigured} />;
}
