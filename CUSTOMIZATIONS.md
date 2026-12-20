# Changes on top of Postiz

Upstream: https://github.com/gitroomhq/postiz-app (AGPL-3.0). This fork keeps
its changes small and in their own folders so upstream releases merge easily.

## New files

| Path | What it does |
| --- | --- |
| `libraries/nestjs-libraries/src/custom/instance.settings.service.ts` | Instance settings stored in the database: sign-up mode, allowlist, storage per account, clean-up delay, SMTP. Promotes `INSTANCE_ADMIN_EMAILS` (or the first account) to instance admin |
| `libraries/nestjs-libraries/src/custom/signup.gate.service.ts` | Invite-only sign-up: closed, allowlist or open |
| `libraries/nestjs-libraries/src/custom/storage.quota.service.ts` | 10 GB per account limit and removal of files 7 days after their posts are published |
| `libraries/nestjs-libraries/src/custom/db.smtp.provider.ts` | Sends email with the SMTP settings from the admin area |
| `libraries/nestjs-libraries/src/custom/supported.links.ts` | Turns Google Drive, Dropbox and OneDrive share links into download links |
| `apps/backend/src/custom/instance-admin.controller.ts` | `/instance-admin/*` API for the admin area |
| `apps/backend/src/custom/link-import.controller.ts` | `/media-links/import` for Import from link |
| `apps/frontend/src/components/custom/*` | Admin area page and the Import from link button |
| `apps/frontend/src/app/(app)/(site)/admin/instance/page.tsx` | The admin area at `/admin/instance` |
| `docker-compose.dokploy.yml`, `.env.dokploy.example` | Dokploy stack |
| `.github/workflows/social-scheduler-*.yml`, `.github/scripts/dokploy-deploy.sh` | Image build and Dokploy deploy |
| `DEPLOY.md`, `CUSTOMIZATIONS.md` | Docs |

## Upstream files touched (small hooks only)

| File | Change |
| --- | --- |
| `libraries/nestjs-libraries/src/database/prisma/schema.prisma` | Adds the `InstanceSetting` model at the end |
| `libraries/nestjs-libraries/src/database/prisma/database.module.ts` | Registers the three custom services |
| `libraries/nestjs-libraries/src/database/prisma/media/media.service.ts` | `saveFile` checks the storage limit and records the file size |
| `libraries/nestjs-libraries/src/services/email.service.ts` | Uses the admin's SMTP settings when they are turned on |
| `apps/backend/src/services/auth/auth.service.ts` | `canRegister` asks the sign-up gate first |
| `apps/backend/src/api/api.module.ts` | Registers the two custom controllers |
| `apps/frontend/src/components/media/media.component.tsx` | Adds the Import from link button |
| `apps/frontend/src/components/layout/impersonate.tsx` | Adds an Admin link to the admin bar |
| `apps/frontend/src/components/layout/top.menu.tsx` | Adds an Admin item to the main menu for the instance admin |

## Taking upstream updates

```bash
git remote add upstream https://github.com/gitroomhq/postiz-app.git  # once
git fetch upstream
git merge upstream/main      # resolve conflicts in the files listed above
git push origin main         # builds and deploys
```

Back up the Postgres volume before merging a big upstream release, because
database changes are applied when the app starts.

## Upstream workflows

The upstream workflows are kept so merges stay clean. `stale.yml` and
`codeql.yml` act on this repo too; turn them off under Actions if you don't
want them. `build-containers.yml` only runs on tags.

## Privacy Policy and Terms of Service

- `apps/frontend/src/app/(app)/(preview)/privacy/page.tsx` and `.../terms/page.tsx`: public pages at `/privacy` and `/terms`, for the TikTok, Meta and Google app reviews. Shared layout in `apps/frontend/src/components/custom/legal-page.tsx`.
- `apps/frontend/src/proxy.ts`: lets `/privacy` and `/terms` through without a sign-in.
- `docker-compose.dokploy.yml`: `pull_policy: always` on the app, because Dokploy runs `compose up`, which otherwise keeps the cached `:latest` image. Contact email for the legal pages is `LEGAL_CONTACT_EMAIL` in `legal-page.tsx`.

## Public home page, TikTok post screen, domain

- `apps/frontend/src/app/(app)/(preview)/welcome/page.tsx`: public home page. `proxy.ts` shows it at `/` to signed-out visitors (signed-in people still go to the calendar).
- `apps/frontend/src/components/new-launch/providers/tiktok/tiktok.provider.tsx` and `tiktok.dto.ts`, plus `creatorInfo()` in `tiktok.provider.ts`: the TikTok post screen follows TikTok's content sharing guidelines (creator nickname, privacy options from creator info with no default, interactions off by default and greyed when the creator disabled them, disclosure labels, Music Usage Confirmation line, processing notice).
- Sign-up: the home page asks the backend (`/signup-status`, public, `apps/backend/src/custom/signup-status.controller.ts`) whether the admin set "Who can create an account" to Anyone, and shows Sign up and open wording only then.
- Domain is `scheduler.miniprojectlab.com`. On an existing app the deploy script only rewrites the `APP_URL` line of the Dokploy environment when the domain changes; every other line stays as it is.

## Branding: Schedulify by MadeAt2Am

- Icon `apps/frontend/public/schedulify-icon.png` (sidebar, small spots), wordmark `schedulify-wordmark.png` (home, legal pages, sign-in, connect link), favicons `favicon.ico`, `favicon.png`, `postiz-fav.png` (same file name, new picture) and `apple-touch-icon.png`.
- `components/new-layout/logo.tsx` and `components/ui/logo-text.component.tsx` show those images. The sign-in page shows the tagline instead of Postiz's user count and testimonials.
- The word "Postiz" in strings people see (UI text, translations, emails, tool descriptions) is now "Schedulify". Code comments, package names, env vars and documentation links (docs.postiz.com) are unchanged.
- Postiz is AGPL-3.0: `LICENSE` and copyright notices stay, and the public pages link to this repo as "Source code".

## TikTok (via Buffer)

- `libraries/nestjs-libraries/src/integrations/social/tiktok.buffer.provider.ts` (identifier `tiktok-buffer`), settings `dtos/posts/providers-settings/tiktok.buffer.dto.ts`, screen `apps/frontend/src/components/new-launch/providers/tiktok-buffer/`. Registered in `integration.manager.ts`, `all.providers.settings.ts` and `show.all.providers.tsx`.
- Each person connects with their own Buffer API key (needs posts, assets and account access) and, if they have several, the TikTok channel name. The key is stored with the channel token, which the app encrypts at rest.
- At publish time the media is uploaded to Buffer from its public URL (`uploads.buffer.com/uploads/url`), then `createPost` runs with `mode: shareNow`; the status is polled with the `post` query until `sent` or `error`.

## Large uploads

- `var/docker/nginx.conf`: `client_body_timeout`, `send_timeout`, and for `/api/` `proxy_send_timeout` and `proxy_read_timeout` raised to 600s (from nginx's 60s default), so uploads of large videos no longer end in a 504. The size cap stays at 2G in nginx and 1 GB per video in the backend.
