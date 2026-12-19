export const dynamic = 'force-dynamic';
// social-scheduler customisation (see CUSTOMIZATIONS.md)
import { InstanceAdminComponent } from '@gitroom/frontend/components/custom/instance-admin.component';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Admin',
  description: '',
};

export default async function Page() {
  return (
    <div className="bg-newBgColorInner flex-1 min-w-0 flex-col flex p-[20px] gap-[12px] overflow-auto">
      <InstanceAdminComponent />
    </div>
  );
}
