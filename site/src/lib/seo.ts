// Public web address of the site. When your own domain works, set NEXT_PUBLIC_SITE_URL in Vercel.
export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL ?? "https://heritage-atlas-aadesh-pandey.vercel.app").replace(/\/$/, "");

export function trim(text: string, max = 155) {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}
