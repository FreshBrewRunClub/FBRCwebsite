import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL / BASE_PATH let the GitHub Pages preview live at
// freshbrewrunclub.github.io/FBRCwebsite/ until the domain is connected.
export default defineConfig({
  site: process.env.SITE_URL || 'https://freshbrewrunclub.com',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
});
