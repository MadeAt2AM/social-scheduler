import { Metadata } from 'next';
import {
  LEGAL_CONTACT_EMAIL,
  LegalLink,
  LegalPage,
  LegalSection,
} from '@gitroom/frontend/components/custom/legal-page';

export const metadata: Metadata = {
  title: 'Privacy Policy | Schedulify by MadeAt2Am',
  description:
    'How Schedulify by MadeAt2Am collects, uses, stores and deletes your information.',
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection title="About this service">
        <p>
          Schedulify by MadeAt2Am (at scheduler.miniprojectlab.com) is a free
          tool for planning and publishing posts to your own social media
          accounts. Its source code is public on GitHub. This policy explains
          what information the service handles, why, and how you can remove it.
        </p>
      </LegalSection>

      <LegalSection title="Information we collect">
        <p>
          <strong>Account details.</strong> When you sign up, you give us your
          name, email address and a password, which we store only in hashed
          form. We also create a workspace for you. If the administrator creates
          your account instead, they enter your name and email, and you set your
          own password.
        </p>
        <p>
          <strong>Email verification.</strong> We send a link to the email
          address you sign up with, to confirm it is yours before you can use
          the account. We use your email address only for messages about your
          account, such as this link, password resets and notices about your
          posts. We do not send marketing emails.
        </p>
        <p>
          <strong>Connected social accounts.</strong> When you connect a channel
          such as YouTube, Instagram or TikTok, we receive the access tokens
          that platform issues, plus basic profile information: your account or
          channel name, profile picture and account ID. We only receive the
          permissions you approve on the platform&apos;s own consent screen.
        </p>
        <p>
          <strong>Content you create.</strong> The text, images and videos you
          upload or import from a link, and the posts and schedules you set up.
        </p>
        <p>
          <strong>Platform statistics.</strong> Where you allow it, counts such
          as views, likes, comments and followers for your own accounts and
          posts, so you can see how they perform.
        </p>
        <p>
          <strong>Technical data.</strong> A sign-in cookie that keeps you
          logged in, and standard server logs (such as IP address and time of
          request) used to keep the service secure and working.
        </p>
      </LegalSection>

      <LegalSection title="How we use your information">
        <p>We use this information only to run the service for you:</p>
        <ul className="list-disc ps-[20px]">
          <li>to sign you in and keep your workspace separate from others;</li>
          <li>
            to publish the posts you create, at the times you choose, to the
            accounts you connected;
          </li>
          <li>to show you your posts, calendar and account statistics;</li>
          <li>
            to send you service emails, such as an invitation or a password
            reset link.
          </li>
        </ul>
        <p>
          We do not sell your information, use it for advertising, or share it
          with anyone except as described below. We never post anything to your
          accounts unless you (or someone you gave access to your workspace)
          scheduled it.
        </p>
      </LegalSection>

      <LegalSection title="TikTok">
        <p>
          If you connect TikTok, we use TikTok&apos;s Login Kit and Content
          Posting API to read your basic profile (display name, avatar and open
          ID), read your account statistics and video list, and upload and
          publish the videos and photos you choose, with the caption, privacy
          level and interaction settings you pick in the app. Videos are sent to
          TikTok only when you publish or schedule them. You can revoke access
          at any time in the TikTok app under Settings and privacy, Security and
          permissions, Apps and services permissions.
        </p>
      </LegalSection>

      <LegalSection title="YouTube and Google">
        <p>
          If you connect YouTube, we use the YouTube API Services to upload the
          videos you choose, set their title, description, privacy and
          thumbnail, and read your channel details and statistics. By connecting
          YouTube you also agree to the{' '}
          <LegalLink href="https://www.youtube.com/t/terms">
            YouTube Terms of Service
          </LegalLink>
          , and Google&apos;s handling of your data is described in the{' '}
          <LegalLink href="https://policies.google.com/privacy">
            Google Privacy Policy
          </LegalLink>
          . You can revoke access at any time on your{' '}
          <LegalLink href="https://myaccount.google.com/permissions">
            Google account permissions page
          </LegalLink>
          .
        </p>
        <p>
          Our use of information received from Google APIs adheres to the{' '}
          <LegalLink href="https://developers.google.com/terms/api-services-user-data-policy">
            Google API Services User Data Policy
          </LegalLink>
          , including the Limited Use requirements.
        </p>
      </LegalSection>

      <LegalSection title="Instagram and Meta">
        <p>
          If you connect Instagram, we use Instagram&apos;s API with Instagram
          Login to read your basic profile, publish the posts and reels you
          choose, read and reply to comments on your posts, and read your
          insights. You can remove access at any time in Instagram under
          Settings, Website permissions, Apps and websites.
        </p>
      </LegalSection>

      <LegalSection title="Who we share information with">
        <ul className="list-disc ps-[20px]">
          <li>
            <strong>The platforms you connect</strong>, which receive the posts
            and media you choose to publish to them.
          </li>
          <li>
            <strong>Our email provider</strong>, which delivers service emails
            to your address.
          </li>
          <li>
            <strong>People in your workspace</strong>, if you or the
            administrator add them, who can see and manage that workspace&apos;s
            channels and posts.
          </li>
          <li>
            <strong>Authorities</strong>, only where the law requires it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Where your data is stored and how long we keep it">
        <p>
          Data is stored on a private server we manage. Access tokens are kept
          in our database and used only to act on your behalf as described
          above.
        </p>
        <p>
          Each account can store up to 10 GB of uploaded media. Uploaded media
          is deleted automatically 7 days after every post that uses it has been
          published. Account details, posts and connected accounts are kept
          while your account is active. When you disconnect a channel, we stop
          using its tokens. When you delete your account, we remove your name,
          email address and password from it, and close any workspace that only
          you belong to, removing its connected accounts and their tokens. To
          have any media you uploaded removed straight away as well, email us at
          the address below.
        </p>
      </LegalSection>

      <LegalSection title="Your choices and rights">
        <p>
          You can view and change your posts and connected channels at any time
          in the app, disconnect any channel, and delete your media. You can
          delete your account yourself from Settings in the app. To get a copy
          of your data, correct it, or ask us to delete your account for you,
          email{' '}
          <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
            {LEGAL_CONTACT_EMAIL}
          </LegalLink>{' '}
          and we will act on your request within 30 days.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We use encrypted connections (HTTPS), hashed passwords and access
          controls to protect your information. No system is perfectly secure,
          so please use a strong, unique password.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          The service is not meant for anyone under 13, or under the minimum age
          the connected platforms require, and we do not knowingly collect their
          information.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          We may update this policy, and the effective date above will change
          when we do. For any question about this policy or your data, email{' '}
          <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
            {LEGAL_CONTACT_EMAIL}
          </LegalLink>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
