import { ReactNode } from 'react';

// Static legal pages (Privacy Policy, Terms of Service) for this instance.
// They are public: the proxy lets /privacy and /terms through without a
// sign-in, because TikTok, Meta and Google review them.

export const LEGAL_EFFECTIVE_DATE = '19 December 2026';
export const LEGAL_CONTACT_EMAIL = 'chris@cyberslide.net';

export const LegalSection = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-[10px]">
    <h2 className="text-[20px] font-[600]">{title}</h2>
    <div className="flex flex-col gap-[10px] text-[15px] leading-[1.6] opacity-90">
      {children}
    </div>
  </section>
);

export const LegalLink = ({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) => (
  <a
    href={href}
    className="underline hover:opacity-80"
    target={href.startsWith('http') ? '_blank' : undefined}
    rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
  >
    {children}
  </a>
);

export const LegalPage = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <div className="min-h-screen w-full overflow-y-auto">
    <main className="mx-auto flex max-w-[820px] flex-col gap-[28px] px-[20px] py-[48px]">
      <header className="flex flex-col gap-[8px]">
        <div className="text-[14px] opacity-70">Social Scheduler</div>
        <h1 className="text-[32px] font-[700]">{title}</h1>
        <div className="text-[14px] opacity-70">
          Effective {LEGAL_EFFECTIVE_DATE}
        </div>
      </header>
      {children}
      <footer className="flex gap-[16px] border-t border-white/10 pt-[20px] text-[14px] opacity-80">
        <LegalLink href="/privacy">Privacy Policy</LegalLink>
        <LegalLink href="/terms">Terms of Service</LegalLink>
        <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
          {LEGAL_CONTACT_EMAIL}
        </LegalLink>
        <LegalLink href="/auth/login">Sign in</LegalLink>
      </footer>
    </main>
  </div>
);
