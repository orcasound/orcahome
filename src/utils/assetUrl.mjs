// Build a URL from a base URL and a raw file path, as the data stores it
// (for example 'lk/0706011953-lk-j+plane+surface.mp3').
//
// Each path segment is encoded on its own, so characters such as "+", spaces
// and "#" reach the server as part of the file name, while the "/" between
// folders is kept. Without this, S3 reads a raw "+" as a space and returns 403.
//
// The base must end with "/" and the path must not start with one. Store raw
// file names in the data, never encoded ones, or they get encoded twice.
export function assetUrl(base, path) {
  return base + path.split('/').map(encodeURIComponent).join('/')
}
