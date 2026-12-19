'use client';

// social-scheduler customisation (see CUSTOMIZATIONS.md)
// Admin area: create and manage accounts, sign-up mode, storage and SMTP.
import React, { FC, useCallback, useEffect, useState } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useToaster } from '@gitroom/react/toaster/toaster';

const input =
  'w-full h-[40px] px-[12px] rounded-[8px] bg-newBgColor border border-newColColor text-[14px] outline-none';
const button =
  'h-[40px] px-[16px] rounded-[8px] bg-[#612BD3] text-white disabled:opacity-50 cursor-pointer';
const ghost =
  'h-[32px] px-[12px] rounded-[6px] border border-newColColor text-[13px] cursor-pointer';
const card =
  'border border-newTableBorder rounded-[8px] p-[16px] bg-newBgColorInner flex flex-col gap-[12px]';

const gb = (bytes: number) => (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';

const useJson = (path: string) => {
  const fetch = useFetch();
  return useSWR(path, async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error('Failed to load');
    }
    return res.json();
  });
};

const errorText = async (res: Response) => {
  const body = await res.json().catch(() => ({}));
  return body?.message || 'Something went wrong';
};

const CreateUser: FC<{ onCreated: () => void }> = ({ onCreated }) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [form, setForm] = useState({
    email: '',
    name: '',
    workspace: '',
    password: '',
    sendWelcome: true,
  });
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');

  const submit = useCallback(async () => {
    setBusy(true);
    setLink('');
    try {
      const res = await fetch('/instance-admin/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        toaster.show(await errorText(res), 'warning');
        return;
      }
      const body = await res.json();
      toaster.show(
        body.welcomeSent
          ? `Account created and a welcome email sent to ${body.email}`
          : `Account created for ${body.email}`,
        'success'
      );
      if (body.setPasswordLink) {
        setLink(body.setPasswordLink);
      }
      setForm({ email: '', name: '', workspace: '', password: '', sendWelcome: true });
      onCreated();
    } finally {
      setBusy(false);
    }
  }, [form, fetch, toaster, onCreated]);

  return (
    <div className={card}>
      <div className="text-[16px] font-[600]">Create an account</div>
      <div className="text-[13px] opacity-80">
        Each account gets its own private workspace. Leave the password empty to
        let them choose one from the welcome email.
      </div>
      <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[10px]">
        <input className={input} placeholder="Email" value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className={input} placeholder="Name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input className={input} placeholder="Workspace name (optional)" value={form.workspace}
          onChange={(e) => setForm({ ...form, workspace: e.target.value })} />
        <input className={input} type="password" placeholder="Password (optional, 8+ characters)"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </div>
      <label className="flex gap-[8px] items-center text-[13px]">
        <input type="checkbox" checked={form.sendWelcome}
          onChange={(e) => setForm({ ...form, sendWelcome: e.target.checked })} />
        Send a welcome email with a link to set the password
      </label>
      <div>
        <button className={button} disabled={busy || !form.email} onClick={submit}>
          {busy ? 'Creating...' : 'Create account'}
        </button>
      </div>
      {!!link && (
        <div className="text-[13px] break-all">
          No email could be sent. Give them this one-time link to set a password
          (valid for 7 days): <span className="font-[600]">{link}</span>
        </div>
      )}
    </div>
  );
};

