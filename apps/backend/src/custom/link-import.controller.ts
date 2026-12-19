// social-scheduler customisation (see CUSTOMIZATIONS.md)
// "Import from link": fetches a video or image from Cloudinary, Google Drive,
// Dropbox, OneDrive or any direct https link into the media library.
import { Body, Controller, Get, HttpException, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { MediaService } from '@gitroom/nestjs-libraries/database/prisma/media/media.service';
import { StorageQuotaService } from '@gitroom/nestjs-libraries/custom/storage.quota.service';
import {
  SUPPORTED_LINK_SOURCES,
  toDirectDownloadUrl,
} from '@gitroom/nestjs-libraries/custom/supported.links';

@ApiTags('Media')
@Controller('/media-links')
export class LinkImportController {
  constructor(
    private _mediaService: MediaService,
    private _storage: StorageQuotaService
  ) {}

  @Get('/info')
  async info(@GetOrgFromRequest() org: Organization) {
    return {
      supported: SUPPORTED_LINK_SOURCES,
      storage: await this._storage.usage(org.id),
    };
  }

  @Post('/import')
  async importLink(
    @GetOrgFromRequest() org: Organization,
    @Body() body: { url: string }
  ) {
    let direct: string;
    try {
      direct = toDirectDownloadUrl(String(body?.url || ''));
    } catch (err: any) {
      throw new HttpException(err.message, 400);
    }
    try {
      return await this._mediaService.uploadFromUrl(org.id, direct, true);
    } catch (err: any) {
      if (err instanceof HttpException && err.getStatus() === 413) {
        throw err;
      }
      throw new HttpException(
        'Could not download that link. Check it is shared publicly and points to a single video or image file.',
        400
      );
    }
  }
}
