// social-scheduler customisation (see CUSTOMIZATIONS.md)
// Turns share links from common storage services into direct download links,
// so "Import from link" can fetch the file itself instead of a web page.

export const SUPPORTED_LINK_SOURCES = [
  'Cloudinary (the file link, res.cloudinary.com/...)',
  'Google Drive (share as "Anyone with the link")',
  'Dropbox (any shared link)',
  'OneDrive or SharePoint (share as "Anyone with the link")',
  'Any direct https link to an .mp4, .mov, .jpg or .png file (S3, R2, Bunny, your own site)',
];

export const storageFullMessage = (quotaGb: number) =>
  `This account has used its ${quotaGb} GB of storage. Upload the file to one of these and paste the link with "Import from link" instead: ${SUPPORTED_LINK_SOURCES.join(
    '; '
  )}. Files are removed automatically a few days after their posts are published, which frees space.`;

export function toDirectDownloadUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error('That is not a valid link.');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Only https links can be imported.');
  }

  const host = url.hostname.toLowerCase();

  // Google Drive: /file/d/<id>/view, /open?id=<id>, /uc?id=<id>
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const fromPath = url.pathname.match(/\/file\/d\/([^/]+)/);
    const id = fromPath?.[1] || url.searchParams.get('id');
    if (!id || !/^[A-Za-z0-9_-]+$/.test(id)) {
      throw new Error(
        'This Google Drive link has no file id. Use the "Copy link" of a single file.'
      );
    }
    return `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  }

  // Dropbox: force a direct download
  if (host === 'www.dropbox.com' || host === 'dropbox.com') {
    url.searchParams.delete('dl');
    url.searchParams.set('raw', '1');
    return url.toString();
  }

  // OneDrive / SharePoint share links accept download=1
  if (
    host === '1drv.ms' ||
    host.endsWith('.sharepoint.com') ||
    host === 'onedrive.live.com'
  ) {
    url.searchParams.set('download', '1');
    return url.toString();
  }

  // Cloudinary and any other direct link are fetched as they are
  return url.toString();
}
