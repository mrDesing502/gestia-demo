/** Slug válido para la base (a-z, 0-9 y guiones) con un máximo de caracteres. */
export function slugify(text: string, max = 80): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '')
}

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** Convierte enlaces de "compartir" de Google Drive en un enlace de imagen directo. */
export function normalizeImageUrl(raw: string): string {
  const url = raw.trim()
  const match = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(url) ?? /^https:\/\/drive\.google\.com\/open\?id=([\w-]+)/.exec(url)
  return match ? `https://drive.google.com/uc?export=view&id=${match[1]}` : url
}
