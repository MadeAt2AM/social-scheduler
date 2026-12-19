// social-scheduler customisation (see CUSTOMIZATIONS.md)
// Instance-wide settings kept in the database so the instance admin can change
// them from the admin area without a redeploy. Every process (backend and
// orchestrator) keeps an in-memory copy that refreshes every minute.
import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { AuthService } from '@gitroom/helpers/auth/auth.service';

export type SignupMode = 'closed' | 'allowlist' | 'open';

export interface SmtpSettings {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromName: string;
  fromAddress: string;
}

export interface PublicSmtpSettings extends Omit<SmtpSettings, 'password'> {
  hasPassword: boolean;
}

export interface GeneralSettings {
  signupMode: SignupMode;
  allowlist: string[];
  storageQuotaGb: number;
  retentionDays: number;
}

const KEYS = {
  smtp: 'smtp',
  general: 'general',
};

const envList = (value?: string) =>
  (value || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

@Injectable()
export class InstanceSettingsService implements OnModuleInit, OnModuleDestroy {
  // EmailService reads this without dependency injection so that upstream
  // constructors stay unchanged
  static current: InstanceSettingsService | null = null;

  private cache = new Map<string, string>();
  private timer?: NodeJS.Timeout;

  constructor(private _prisma: PrismaService) {
    InstanceSettingsService.current = this;
  }

  async onModuleInit() {
    await this.refresh().catch((err) =>
      console.log('Instance settings not loaded yet:', err?.message)
    );
    this.timer = setInterval(() => {
      this.refresh().catch(() => {});
    }, 60_000);
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  async refresh() {
    const rows = await this._prisma.instanceSetting.findMany();
    this.cache = new Map(rows.map((r) => [r.key, r.value]));
    await this.promoteInstanceAdmins();
  }

  // Emails in INSTANCE_ADMIN_EMAILS are instance admins. With none set, the
  // first account ever created is the admin, so a fresh install always has one
  private async promoteInstanceAdmins() {
    const emails = envList(process.env.INSTANCE_ADMIN_EMAILS);
    if (emails.length) {
      await this._prisma.user.updateMany({
        where: {
          email: { in: emails, mode: 'insensitive' },
          isSuperAdmin: false,
          deletedAt: null,
        },
        data: { isSuperAdmin: true },
      });
      return;
    }

    const anyAdmin = await this._prisma.user.findFirst({
      where: { isSuperAdmin: true, deletedAt: null },
      select: { id: true },
    });
    if (anyAdmin) {
      return;
    }
    const first = await this._prisma.user.findFirst({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    if (first) {
      await this._prisma.user.update({
        where: { id: first.id },
        data: { isSuperAdmin: true },
      });
    }
  }

  private readJson<T>(key: string): T | null {
    const raw = this.cache.get(key);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  private async writeJson(key: string, value: unknown) {
    const raw = JSON.stringify(value);
    await this._prisma.instanceSetting.upsert({
      where: { key },
      create: { key, value: raw },
      update: { value: raw },
    });
    this.cache.set(key, raw);
  }

  // ---- general settings -------------------------------------------------

  getGeneral(): GeneralSettings {
    const stored = this.readJson<Partial<GeneralSettings>>(KEYS.general) || {};
    const envMode = (process.env.SIGNUP_MODE || 'closed') as SignupMode;
    return {
      signupMode: (['closed', 'allowlist', 'open'] as SignupMode[]).includes(
        stored.signupMode as SignupMode
      )
        ? (stored.signupMode as SignupMode)
        : envMode,
      allowlist: Array.from(
        new Set([
          ...envList(process.env.SIGNUP_ALLOWLIST),
          ...(stored.allowlist || []).map((e) => e.trim().toLowerCase()),
        ])
      ).filter(Boolean),
      storageQuotaGb:
        Number(stored.storageQuotaGb) ||
        Number(process.env.STORAGE_QUOTA_GB) ||
        10,
      retentionDays:
        Number(stored.retentionDays) ||
        Number(process.env.MEDIA_RETENTION_DAYS) ||
        7,
    };
  }

  async setGeneral(input: Partial<GeneralSettings>) {
    const current = this.getGeneral();
    const next: GeneralSettings = {
      signupMode: (['closed', 'allowlist', 'open'] as SignupMode[]).includes(
        input.signupMode as SignupMode
      )
        ? (input.signupMode as SignupMode)
        : current.signupMode,
      allowlist: Array.isArray(input.allowlist)
        ? input.allowlist
            .map((e) => String(e).trim().toLowerCase())
            .filter((e) => e.includes('@'))
        : current.allowlist,
      storageQuotaGb:
        input.storageQuotaGb !== undefined &&
        Number(input.storageQuotaGb) > 0
          ? Number(input.storageQuotaGb)
          : current.storageQuotaGb,
      retentionDays:
        input.retentionDays !== undefined && Number(input.retentionDays) > 0
          ? Math.round(Number(input.retentionDays))
          : current.retentionDays,
    };
    await this.writeJson(KEYS.general, next);
    return next;
  }

  // ---- SMTP ---------------------------------------------------------------

  getSmtp(): SmtpSettings | null {
    const stored = this.readJson<SmtpSettings>(KEYS.smtp);
    if (!stored || !stored.host) {
      return null;
    }
    let password = '';
    try {
      password = stored.password
        ? AuthService.fixedDecryption(stored.password)
        : '';
    } catch {
      password = '';
    }
    return { ...stored, password };
  }

  getPublicSmtp(): PublicSmtpSettings | null {
    const smtp = this.getSmtp();
    if (!smtp) {
      return null;
    }
    const { password, ...rest } = smtp;
    return { ...rest, hasPassword: !!password };
  }

  // An empty password keeps the one already stored
  async setSmtp(input: Partial<SmtpSettings>) {
    const current = this.getSmtp();
    const password =
      input.password && input.password.length
        ? input.password
        : current?.password || '';
    const next: SmtpSettings = {
      enabled: !!input.enabled,
      host: String(input.host || '').trim(),
      port: Number(input.port) || 587,
      secure: !!input.secure,
      user: String(input.user || '').trim(),
      password: password ? AuthService.fixedEncryption(password) : '',
      fromName: String(input.fromName || '').trim(),
      fromAddress: String(input.fromAddress || '').trim(),
    };
    await this.writeJson(KEYS.smtp, next);
    return this.getPublicSmtp();
  }

  isSmtpActive() {
    const smtp = this.getSmtp();
    return !!(smtp?.enabled && smtp.host && smtp.fromAddress);
  }
}
