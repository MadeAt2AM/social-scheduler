export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { Activate } from '@gitroom/frontend/components/auth/activate';
export const metadata: Metadata = {
  title: 'Activate your account | Schedulify by MadeAt2Am',
  description: '',
};
export default async function Auth() {
  return <Activate />;
}
