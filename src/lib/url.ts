// Prefixes internal links with the site's base path, so the preview works at
// username.github.io/repo/ before the custom domain is connected.
export const u = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
