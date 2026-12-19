// social-scheduler customisation (see CUSTOMIZATIONS.md)
// - Each account (organisation) may store up to the admin's quota (10 GB by
//   default) of uploaded media on the server's disk.
// - Media is deleted a few days (7 by default) after every post that uses it
//   has been published, which frees the space again.
import {
  HttpException,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { stat } from 'fs/promises';
import { resolve, sep } from 'path';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { InstanceSettingsService } from '@gitroom/nestjs-libraries/custom/instance.settings.service';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { storageFullMessage } from '@gitroom/nestjs-libraries/custom/supported.links';

const GB = 1024 * 1024 * 1024;
const CLEANUP_EVERY_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class StorageQuotaService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(
    private _prisma: PrismaService,
    private _settings: InstanceSettingsService
  ) {}

  onModuleInit() {
    // the backend and the orchestrator both load this; a Redis lock makes
    // only one of them clean up per round
    this.timer = setInterval(() => {
      this.cleanupPublishedMedia().catch((err) =>
        console.log('Media cleanup failed:', err?.message)
      );
    }, CLEANUP_EVERY_MS);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  private isLocal() {
    return (process.env.STORAGE_PROVIDER || 'local') === 'local';
  }

  // Maps a stored public URL to the file on disk, inside the upload folder only
  private localPath(publicPath: string) {
    const dir = process.env.UPLOAD_DIRECTORY;
    if (!dir) {
      return null;
    }
    const prefix = (process.env.FRONTEND_URL || '') + '/uploads';
    const base = resolve(dir);
    const candidate = resolve(
      publicPath.startsWith(prefix)
        ? dir + publicPath.slice(prefix.length)
        : publicPath
    );
    return candidate.startsWith(base + sep) ? candidate : null;
  }

  async fileSize(publicPath: string) {
    const path = this.localPath(publicPath);
    if (!path) {
      return 0;
    }
    try {
      return (await stat(path)).size;
    } catch {
      return 0;
    }
  }

  quotaBytes() {
    return this._settings.getGeneral().storageQuotaGb * GB;
  }

  async usedBytes(orgId: string) {
    const sum = await this._prisma.media.aggregate({
      where: { organizationId: orgId, deletedAt: null },
      _sum: { fileSize: true },
    });
    return sum._sum.fileSize || 0;
  }

  async usage(orgId: string) {
    const used = await this.usedBytes(orgId);
    const quota = this.quotaBytes();
    return { usedBytes: used, quotaBytes: quota, freeBytes: Math.max(0, quota - used) };
  }

  // Called before a stored file is recorded. Returns its size, or removes the
  // file and refuses when the account would go over its quota
  async assertCanStore(orgId: string, publicPath: string) {
    if (!this.isLocal()) {
      return 0;
    }
    const size = await this.fileSize(publicPath);
    const used = await this.usedBytes(orgId);
    if (used + size > this.quotaBytes()) {
      await UploadFactory.createStorage()
        .removeFile(publicPath)
        .catch(() => {});
      throw new HttpException(
        storageFullMessage(this._settings.getGeneral().storageQuotaGb),
        413
      );
    }
    return size;
  }

  async recordSize(mediaId: string, size: number) {
    if (!size) {
      return;
    }
    // fileSize is an Int column, so very large files are capped at its maximum
    await this._prisma.media.update({
      where: { id: mediaId },
      data: { fileSize: Math.min(size, 2_147_483_647) },
    });
  }

  // Deletes media whose posts were all published more than `retentionDays`
  // ago. Media no post uses yet is kept, so drafts and the library stay intact
  async cleanupPublishedMedia() {
    if (!this.isLocal()) {
      return { removed: 0 };
    }
    const lock = await ioRedis.set(
      'social-scheduler:media-cleanup',
      '1',
      'EX',
      60 * 60,
      'NX'
    );
    if (!lock) {
      return { removed: 0 };
    }

    const { retentionDays } = this._settings.getGeneral();
    const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000);
    const storage = UploadFactory.createStorage();
    let removed = 0;
    let cursor: string | undefined;

    for (let round = 0; round < 50; round++) {
      const batch = await this._prisma.media.findMany({
        where: { deletedAt: null, createdAt: { lt: cutoff } },
        orderBy: { id: 'asc' },
        take: 200,
        ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
        select: {
          id: true,
          path: true,
          thumbnail: true,
          organizationId: true,
        },
      });
      if (!batch.length) {
        break;
      }
      cursor = batch[batch.length - 1].id;

      for (const media of batch) {
        const posts = await this._prisma.post.findMany({
          where: {
            organizationId: media.organizationId,
            deletedAt: null,
            image: { contains: media.path },
          },
          select: { state: true, publishDate: true },
        });
        if (!posts.length) {
          continue;
        }
        const allPublishedLongAgo = posts.every(
          (p) => p.state === 'PUBLISHED' && p.publishDate < cutoff
        );
        if (!allPublishedLongAgo) {
          continue;
        }

        await storage.removeFile(media.path).catch(() => {});
        if (media.thumbnail) {
          await storage.removeFile(media.thumbnail).catch(() => {});
        }
        await this._prisma.media.update({
          where: { id: media.id },
          data: { deletedAt: new Date() },
        });
        removed++;
      }
    }

    if (removed) {
      console.log(`Media cleanup removed ${removed} published files`);
    }
    return { removed };
  }
}
