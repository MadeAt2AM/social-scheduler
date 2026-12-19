export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { ReviewAskLink } from '@gitroom/frontend/components/launches/review.ask.link';

export const metadata: Metadata = {
  title: 'Review | Schedulify by MadeAt2Am',
  description: '',
};

export default async function Page(props: {
  params: Promise<{
    action: string;
  }>;
}) {
  const { action } = await props.params;
  return <ReviewAskLink action={action} />;
}
