// social-scheduler customisation (see CUSTOMIZATIONS.md)
// Public, no sign-in: tells the home page whether anyone can sign up, so the
// page always matches the admin's "Who can create an account" setting.
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InstanceSettingsService } from '@gitroom/nestjs-libraries/custom/instance.settings.service';

@ApiTags('Public')
@Controller('/signup-status')
export class SignupStatusController {
  constructor(private _settings: InstanceSettingsService) {}

  @Get('/')
  status() {
    return { open: this._settings.getGeneral().signupMode === 'open' };
  }
}
