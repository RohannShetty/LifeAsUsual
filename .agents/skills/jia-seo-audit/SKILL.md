---
name: jia-seo-audit
description: Use when changing SEO metadata, canonicals, robots directives, sitemaps, structured data, or mirror hosts.
---

# SEO audit and search metadata

Use this skill for canonical URLs, robots directives, sitemaps, JSON-LD, and mirror protection.

## Canonical URLs

- Use one absolute canonical URL for each page.
- Build each canonical URL from the configured origin and the base-prefixed path.
- Do not copy the request host into a canonical URL.
- Keep `og:url` equal to the canonical URL.
- Set `trailingSlash: 'always'` in `astro.config.mjs`.
- Keep the `vercel.json` routes in step with the trailing slash setting.

## BASE subpath safety

- Read the base path from `import.meta.env.BASE_URL` or `BASE`.
- Prefix internal links, assets, and sitemap URLs with the base path.
- Do not hard-code `/LifeAsUsual/` in page components.
- Test a build with `BASE=/LifeAsUsual/` and a build with `BASE=/`.
- Make sure that each canonical URL contains the base path one time only.

## 404 and utility pages

- Create `src/pages/404.astro` with recovery links to Home, Chapters, Guides, and Explore.
- Add `<meta name="robots" content="noindex, follow">` to `404.astro`.
- Add `<meta name="robots" content="noindex, follow">` to `/offline/`.
- Exclude `404.html` and `/offline/` from the sitemap.
- Do not add a canonical URL to a `noindex` page.

## Mirror hosts

- Set `PUBLIC_IS_MIRROR=true` on a mirror host.
- Set `PUBLIC_CANONICAL_ORIGIN=https://rohannshetty.github.io/LifeAsUsual/` on the Vercel mirror.
- Send `X-Robots-Tag: noindex, nofollow` from the mirror host.
- Add `<meta name="robots" content="noindex, nofollow">` on a mirror host.
- Point mirror canonicals and `og:url` to the GitHub Pages primary URL.
- Do not index a mirror host as duplicate content.

## JSON-LD limits

- Emit `WebSite` JSON-LD on the home page only.
- Emit `BreadcrumbList` and `Article` or `TechArticle` JSON-LD on chapters, guides, and help pages.
- Include only facts that the page and the data files supply.
- Do not invent authors, dates, ratings, reviews, or organization details.
- Escape `<` in serialized JSON-LD as `\u003c`.
- Test the JSON-LD with `tests/seo-metadata.test.mjs`.

## hreflang honesty

- Emit `hreflang` links only for locales that exist and pass the locale checks.
- Use `hi-IN` and `mr-IN` only after each locale has complete content.
- Do not point `hreflang` to a route that returns missing or placeholder content.
- Keep `x-default` pointed at the primary English page.

## Checks

```bash
npm run verify:instructions
node --test tests/seo-metadata.test.mjs tests/build-sitemap.test.mjs
BASE=/LifeAsUsual/ SITE=https://rohannshetty.github.io npm run build
```

Run the link and anchor checks after you build the site.
