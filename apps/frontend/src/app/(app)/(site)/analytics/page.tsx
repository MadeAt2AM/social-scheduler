export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { PlatformAnalytics } from '@gitroom/frontend/components/platform-analytics/platform.analytics';
export const metadata: Metadata = {
  title: 'Analytics | Schedulify by MadeAt2Am',
  description: '',
};
export default async function Index() {
  return <PlatformAnalytics />;
}
