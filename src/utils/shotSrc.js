// Screenshot source resolution (v42 — Supabase-ready): entries can be bare
// repo filenames ("eshop-home.webp" → /screenshots/…), repo paths
// ("/screenshots/…" or "/uploads/…"), or ABSOLUTE URLs (Supabase Storage CDN,
// external hosts) — only bare names get the /screenshots/ prefix.
export const shotSrc = (shot) =>
  /^(https?:)?\/\//i.test(shot || "") || /^(data|blob):/i.test(shot || "") || (shot || "").startsWith("/")
    ? shot
    : `/screenshots/${shot}`;
