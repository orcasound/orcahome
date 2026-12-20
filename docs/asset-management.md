# Asset management

Rules for adding audio, images and other files, so every link keeps working.

## Where files live

- **S3** (`orcahome` bucket, `content/audio/`): large legacy audio, such as the
  old hydrophone archives (`/lk`, `/nb`) and the Seattle Aquarium kiosk.
- **Sanity**: anything editors upload or change, such as blog and Learn media.
- **`public/`**: the site's own static images and icons.

## Naming new files

Use lowercase letters, numbers and hyphens only, for example `s08-i-ii.png`
or `j-pod-2024-06-15.mp3`. No spaces, `+`, `#`, `%`, parentheses or accented
letters. S3 file names are case-sensitive, and macOS is not, so a wrong letter
case can work locally and break on the live site.

Existing files keep their names; the URL helper below handles them.

## Building URLs

- Store the raw file path in the data (`lk/j+plane.mp3`), exactly as the file
  is named on the server. Never store an already-encoded name (`j%2Bplane`),
  or it gets encoded twice.
- Build URLs to S3 files with `assetUrl(base, path)` from
  `src/utils/assetUrl.mjs`, never by joining strings. It encodes each path
  segment and keeps the `/` between folders. Without it, S3 reads a raw `+` as
  a space and returns 403 (see #512).
- URLs that Sanity gives you are already complete: use them as they are.
