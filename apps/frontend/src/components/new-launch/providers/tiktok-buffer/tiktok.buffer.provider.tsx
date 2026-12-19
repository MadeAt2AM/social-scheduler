'use client';

// social-scheduler: settings for "TikTok (via Buffer)" (see CUSTOMIZATIONS.md)
import { FC, useMemo } from 'react';
import {
  PostComment,
  withProvider,
} from '@gitroom/frontend/components/new-launch/providers/high.order.provider';
import { TikTokBufferDto } from '@gitroom/nestjs-libraries/dtos/posts/providers-settings/tiktok.buffer.dto';
import { useSettings } from '@gitroom/frontend/components/launches/helpers/use.values';
import { useIntegration } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { Checkbox } from '@gitroom/react/form/checkbox';
import { Input } from '@gitroom/react/form/input';
import clsx from 'clsx';

const TikTokBufferSettings: FC = () => {
  const { watch, register } = useSettings();
  const { value, integration } = useIntegration();
  const disclose = watch('disclose');
  const brandOrganic = watch('brand_organic_toggle');
  const brandContent = watch('brand_content_toggle');
  const isPhoto = useMemo(
    () =>
      (value?.[0]?.image?.length ?? 0) > 0 &&
      value?.[0]?.image?.every(
        (p: any) => !/\.(mp4|mov|m4v|webm|avi)(\?|$)/i.test(p?.path || '')
      ),
    [value]
  );
  const label = brandContent
    ? `Your ${isPhoto ? 'photo' : 'video'} will be labeled as "Paid partnership"`
    : brandOrganic
    ? `Your ${isPhoto ? 'photo' : 'video'} will be labeled as "Promotional content"`
    : 'You need to indicate if your content promotes yourself, a third party, or both';

  return (
    <div className="flex flex-col gap-[14px]">
      <div className="text-[14px]">
        Posting to TikTok account{' '}
        <strong>{integration?.name || ''}</strong> through your Buffer. At the
        scheduled time Schedulify sends the post to Buffer, and Buffer publishes
        it to TikTok straight away.
      </div>
      {isPhoto && (
        <Input label="Title (photo posts)" {...register('title')} maxLength={90} />
      )}
      <Checkbox
        variant="hollow"
        label="Made with AI"
        {...register('isAiGenerated', { value: false })}
      />
      <Checkbox
        variant="hollow"
        label="Disclose post content"
        {...register('disclose', { value: false })}
      />
      <div className="text-[13px] opacity-80 text-balance">
        Turn on to disclose that this post promotes goods or services in
        exchange for something of value.
      </div>
      <div
        className={clsx(
          'flex flex-col gap-[10px]',
          !disclose && 'invisible h-0 overflow-hidden'
        )}
      >
        <Checkbox
          variant="hollow"
          label="Your brand (you are promoting yourself or your own business)"
          {...register('brand_organic_toggle', { value: false })}
        />
        <Checkbox
          variant="hollow"
          label="Branded content (you are promoting another brand or a third party)"
          {...register('brand_content_toggle', { value: false })}
        />
        <div className="bg-tableBorder p-[10px] rounded-[10px] text-[13px]">
          {label}
        </div>
      </div>
      <div className="text-[13px] opacity-80 text-balance">
        The post appears in your Buffer with Buffer&apos;s own TikTok settings,
        and its status shows here once Buffer has published it. It may take a
        few minutes to be visible on your TikTok profile.
      </div>
    </div>
  );
};

export default withProvider({
  postComment: PostComment.COMMENT,
  minimumCharacters: [],
  SettingsComponent: TikTokBufferSettings,
  CustomPreviewComponent: undefined,
  dto: TikTokBufferDto,
  maximumCharacters: 2200,
  comments: false,
});
