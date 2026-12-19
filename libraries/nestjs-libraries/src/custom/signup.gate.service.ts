// social-scheduler customisation (see CUSTOMIZATIONS.md)
// Decides who may create an account. Modes, set by the instance admin:
// - closed: only the instance admin creates accounts (from the admin area)
// - allowlist: only the listed emails may sign up
// - open: anyone may sign up (upstream behaviour)
// The very first account can always be created, so a new install has an owner.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { InstanceSettingsService } from '@gitroom/nestjs-libraries/custom/instance.settings.service';

@Injectable()
export class SignupGateService {
  constructor(
    private _prisma: PrismaService,
    private _settings: InstanceSettingsService
  ) {}

  // Without an email this answers whether the sign-up form should show at all
  async canRegister(email?: string | null) {
    const users = await this._prisma.user.count({
      where: { deletedAt: null },
    });
    if (users === 0) {
      return true;
    }

    const { signupMode, allowlist } = this._settings.getGeneral();
    if (signupMode === 'open') {
      return true;
    }
    if (signupMode === 'allowlist') {
      if (email === undefined) {
        return true;
      }
      return !!email && allowlist.includes(email.trim().toLowerCase());
    }
    return false;
  }

  // Run right after an account is created, so the first account (or one in
  // INSTANCE_ADMIN_EMAILS) is the admin straight away, not a minute later
  async afterRegister() {
    await this._settings.promoteInstanceAdmins().catch(() => {});
  }
}
