import { Metadata } from 'next';
import {
  APP_NAME,
  LEGAL_CONTACT_EMAIL,
  LegalLink,
  PUBLIC_PAGE_STYLE,
  SOURCE_CODE_URL,
} from '@gitroom/frontend/components/custom/legal-page';

// social-scheduler: the public home page. The proxy shows it at "/" to
// signed-out visitors; signed-in people still go straight to the calendar.

export const dynamic = 'force-dynamic';

// Whether anyone can sign up, from the admin's "Who can create an account"
// setting, so this page never says more than is true.
async function signupOpen(): Promise<boolean> {
  try {
    const res = await fetch(
      `${
        process.env.BACKEND_INTERNAL_URL || 'http://localhost:3000'
      }/signup-status`,
      { cache: 'no-store' }
    );
    if (!res.ok) return false;
    return !!(await res.json())?.open;
  } catch {
    return false;
  }
}

export const metadata: Metadata = {
  title: 'Schedulify by MadeAt2Am | Plan. Schedule. Grow.',
  description:
    'Plan, schedule and publish posts to YouTube, Instagram and TikTok from one calendar.',
};

const features = [
  {
    title: 'One calendar for every channel',
    text: 'See everything you have planned for YouTube, Instagram and TikTok in a single calendar, and move posts around by date and time.',
  },
  {
    title: 'Post to several channels at once',
    text: 'Write a post once, pick the channels, and adjust the caption and settings for each platform before it goes out.',
  },
  {
    title: 'Schedule ahead',
    text: 'Choose a date and time, and the post is published automatically. You can also publish straight away.',
  },
  {
    title: 'Your media, from anywhere',
    text: 'Upload photos and videos, or import them from a link on Google Drive, Dropbox, OneDrive or Cloudinary.',
  },
  {
    title: 'Platform settings built in',
    text: 'Set TikTok privacy, comments, Duet, Stitch and content disclosure, YouTube titles and privacy, and Instagram post or reel options.',
  },
  {
    title: 'See how posts perform',
    text: 'Check views, likes, comments and followers for your connected accounts in one place.',
  },
];

const steps = [
  'Create your account, or sign in if you already have one.',
  'Connect your YouTube, Instagram and TikTok accounts. You approve each one on the platform’s own sign-in screen.',
  'Create a post, upload or import your media, and choose the channels.',
  'Review the preview and settings for each platform, then schedule it or publish now.',
];

export default async function WelcomePage() {
  const open = await signupOpen();
  return (
    <div
      className="fixed inset-0 z-[1000] w-full overflow-y-auto"
      style={PUBLIC_PAGE_STYLE}
    >
      <main className="mx-auto flex max-w-[980px] flex-col gap-[56px] px-[20px] py-[48px]">
        <header className="flex items-center justify-between gap-[16px]">
          <a href="/" aria-label={APP_NAME}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/schedulify-wordmark.png"
              alt={APP_NAME}
              style={{ height: 56, width: 'auto' }}
            />
          </a>
          <nav className="flex items-center gap-[18px] text-[14px]">
            <LegalLink href="/privacy">Privacy Policy</LegalLink>
            <LegalLink href="/terms">Terms of Service</LegalLink>
            <a
              href="/auth/login"
              className="font-[600] hover:opacity-80"
              style={{ color: '#1b1d21' }}
            >
              Sign in
            </a>
            {open && (
              <a
                href="/auth"
                className="rounded-[8px] bg-[#612BD3] px-[16px] py-[8px] font-[600] hover:opacity-90"
                style={{ backgroundColor: '#5b21b6', color: '#ffffff' }}
              >
                Sign up
              </a>
            )}
          </nav>
        </header>

        <section className="flex flex-col gap-[18px]">
          <div className="text-[16px] font-[600]" style={{ color: '#2563eb' }}>
            Plan. Schedule. Grow.
          </div>
          <h1 className="text-[40px] font-[700] leading-[1.15]">
            Plan, schedule and publish your posts to YouTube, Instagram and
            TikTok from one place.
          </h1>
          <p className="max-w-[720px] text-[18px] leading-[1.6] opacity-90">
            Schedulify by MadeAt2Am is a content planning tool for creators and
            small teams. Write a post once, attach your video or photos, choose
            the accounts it should go to, and publish now or at the time you
            pick.
          </p>
          <div className="flex flex-wrap items-center gap-[14px]">
            <a
              href={open ? '/auth' : '/auth/login'}
              className="inline-block rounded-[8px] bg-[#612BD3] px-[22px] py-[12px] text-[16px] font-[600] hover:opacity-90"
              style={{ backgroundColor: '#5b21b6', color: '#ffffff' }}
            >
              {open ? 'Create your free account' : 'Sign in to your workspace'}
            </a>
            {open && (
              <a
                href="/auth/login"
                className="text-[15px] underline hover:opacity-80"
                style={{ color: '#5b21b6' }}
              >
                I already have an account
              </a>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-[20px]">
          <h2 className="text-[26px] font-[700]">What you can do</h2>
          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2">
            {features.map((f) => (
              <div
                key={f.title}
                className="flex flex-col gap-[8px] rounded-[12px] border border-[#e5e7eb] p-[18px]"
              >
                <h3 className="text-[17px] font-[600]">{f.title}</h3>
                <p className="text-[15px] leading-[1.6] opacity-85">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-[16px]">
          <h2 className="text-[26px] font-[700]">How it works</h2>
          <ol className="flex list-decimal flex-col gap-[8px] ps-[22px] text-[16px] leading-[1.6]">
            {steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-[12px]">
          <h2 className="text-[26px] font-[700]">Your accounts stay yours</h2>
          <p className="text-[16px] leading-[1.6] opacity-90">
            Nothing is posted unless you scheduled it. You choose who can see
            every post, and you can disconnect an account at any time, here or
            in the platform’s own settings. Uploaded media is deleted 7 days
            after it has been published. Read the{' '}
            <LegalLink href="/privacy">Privacy Policy</LegalLink> and{' '}
            <LegalLink href="/terms">Terms of Service</LegalLink> for the
            details.
          </p>
        </section>

        <section className="flex flex-col gap-[12px]">
          <h2 className="text-[26px] font-[700]">Getting an account</h2>
          <p className="text-[16px] leading-[1.6] opacity-90">
            {open
              ? 'Schedulify is open to everyone. Sign up with your email to get your own workspace with 10 GB of media storage, then connect your accounts. For any question, email '
              : 'Accounts are created by the administrator. To ask for one, or for any question, email '}
            <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
              {LEGAL_CONTACT_EMAIL}
            </LegalLink>
            .
          </p>
        </section>

        <footer className="flex flex-wrap gap-[16px] border-t border-[#e5e7eb] pt-[20px] text-[14px] opacity-80">
          <span>{APP_NAME}</span>
          <LegalLink href="/privacy">Privacy Policy</LegalLink>
          <LegalLink href="/terms">Terms of Service</LegalLink>
          <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
            {LEGAL_CONTACT_EMAIL}
          </LegalLink>
          <LegalLink href={SOURCE_CODE_URL}>Source code</LegalLink>
        </footer>
      </main>
    </div>
  );
}
