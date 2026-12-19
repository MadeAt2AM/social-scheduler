// social-scheduler customisation (see CUSTOMIZATIONS.md)
// Admin area for the instance owner: accounts, sign-up mode, SMTP and storage.
// Every route requires the signed-in user to be an instance admin
// (User.isSuperAdmin, set from INSTANCE_ADMIN_EMAILS or the first account).
import {
  Body,
  Controller,
  Get,
  HttpException,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { User } from '@prisma/client';
import { randomBytes } from 'crypto';
import dayjs from 'dayjs';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { OrganizationService } from '@gitroom/nestjs-libraries/database/prisma/organizations/organization.service';
import { EmailService } from '@gitroom/nestjs-libraries/services/email.service';
import { AuthService as AuthChecker } from '@gitroom/helpers/auth/auth.service';
import {
  GeneralSettings,
  InstanceSettingsService,
  SmtpSettings,
} from '@gitroom/nestjs-libraries/custom/instance.settings.service';
import { StorageQuotaService } from '@gitroom/nestjs-libraries/custom/storage.quota.service';
import { DbSmtpProvider } from '@gitroom/nestjs-libraries/custom/db.smtp.provider';
import { SUPPORTED_LINK_SOURCES } from '@gitroom/nestjs-libraries/custom/supported.links';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@ApiTags('Instance admin')
@Controller('/instance-admin')
export class InstanceAdminController {
  constructor(
    private _prisma: PrismaService,
    private _organizationService: OrganizationService,
    private _emailService: EmailService,
    private _settings: InstanceSettingsService,
    private _storage: StorageQuotaService
  ) {}

  private assertAdmin(user: User) {
    if (!user?.isSuperAdmin) {
      throw new HttpException('Only the instance admin can do this', 403);
    }
  }

  // A one-time "set your password" link, valid for 7 days. It uses the same
  // token type as the password reset, so the upstream reset page handles it
  private setPasswordLink(userId: string) {
    const token = AuthChecker.signJWT(
      {
        id: userId,
        type: 'forgot',
        expires: dayjs().add(7, 'days').format('YYYY-MM-DD HH:mm:ss'),
      },
      { expiresIn: '7d' }
    );
    return `${process.env.FRONTEND_URL}/auth/forgot/${token}`;
  }

  private async sendWelcome(user: { id: string; email: string; name?: string | null }) {
    if (!this._emailService.hasProvider()) {
      return false;
    }
    const link = this.setPasswordLink(user.id);
    await this._emailService.sendEmailSync(
      user.email,
      'Your scheduler account is ready',
      `Hi${user.name ? ' ' + user.name : ''},<br /><br />An account has been created for you at ${process.env.FRONTEND_URL}.<br />Click <a href="${link}">here</a> to choose your password. The link works for 7 days.<br /><br />Your workspace is private: only people you invite can see your channels and posts.`
    );
    return true;
  }

  // ---- accounts -----------------------------------------------------------

  @Get('/users')
  async listUsers(@GetUserFromRequest() user: User) {
    this.assertAdmin(user);
    const users = await this._prisma.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        email: true,
        name: true,
        activated: true,
        isSuperAdmin: true,
        providerName: true,
        createdAt: true,
        lastOnline: true,
        organizations: {
          where: { disabled: false },
          select: {
            role: true,
            organization: { select: { id: true, name: true } },
          },
        },
      },
    });

    const orgIds = Array.from(
      new Set(users.flatMap((u) => u.organizations.map((o) => o.organization.id)))
    );
    const usage: Record<string, number> = {};
    for (const id of orgIds) {
      usage[id] = await this._storage.usedBytes(id);
    }

    return {
      quotaBytes: this._storage.quotaBytes(),
      users: users.map((u) => ({
        ...u,
        organizations: u.organizations.map((o) => ({
          id: o.organization.id,
          name: o.organization.name,
          role: o.role,
          usedBytes: usage[o.organization.id] || 0,
        })),
      })),
    };
  }

  @Post('/users')
  async createUser(
    @GetUserFromRequest() user: User,
    @Req() req: Request,
    @Body()
    body: {
      email: string;
      name?: string;
      workspace?: string;
      password?: string;
      sendWelcome?: boolean;
    }
  ) {
    this.assertAdmin(user);
    const email = String(body?.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      throw new HttpException('Enter a valid email address', 400);
    }
    const exists = await this._prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        deletedAt: null,
      },
      select: { id: true },
    });
    if (exists) {
      throw new HttpException('An account with this email already exists', 400);
    }
    if (body.password && body.password.length < 8) {
      throw new HttpException('The password needs at least 8 characters', 400);
    }

    const name = String(body.name || '').trim();
    const workspace =
      String(body.workspace || '').trim() ||
      (name ? `${name}'s workspace` : email.split('@')[0]);

    // Each account gets its own organisation, so nobody sees anyone
    // else's channels or posts
    const created = await this._organizationService.createOrgAndUser(
      {
        company: workspace.slice(0, 128),
        email,
        password: body.password || randomBytes(24).toString('base64url'),
        provider: 'LOCAL',
        datafast_visitor_id: '',
      } as any,
      req.ip || '',
      'instance-admin'
    );
    const newUser = created.users[0].user;
    await this._prisma.user.update({
      where: { id: newUser.id },
      data: { activated: true, ...(name ? { name } : {}) },
    });

    const welcomeSent =
      body.sendWelcome === false
        ? false
        : await this.sendWelcome({ id: newUser.id, email, name });

    return {
      id: newUser.id,
      email,
      workspace,
      welcomeSent,
      // shown once in the admin area when no email could be sent
      setPasswordLink: welcomeSent ? undefined : this.setPasswordLink(newUser.id),
    };
  }

  @Post('/users/:id/disable')
  async disableUser(@GetUserFromRequest() user: User, @Param('id') id: string) {
    this.assertAdmin(user);
    if (id === user.id) {
      throw new HttpException('You cannot disable your own account', 400);
    }
    await this._prisma.user.update({
      where: { id },
      data: { activated: false, sessionsValidAfter: new Date() },
    });
    return { ok: true };
  }

  @Post('/users/:id/enable')
  async enableUser(@GetUserFromRequest() user: User, @Param('id') id: string) {
    this.assertAdmin(user);
    await this._prisma.user.update({
      where: { id },
      data: { activated: true },
    });
    return { ok: true };
  }

  @Post('/users/:id/set-password-link')
  async passwordLink(@GetUserFromRequest() user: User, @Param('id') id: string) {
    this.assertAdmin(user);
    const target = await this._prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, providerName: true },
    });
    if (!target) {
      throw new HttpException('Account not found', 404);
    }
    if (target.providerName !== 'LOCAL') {
      throw new HttpException(
        'This account signs in with ' + target.providerName + ', not a password',
        400
      );
    }
    const sent = await this.sendWelcome(target);
    return {
      sent,
      setPasswordLink: sent ? undefined : this.setPasswordLink(target.id),
    };
  }

  // ---- general settings -----------------------------------------------------

  @Get('/settings')
  getSettings(@GetUserFromRequest() user: User) {
    this.assertAdmin(user);
    return {
      ...this._settings.getGeneral(),
      supportedLinkSources: SUPPORTED_LINK_SOURCES,
    };
  }

  @Put('/settings')
  setSettings(
    @GetUserFromRequest() user: User,
    @Body() body: Partial<GeneralSettings>
  ) {
    this.assertAdmin(user);
    return this._settings.setGeneral(body || {});
  }

  @Post('/storage/cleanup')
  runCleanup(@GetUserFromRequest() user: User) {
    this.assertAdmin(user);
    return this._storage.cleanupPublishedMedia();
  }

  // ---- SMTP -----------------------------------------------------------------

  @Get('/smtp')
  getSmtp(@GetUserFromRequest() user: User) {
    this.assertAdmin(user);
    return (
      this._settings.getPublicSmtp() || {
        enabled: false,
        host: '',
        port: 587,
        secure: false,
        user: '',
        fromName: '',
        fromAddress: '',
        hasPassword: false,
      }
    );
  }

  @Put('/smtp')
  setSmtp(@GetUserFromRequest() user: User, @Body() body: Partial<SmtpSettings>) {
    this.assertAdmin(user);
    if (body?.enabled && (!body.host || !body.fromAddress)) {
      throw new HttpException('Host and from address are needed to turn SMTP on', 400);
    }
    if (body?.fromAddress && !EMAIL_RE.test(body.fromAddress)) {
      throw new HttpException('The from address is not a valid email', 400);
    }
    return this._settings.setSmtp(body || {});
  }

  // Checks the connection, then sends a test message to the admin
  @Post('/smtp/test')
  async testSmtp(@GetUserFromRequest() user: User) {
    this.assertAdmin(user);
    const smtp = this._settings.getSmtp();
    if (!smtp?.host) {
      throw new HttpException('Save the SMTP settings first', 400);
    }
    const provider = new DbSmtpProvider(smtp);
    try {
      await provider.verify();
      await provider.sendEmail(
        user.email,
        'SMTP test from your scheduler',
        'If you can read this, the SMTP settings work.',
        smtp.fromName || smtp.fromAddress,
        smtp.fromAddress
      );
      return { ok: true, sentTo: user.email };
    } catch (err: any) {
      throw new HttpException(
        'SMTP test failed: ' + (err?.message || 'unknown error'),
        400
      );
    }
  }
}
