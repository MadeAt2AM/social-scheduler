import { ReactNode } from 'react';

// Static legal pages (Privacy Policy, Terms of Service) for this instance.
// They are public: the proxy lets /privacy and /terms through without a
// sign-in, because TikTok, Meta and Google review them.

export const LEGAL_EFFECTIVE_DATE = '19 December 2026';
export const LEGAL_CONTACT_EMAIL = 'chris@cyberslide.net';

// Fixed colours: these public pages must not follow the app's light or dark
// theme, which can leave dark text on a dark background.
export const PUBLIC_PAGE_STYLE = {
  backgroundColor: '#ffffff',
  color: '#1b1d21',
  colorScheme: 'light' as const,
};
export const PUBLIC_LINK_COLOR = '#5b21b6';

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
    style={{ color: PUBLIC_LINK_COLOR }}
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
  <div
    className="fixed inset-0 z-[1000] w-full overflow-y-auto"
    style={PUBLIC_PAGE_STYLE}
  >
    <main className="mx-auto flex max-w-[820px] flex-col gap-[28px] px-[20px] py-[48px]">
      <header className="flex flex-col gap-[8px]">
        <div className="text-[14px] opacity-70">Social Scheduler</div>
        <h1 className="text-[32px] font-[700]">{title}</h1>
        <div className="text-[14px] opacity-70">
          Effective {LEGAL_EFFECTIVE_DATE}
        </div>
      </header>
      {children}
      <footer className="flex gap-[16px] border-t border-[#e5e7eb] pt-[20px] text-[14px] opacity-80">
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
