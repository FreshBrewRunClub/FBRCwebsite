# Fresh Brew Run Club website

Static site built with [Astro](https://astro.build), hosted free on GitHub Pages.

## Editing content

Go to [app.pagescms.org](https://app.pagescms.org), sign in with GitHub and open this repo. You can write blog posts, add products with affiliate links and change site settings (AdSense IDs, social links, contact form). Saving publishes the change; the site rebuilds in about a minute.

Files live in:
- `src/content/posts/` blog posts (Markdown)
- `src/content/lists/` product lists (affiliate links)
- `src/data/site.json` site settings
- `public/images/uploads/` uploaded images

## Running locally

```
npm install
npm run dev
```

## Importing from WordPress

`node scripts/import-wordpress.mjs path/to/export.xml`

## Publishing from Google Docs

`google-docs/PublishToWebsite.gs` is an Apps Script that adds a **Website** menu to a Google Doc
(Publish post / Save as draft). Setup steps are at the top of the file.
