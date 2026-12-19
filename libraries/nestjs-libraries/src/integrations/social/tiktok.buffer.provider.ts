// social-scheduler customisation (see CUSTOMIZATIONS.md)
// "TikTok (via Buffer)": the post is scheduled here as usual; at publish time
// it is sent to the person's own Buffer account with "share now", and Buffer
// publishes it to their TikTok. The status is read back from Buffer.
// Each person pastes their own Buffer API key, which is stored encrypted with
// the channel like any other channel token, and never logged.
import dayjs from 'dayjs';
import { basename, extname } from 'path';
import { Integration } from '@prisma/client';
import { makeSecureId } from '@gitroom/nestjs-libraries/services/make.secure.id';
import {
  BadBody,
  Disconnect,
  SocialAbstract,
  ValidityMedia,
} from '@gitroom/nestjs-libraries/integrations/social.abstract';
import {
  AuthTokenDetails,
  PendingCheckResponse,
  PostDetails,
  PostResponse,
  SocialProvider,
} from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { TikTokBufferDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/tiktok.buffer.dto';
import { Rules } from '@gitroom/nestjs-libraries/chat/rules.description.decorator';

const API = 'https://api.buffer.com';
const UPLOAD_URL = 'https://uploads.buffer.com/uploads/url';

type BufferCreds = { k: string; o: string; c: string };

class BufferApiError extends Error {
  constructor(message: string, public status = 0, public unauthorized = false) {
    super(message);
  }
}

@Rules(
  'TikTok (via Buffer) needs one video, or one or more pictures. The post is handed to the account owner\'s Buffer at publish time and Buffer publishes it to TikTok.'
)
export class TiktokBufferProvider extends SocialAbstract implements SocialProvider {
  identifier = 'tiktok-buffer';
  name = 'TikTok (via Buffer)';
  isBetweenSteps = false;
  scopes = [] as string[];
  editor = 'normal' as const;
  dto = TikTokBufferDto;
  override maxConcurrentJob = 5;
  // The key does not expire and cannot be refreshed
  noRefreshBeforeCall = true;

  maxLength() {
    return 2200;
  }

  async customFields() {
    return [
      {
        key: 'apiKey',
        label: 'Buffer API key',
        validation: `/^.{10,}$/`,
        type: 'password' as const,
        hint: 'In Buffer: Settings, API, create a key with posts, assets and account access, then paste it here.',
      },
      {
        key: 'channel',
        label: 'TikTok channel name in Buffer',
        defaultValue: '',
        validation: `/^.*$/`,
        type: 'text' as const,
        hint: 'Leave empty if your Buffer has only one TikTok channel. Otherwise type its name exactly as Buffer shows it.',
      },
    ];
  }

  private creds(token: string): BufferCreds {
    try {
      const c = JSON.parse(token);
      if (c?.k && c?.c) return c;
    } catch (e) {}
    throw new Disconnect(
      this.identifier,
      '{}',
      '{}',
      'Reconnect this channel with your Buffer API key'
    );
  }

  private async gql<T = any>(key: string, query: string, variables?: any): Promise<T> {
    const res = await fetch(API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ query, variables }),
    });
    const text = await res.text();
    if (res.status === 401 || res.status === 403) {
      throw new BufferApiError('Buffer refused the API key', res.status, true);
    }
    let json: any = {};
    try {
      json = JSON.parse(text);
    } catch (e) {
      throw new BufferApiError(`Buffer answered with status ${res.status}`, res.status);
    }
    if (json?.errors?.length) {
      const msg = json.errors.map((e: any) => e?.message).filter(Boolean).join('; ');
      const unauthorized = json.errors.some((e: any) =>
        /unauthori[sz]ed|forbidden|invalid token|api key/i.test(
          `${e?.extensions?.code || ''} ${e?.message || ''}`
        )
      );
      throw new BufferApiError(msg || 'Buffer returned an error', res.status, unauthorized);
    }
    return json.data as T;
  }

  async refreshToken(refreshToken: string): Promise<AuthTokenDetails> {
    return {
      refreshToken,
      expiresIn: dayjs().add(100, 'years').unix() - dayjs().unix(),
      accessToken: refreshToken,
      id: '',
      name: '',
      picture: '',
      username: '',
    };
  }

  async generateAuthUrl() {
    const state = makeSecureId(6);
    return { url: state, codeVerifier: makeSecureId(10), state };
  }

  async authenticate(params: { code: string; codeVerifier: string; refresh?: string }) {
    let body: { apiKey?: string; channel?: string } = {};
    try {
      body = JSON.parse(Buffer.from(params.code, 'base64').toString());
    } catch (e) {
      return 'Paste your Buffer API key';
    }
    // Spaces and line breaks sneak in when a key is copied; drop them
    const key = (body.apiKey || '').replace(/\s+/g, '');
    const wanted = (body.channel || '').trim().toLowerCase();
    if (!key) return 'Paste your Buffer API key';
    // Buffer shows a saved key as dots; only the full key works
    if (/[\u2022\u25CF\u00B7*]/.test(key)) {
      return 'This looks like a hidden key. Copy the full key from Buffer, or create a new one.';
    }
    if (!/^[\x21-\x7E]+$/.test(key)) {
      return 'The key has characters a Buffer key never has. Copy the full key from Buffer again, or create a new one.';
    }

    try {
      const { account } = await this.gql(
        key,
        'query { account { organizations { id name } } }'
      );
      const orgs: { id: string; name: string }[] = account?.organizations || [];
      const tiktok: any[] = [];
      for (const org of orgs) {
        const { channels } = await this.gql(
          key,
          'query Channels($input: ChannelsInput!) { channels(input: $input) { id service name displayName avatar isDisconnected isLocked } }',
          { input: { organizationId: org.id } }
        );
        for (const ch of channels || []) {
          if (String(ch?.service).toLowerCase() === 'tiktok') {
            tiktok.push({ ...ch, organizationId: org.id });
          }
        }
      }
      if (!tiktok.length) {
        return 'No TikTok channel found in this Buffer account. Connect your TikTok in Buffer first, then try again.';
      }
      const label = (c: any) => c.displayName || c.name;
      let pick = tiktok;
      if (wanted) {
        pick = tiktok.filter(
          (c) =>
            String(c.name || '').toLowerCase() === wanted ||
            String(c.displayName || '').toLowerCase() === wanted ||
            String(c.name || '').toLowerCase() === wanted.replace(/^@/, '')
        );
        if (!pick.length) {
          return `No TikTok channel called "${body.channel}" in Buffer. Your TikTok channels: ${tiktok
            .map(label)
            .join(', ')}`;
        }
      } else if (tiktok.length > 1) {
        return `Your Buffer has several TikTok channels: ${tiktok
          .map(label)
          .join(', ')}. Type the one to use in the channel name box.`;
      }
      const ch = pick[0];
      if (ch.isDisconnected) {
        return 'This TikTok channel is disconnected in Buffer. Reconnect it in Buffer, then try again.';
      }
      if (ch.isLocked) {
        return 'This TikTok channel is locked in Buffer (over your plan\'s channel limit). Unlock it in Buffer, then try again.';
      }
      const token = JSON.stringify({ k: key, o: ch.organizationId, c: ch.id } as BufferCreds);
      return {
        id: `buffer_${ch.id}`,
        name: label(ch),
        accessToken: token,
        refreshToken: token,
        expiresIn: dayjs().add(100, 'years').unix() - dayjs().unix(),
        picture: ch.avatar || '',
        username: ch.name || label(ch),
      };
    } catch (e: any) {
      if (e instanceof BufferApiError && e.unauthorized) {
        return 'Buffer did not accept this API key. Check it and that it has posts, assets and account access.';
      }
      return 'Could not reach Buffer just now. Check the key and try again in a minute.';
    }
  }

  override async checkValidity(items: Array<ValidityMedia[]>): Promise<string | true> {
    const [first] = items ?? [];
    if (!first?.length) return 'Add a video or pictures for TikTok';
    const isVideo = (p: ValidityMedia) => /\.(mp4|mov|m4v|webm|avi)(\?|$)/i.test(p?.path || '');
    if (first.length > 1 && first.some(isVideo)) {
      return 'TikTok takes one video, or pictures only';
    }
    return true;
  }

  // Upload one file to Buffer from its public URL, answer the asset id
  private async uploadFromUrl(creds: BufferCreds, url: string): Promise<string> {
    let name = basename(new URL(url).pathname) || 'media';
    if (!extname(name)) name += '.mp4';
    for (let attempt = 0; attempt < 3; attempt++) {
      const res = await fetch(UPLOAD_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${creds.k}`,
          Prefer: 'wait=60',
        },
        body: JSON.stringify({ url, metadata: { name, organizationId: creds.o } }),
      });
      const text = await res.text();
      if (res.status === 401 || res.status === 403) {
        throw new Disconnect(
          this.identifier,
          '{}',
          '{}',
          'Buffer refused the API key. Make a new key with assets access and reconnect this channel.'
        );
      }
      if (res.status === 200 || res.status === 201 || res.status === 202) {
        let json: any = {};
        try {
          json = JSON.parse(text);
        } catch (e) {}
        const id = json?.id || json?.asset?.id || json?.data?.id;
        if (id) return id;
      }
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 5000 * (attempt + 1)));
        continue;
      }
      throw new BadBody(
        this.identifier,
        text.slice(0, 2000),
        '{}',
        res.status === 422
          ? 'Buffer could not download the media file from Schedulify'
          : `Buffer refused the media upload (status ${res.status})`
      );
    }
    throw new BadBody(this.identifier, '{}', '{}', 'Buffer is busy, the media upload did not go through');
  }

  async post(
    id: string,
    accessToken: string,
    postDetails: PostDetails<TikTokBufferDto>[],
    integration: Integration
  ): Promise<PostResponse[]> {
    const creds = this.creds(accessToken);
    const [first] = postDetails;
    const media = first?.media || [];
    if (!media.length) {
      throw new BadBody(this.identifier, '{}', '{}', 'TikTok needs a video or pictures');
    }

    const assets: any[] = [];
    for (const m of media) {
      const assetId = await this.uploadFromUrl(creds, m.path);
      assets.push(
        m.type === 'video' || /\.(mp4|mov|m4v|webm|avi)(\?|$)/i.test(m.path)
          ? { video: { id: assetId } }
          : { image: { id: assetId, metadata: { altText: m.alt || '' } } }
      );
    }

    const s = first.settings || ({} as TikTokBufferDto);
    const tiktok: any = {};
    if (s.title) tiktok.title = s.title;
    if (this.assetBoolean(s.isAiGenerated as any)) tiktok.isAiGenerated = true;
    if (this.assetBoolean(s.disclose as any)) {
      if (this.assetBoolean(s.brand_organic_toggle as any)) tiktok.isBrandOrganic = true;
      if (this.assetBoolean(s.brand_content_toggle as any)) tiktok.isBrandedContent = true;
    }

    const input: any = {
      text: first.message || '',
      channelId: creds.c,
      schedulingType: 'automatic',
      mode: 'shareNow',
      assets,
      ...(Object.keys(tiktok).length ? { metadata: { tiktok } } : {}),
    };

    const mutation =
      'mutation CreatePost($input: CreatePostInput!) { createPost(input: $input) { __typename ... on PostActionSuccess { post { id status externalLink } } ... on MutationError { message } } }';

    let result: any;
    // A video Buffer is still processing can be refused for a moment: retry
    // only on a refusal, never after a success, so the post is made once.
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const data = await this.gql(creds.k, mutation, { input });
        result = data?.createPost;
      } catch (e: any) {
        if (e instanceof BufferApiError && e.unauthorized) {
          throw new Disconnect(
            this.identifier,
            '{}',
            '{}',
            'Buffer refused the API key. Reconnect this channel with a new key.'
          );
        }
        throw new BadBody(this.identifier, '{}', '{}', `Buffer: ${e?.message || 'error'}`);
      }
      if (result?.post?.id) break;
      const msg = String(result?.message || '');
      if (/process|not ready|uploading/i.test(msg) && attempt < 5) {
        await new Promise((r) => setTimeout(r, 20000));
        continue;
      }
      throw new BadBody(
        this.identifier,
        JSON.stringify(result || {}).slice(0, 2000),
        '{}',
        `Buffer did not take the post: ${msg || 'unknown reason'}`
      );
    }

    const bufferPost = result.post;
    if (String(bufferPost.status).toLowerCase() === 'sent') {
      return [
        {
          id: first.id,
          postId: bufferPost.id,
          releaseURL: bufferPost.externalLink || 'https://www.tiktok.com/',
          status: 'completed',
        },
      ];
    }
    return [
      {
        id: first.id,
        postId: bufferPost.id,
        releaseURL: '',
        status: 'pending',
        pendingData: { bufferPostId: bufferPost.id },
      },
    ];
  }

  override async checkPostStatus(
    accessToken: string,
    pendingData: { bufferPostId: string },
    integration: Integration
  ): Promise<PendingCheckResponse> {
    const creds = this.creds(accessToken);
    const queries = [
      'query Post($input: PostInput!) { post(input: $input) { id status externalLink error { message } } }',
      'query Post($input: PostInput!) { post(input: $input) { id status externalLink } }',
    ];
    let post: any;
    for (const q of queries) {
      try {
        post = (await this.gql(creds.k, q, { input: { id: pendingData.bufferPostId } }))?.post;
        break;
      } catch (e: any) {
        if (e instanceof BufferApiError && e.unauthorized) {
          throw new Disconnect(this.identifier, '{}', '{}', 'Buffer refused the API key.');
        }
        // try the smaller query, then keep polling: the post may be live
      }
    }
    if (!post) return { status: 'pending', pendingData };

    const status = String(post.status || '').toLowerCase();
    if (status === 'sent') {
      return {
        status: 'completed',
        postId: post.id,
        releaseURL: post.externalLink || 'https://www.tiktok.com/',
      };
    }
    if (status === 'error') {
      throw new BadBody(
        this.identifier,
        JSON.stringify(post).slice(0, 2000),
        '{}',
        `Buffer could not publish to TikTok: ${post?.error?.message || 'see the post in Buffer'}`
      );
    }
    return { status: 'pending', pendingData };
  }
}
