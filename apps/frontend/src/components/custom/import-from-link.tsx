'use client';

// social-scheduler customisation (see CUSTOMIZATIONS.md)
// "Import from link" button for the media library: pastes a Cloudinary,
// Google Drive, Dropbox, OneDrive or direct https link and imports the file.
import React, { FC, useCallback, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';

const SOURCES = [
  'Cloudinary file links',
  'Google Drive (shared as "Anyone with the link")',
  'Dropbox shared links',
  'OneDrive or SharePoint (shared as "Anyone with the link")',
  'Any direct https link to a video or image file',
];

export const ImportFromLink: FC<{ onImported: () => void }> = ({
  onImported,
}) => {
  const fetch = useFetch();
  const toaster = useToaster();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = useCallback(async () => {
    if (!url.trim()) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/media-links/import', {
        method: 'POST',
        body: JSON.stringify({ url: url.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body?.message || 'The import failed.');
        return;
      }
      toaster.show('Imported into your media library', 'success');
      setUrl('');
      setOpen(false);
      onImported();
    } finally {
      setBusy(false);
    }
  }, [url, fetch, toaster, onImported]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="cursor-pointer bg-btnSimple flex gap-[8px] h-[44px] px-[18px] justify-center items-center rounded-[8px] whitespace-nowrap"
      >
        Import from link
      </button>
      {open && (
        <div className="absolute end-0 top-[50px] z-[100] w-[380px] max-w-[90vw] bg-newBgColorInner border border-newColColor rounded-[8px] p-[16px] flex flex-col gap-[10px] shadow-lg">
          <input
            autoFocus
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="https://..."
            className="w-full h-[40px] px-[12px] rounded-[8px] bg-newBgColor border border-newColColor text-[14px] outline-none"
          />
          <div className="text-[12px] opacity-80">
            Works with:
            <ul className="list-disc ps-[18px]">
              {SOURCES.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          {!!error && (
            <div className="text-[12px] text-[#FF3F3F] whitespace-pre-wrap">
              {error}
            </div>
          )}
          <button
            type="button"
            disabled={busy || !url.trim()}
            onClick={submit}
            className="h-[40px] rounded-[8px] bg-[#612BD3] text-white disabled:opacity-50"
          >
            {busy ? 'Importing...' : 'Import'}
          </button>
        </div>
      )}
    </div>
  );
};