const Users: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, mutate } = useJson('/instance-admin/users');
  const [linkFor, setLinkFor] = useState<Record<string, string>>({});

  const act = useCallback(
    async (id: string, action: 'disable' | 'enable' | 'set-password-link') => {
      const res = await fetch(`/instance-admin/users/${id}/${action}`, {
        method: 'POST',
      });
      if (!res.ok) {
        toaster.show(await errorText(res), 'warning');
        return;
      }
      const body = await res.json();
      if (action === 'set-password-link') {
        if (body.sent) {
          toaster.show('Set-password email sent', 'success');
        } else if (body.setPasswordLink) {
          setLinkFor({ ...linkFor, [id]: body.setPasswordLink });
        }
      }
      mutate();
    },
    [fetch, toaster, mutate, linkFor]
  );

  return (
    <>
      <CreateUser onCreated={() => mutate()} />
      <div className={card}>
        <div className="text-[16px] font-[600]">Accounts</div>
        {!data ? (
          <div className="text-[13px] opacity-70">Loading...</div>
        ) : (
          data.users.map((u: any) => (
            <div key={u.id} className="border-t border-newTableBorder pt-[10px] flex flex-col gap-[6px]">
              <div className="flex flex-wrap gap-[8px] items-center">
                <div className="font-[600]">{u.name || u.email}</div>
                <div className="text-[13px] opacity-70">{u.email}</div>
                {u.isSuperAdmin && <div className="text-[12px] px-[6px] rounded bg-[#612BD3] text-white">admin</div>}
                {!u.activated && <div className="text-[12px] px-[6px] rounded bg-[#FF3F3F] text-white">disabled</div>}
              </div>
              <div className="text-[13px] opacity-80">
                {u.organizations.map((o: any) => (
                  <div key={o.id}>
                    {o.name} ({o.role.toLowerCase()}): {gb(o.usedBytes)} of {gb(data.quotaBytes)}
                  </div>
                ))}
              </div>
              <div className="flex gap-[8px] flex-wrap">
                {u.activated ? (
                  <button className={ghost} onClick={() => act(u.id, 'disable')}>Disable</button>
                ) : (
                  <button className={ghost} onClick={() => act(u.id, 'enable')}>Enable</button>
                )}
                {u.providerName === 'LOCAL' && (
                  <button className={ghost} onClick={() => act(u.id, 'set-password-link')}>
                    Send set-password link
                  </button>
                )}
              </div>
              {!!linkFor[u.id] && (
                <div className="text-[12px] break-all">One-time link (7 days): {linkFor[u.id]}</div>
              )}
            </div>
          ))
        )}
      </div>
    </>
  );
};

const GeneralSettingsCard: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, mutate } = useJson('/instance-admin/settings');
  const [form, setForm] = useState<any>(null);

  useEffect(() => {
    if (data && !form) {
      setForm({ ...data, allowlistText: (data.allowlist || []).join('\n') });
    }
  }, [data, form]);

  const save = useCallback(async () => {
    const res = await fetch('/instance-admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        signupMode: form.signupMode,
        allowlist: String(form.allowlistText || '')
          .split(/[\s,]+/)
          .filter(Boolean),
        storageQuotaGb: Number(form.storageQuotaGb),
        retentionDays: Number(form.retentionDays),
      }),
    });
    if (!res.ok) {
      toaster.show(await errorText(res), 'warning');
      return;
    }
    toaster.show('Settings saved', 'success');
    mutate();
  }, [form, fetch, toaster, mutate]);

  if (!form) {
    return <div className={card}>Loading...</div>;
  }

  return (
    <div className={card}>
      <div className="text-[16px] font-[600]">Sign-up and storage</div>
      <label className="flex flex-col gap-[4px] text-[13px]">
        Who can create an account
        <select className={input} value={form.signupMode}
          onChange={(e) => setForm({ ...form, signupMode: e.target.value })}>
          <option value="closed">Only me, from this admin area</option>
          <option value="allowlist">People on the email list below</option>
          <option value="open">Anyone can sign up (public)</option>
        </select>
      </label>
      {form.signupMode === 'allowlist' && (
        <label className="flex flex-col gap-[4px] text-[13px]">
          Emails allowed to sign up, one per line
          <textarea className={input + ' h-[100px] py-[8px]'} value={form.allowlistText}
            onChange={(e) => setForm({ ...form, allowlistText: e.target.value })} />
        </label>
      )}
      <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[10px]">
        <label className="flex flex-col gap-[4px] text-[13px]">
          Storage per account (GB)
          <input className={input} type="number" min={1} value={form.storageQuotaGb}
            onChange={(e) => setForm({ ...form, storageQuotaGb: e.target.value })} />
        </label>
        <label className="flex flex-col gap-[4px] text-[13px]">
          Delete files this many days after their posts are published
          <input className={input} type="number" min={1} value={form.retentionDays}
            onChange={(e) => setForm({ ...form, retentionDays: e.target.value })} />
        </label>
      </div>
      <div className="text-[12px] opacity-70">
        When an account is full, people are asked to upload to one of these and
        use Import from link: {(data.supportedLinkSources || []).join('; ')}.
      </div>
      <div>
        <button className={button} onClick={save}>Save</button>
      </div>
    </div>
  );
};

