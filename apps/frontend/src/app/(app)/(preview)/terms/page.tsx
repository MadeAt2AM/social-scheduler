import { Metadata } from 'next';
import {
  LEGAL_CONTACT_EMAIL,
  LegalLink,
  LegalPage,
  LegalSection,
} from '@gitroom/frontend/components/custom/legal-page';

export const metadata: Metadata = {
  title: 'Terms of Service | Schedulify by MadeAt2Am',
  description: 'The terms for using Schedulify by MadeAt2Am.',
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <LegalSection title="Agreement">
        <p>
          These terms apply to your use of Schedulify by MadeAt2Am at
          scheduler.miniprojectlab.com (the &quot;service&quot;). By signing in
          or using the service, you agree to them and to our{' '}
          <LegalLink href="/privacy">Privacy Policy</LegalLink>. If you do not
          agree, please do not use the service.
        </p>
      </LegalSection>

      <LegalSection title="The service">
        <p>
          The service lets you connect your own social media accounts, such as
          YouTube, Instagram and TikTok, and create, schedule and publish posts
          to them. It is provided free of charge. You can create an account
          yourself when sign-up is open, or the administrator can create one for
          you.
        </p>
      </LegalSection>

      <LegalSection title="Your account">
        <ul className="list-disc ps-[20px]">
          <li>
            Anyone can sign up while sign-up is open. Each account gets its own
            workspace. You need to confirm your email address before you can use
            it.
          </li>
          <li>
            Give accurate details when you sign up, and keep them up to date.
          </li>
          <li>Keep your password safe and do not share your account.</li>
          <li>
            You are responsible for what happens in your account and workspace,
            including posts scheduled by people you give access to.
          </li>
          <li>
            You must be at least 13 years old, and old enough to use each
            platform you connect.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Your content">
        <p>
          You keep all rights to the content you upload and publish. You give us
          permission to store, process and send that content only as needed to
          publish it to the accounts you choose and to show it to you in the
          app.
        </p>
        <p>
          You are responsible for your content and must have the rights to
          publish it. Do not use the service to post anything illegal,
          infringing, harmful, hateful, deceptive or spam, or anything that
          breaks the rules of the platform you publish to.
        </p>
      </LegalSection>

      <LegalSection title="Connected platforms">
        <p>
          When you connect a platform, you also remain bound by that
          platform&apos;s own terms and policies, including the{' '}
          <LegalLink href="https://www.youtube.com/t/terms">
            YouTube Terms of Service
          </LegalLink>
          , the{' '}
          <LegalLink href="https://www.tiktok.com/legal/terms-of-service">
            TikTok Terms of Service
          </LegalLink>{' '}
          and the{' '}
          <LegalLink href="https://help.instagram.com/581066165581870">
            Instagram Terms of Use
          </LegalLink>
          . The platforms decide what they accept and may limit, delay or remove
          posts. We are not responsible for their actions, outages or changes to
          their services.
        </p>
      </LegalSection>

      <LegalSection title="Storage">
        <p>
          Each account can store up to 10 GB of uploaded media. When you reach
          the limit, you can import media from a link instead, for example from
          Google Drive, Dropbox, OneDrive or Cloudinary. Uploaded media is
          deleted automatically 7 days after its posts are published. Keep your
          own copies of anything you want to keep.
        </p>
      </LegalSection>

      <LegalSection title="Availability and changes">
        <p>
          We try to keep the service running, but we do not promise it will
          always be available, error free, or that every scheduled post will be
          published on time. We may change, pause or stop the service, and may
          suspend or close an account that breaks these terms.
        </p>
      </LegalSection>

      <LegalSection title="No warranty and limited liability">
        <p>
          The service is provided &quot;as is&quot;, without warranties of any
          kind. To the extent the law allows, we are not liable for any lost
          content, lost data, lost income, or indirect or consequential loss
          arising from your use of the service.
        </p>
      </LegalSection>

      <LegalSection title="Ending your use">
        <p>
          You can stop using the service at any time, disconnect your channels,
          and delete your account yourself from Settings in the app. The{' '}
          <LegalLink href="/privacy">Privacy Policy</LegalLink> explains what is
          removed. You can also ask us to delete it at{' '}
          <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
            {LEGAL_CONTACT_EMAIL}
          </LegalLink>
          .
        </p>
      </LegalSection>

      <LegalSection title="Governing law">
        <p>These terms are governed by the laws of Singapore.</p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          We may update these terms, and the effective date above will change
          when we do. Continuing to use the service after a change means you
          accept the new terms. For any question, email{' '}
          <LegalLink href={`mailto:${LEGAL_CONTACT_EMAIL}`}>
            {LEGAL_CONTACT_EMAIL}
          </LegalLink>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
