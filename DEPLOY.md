# Deploying social-scheduler on Dokploy

This repo is [Postiz](https://github.com/gitroomhq/postiz-app) with a few
changes for a small private group (see `CUSTOMIZATIONS.md`). It runs as one
Docker Compose app in its **own new Dokploy project**, `social-scheduler`, at
`https://scheduler.miniprojectlab.com`. The deploy workflow never deletes or
changes any other Dokploy project or app.

## How it works

1. **Scheduler: build image** runs on every push to `main`. It builds the app
   and publishes `ghcr.io/madeat2am/social-scheduler:latest`.
2. **Scheduler: deploy to Dokploy** runs after each successful build, or by
   hand. On its first run it creates the Dokploy project `social-scheduler`,
   a compose app of the same name, fresh random database passwords and the
   domain, then deploys. Later runs only redeploy that one app.

The script it runs, `.github/scripts/dokploy-deploy.sh`, can call only these
Dokploy endpoints: `project.all`, `project.create`, `compose.create`,
`compose.one`, `compose.update`, `compose.deploy`, `domain.byComposeId`,
`domain.create`. It has no delete calls, and it refuses to act if it finds
more than one project or app with its name.

## One-time setup

1. **DNS:** in Cloudflare, add an `A` record for `scheduler` on
   `miniprojectlab.com` pointing to your Dokploy server's IP. Set it to
   "DNS only" (grey cloud) so Let's Encrypt can issue the certificate.
2. **Dokploy API key:** in Dokploy, Settings, Profile, create a new API key.
3. **Store the key in GitHub:** in this repo, Settings, Secrets and
   variables, Actions, New repository secret. Name `DOKPLOY_API_KEY`, value
   the key. It is never printed in logs, and nobody else can read it.
4. **Optional, admin email:** on the same page, Variables tab, add
   `INSTANCE_ADMIN_EMAILS` with your email. Without it, the first account
   created on the site becomes the admin.
5. **First build:** Actions, "Scheduler: build image", Run workflow. It takes
   about 20 to 40 minutes the first time.
6. **Make the image public:** after the first build, open the org's
   Packages, `social-scheduler`, Package settings, Change visibility,
   Public. Dokploy can then pull it without a password. The image holds no
   secrets.
7. **Deploy:** Actions, "Scheduler: deploy to Dokploy", Run workflow. Then
   watch it in Dokploy under the `social-scheduler` project, Deployments.
8. **Create your account:** open `https://scheduler.miniprojectlab.com` and sign
   up. The first account is the admin. Sign-up then closes; you add your
   brother and friends from the admin area.

## After it is running

- **Admin area:** `https://scheduler.miniprojectlab.com/admin/instance` (also in
  the admin bar at the top). Create accounts, turn sign-up on or off, set
  storage per account and the clean-up delay, and set up SMTP.
- **Platform keys:** paste your Meta, Google and TikTok app keys into the
  Dokploy app's Environment tab (`FACEBOOK_APP_ID`, `YOUTUBE_CLIENT_ID`,
  `TIKTOK_CLIENT_ID` and so on), then Redeploy. Never put keys in git.
- **OAuth redirect URLs:** each platform app needs
  `https://scheduler.miniprojectlab.com/integrations/social/<provider>` as its
  redirect URL, for example `.../integrations/social/youtube`.

## Server size

Postiz with Temporal and Elasticsearch needs about 4 GB of RAM when idle;
8 GB is comfortable. Uploads live in the `postiz-uploads` volume, 10 GB per
account by default.