const SmtpCard: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const { data, mutate } = useJson('/instance-admin/smtp');
  const [form, setForm] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data && !form) {
      setForm({ ...data, password: '' });
    }
  }, [data, form]);

  const save = useCallback(async () => {
    const res = await fetch('/instance-admin/smtp', {
      method: 'PUT',
      body: JSON.stringify({ ...form, port: Number(form.port) }),
    });
    if (!res.ok) {
      toaster.show(await errorText(res), 'warning');
      return;
    }
    toaster.show('SMTP settings saved', 'success');
    setForm(null);
    mutate();
  }, [form, fetch, toaster, mutate]);

  const test = useCallback(async () => {
    setBusy(true);
    try {
      const res = await fetch('/instance-admin/smtp/test', { method: 'POST' });
      if (!res.ok) {
        toaster.show(await errorText(res), 'warning');
        return;
      }
      const body = await res.json();
      toaster.show(`Test email sent to ${body.sentTo}`, 'success');
    } finally {
      setBusy(false);
    }
  }, [fetch, toaster]);

  if (!form) {
    return <div className={card}>Loading...</div>;
  }

  return (
    <div className={card}>
      <div className="text-[16px] font-[600]">Email (SMTP)</div>
      <div className="text-[13px] opacity-80">
        Used for welcome emails, password resets and post notifications. These
        settings replace the EMAIL_* environment variables while turned on.
      </div>
      <label className="flex gap-[8px] items-center text-[13px]">
        <input type="checkbox" checked={!!form.enabled}
          onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
        Send email through this SMTP server
      </label>
      <div className="grid grid-cols-2 mobile:grid-cols-1 gap-[10px]">
        <input className={input} placeholder="Host, for example smtp.example.com" value={form.host}
          onChange={(e) => setForm({ ...form, host: e.target.value })} />
        <input className={input} type="number" placeholder="Port" value={form.port}
          onChange={(e) => setForm({ ...form, port: e.target.value })} />
        <input className={input} placeholder="Username" value={form.user}
          onChange={(e) => setForm({ ...form, user: e.target.value })} />
        <input className={input} type="password"
          placeholder={form.hasPassword ? 'Password (saved, leave empty to keep)' : 'Password'}
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <input className={input} placeholder="From name" value={form.fromName}
          onChange={(e) => setForm({ ...form, fromName: e.target.value })} />
        <input className={input} placeholder="From address" value={form.fromAddress}
          onChange={(e) => setForm({ ...form, fromAddress: e.target.value })} />
      </div>
      <label className="flex gap-[8px] items-center text-[13px]">
        <input type="checkbox" checked={!!form.secure}
          onChange={(e) => setForm({ ...form, secure: e.target.checked })} />
        Use SSL/TLS from the start (usually port 465; leave off for 587)
      </label>
      <div className="flex gap-[8px]">
        <button className={button} onClick={save}>Save</button>
        <button className={ghost + ' h-[40px]'} disabled={busy} onClick={test}>
          {busy ? 'Sending...' : 'Send me a test email'}
        </button>
      </div>
    </div>
  );
};

export const InstanceAdminComponent: FC = () => {
  const user = useUser();
  const [tab, setTab] = useState<'users' | 'settings' | 'smtp'>('users');

  if (!user?.isSuperAdmin) {
    return <div className="p-[20px]">Only the instance admin can open this page.</div>;
  }

  return (
    <div className="flex flex-col gap-[16px] max-w-[900px] w-full">
      <div className="text-[24px] font-[600]">Admin</div>
      <div className="flex gap-[8px]">
        {(
          [
            ['users', 'Accounts'],
            ['settings', 'Sign-up and storage'],
            ['smtp', 'Email (SMTP)'],
          ] as const
        ).map(([key, label]) => (
          <button key={key}
            className={tab === key ? button + ' h-[36px]' : ghost + ' h-[36px]'}
            onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'users' && <Users />}
      {tab === 'settings' && <GeneralSettingsCard />}
      {tab === 'smtp' && <SmtpCard />}
    </div>
  );
};
