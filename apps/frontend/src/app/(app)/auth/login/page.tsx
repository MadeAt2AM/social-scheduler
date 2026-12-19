export const dynamic = 'force-dynamic';
import { Login } from '@gitroom/frontend/components/auth/login';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Login | Schedulify by MadeAt2Am',
  description: '',
};
export default async function Auth() {
  return <Login />;
}
