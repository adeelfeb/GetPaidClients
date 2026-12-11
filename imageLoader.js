/**
 * Custom image loader: avoid Next.js on-the-fly sharp encoding on small droplets.
 * Remote Unsplash URLs are resized by Unsplash CDN; local assets are served as-is.
 */
export default function imageLoader({ src, width, quality }) {
  if (!src) return src

  if (src.startsWith('http://') || src.startsWith('https://')) {
    try {
      const url = new URL(src)
      if (url.hostname === 'images.unsplash.com') {
        url.searchParams.set('auto', 'format')
        url.searchParams.set('fit', 'crop')
        url.searchParams.set('w', String(width || 1200))
        url.searchParams.set('q', String(quality || 75))
        return url.toString()
      }
      return src
    } catch {
      return src
    }
  }

  return src
}
