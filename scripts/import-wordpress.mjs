// One-time import of a WordPress export (.xml from Tools > Export) into src/content/posts.
// Usage: node scripts/import-wordpress.mjs path/to/export.xml
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { XMLParser } from 'fast-xml-parser';
import TurndownService from 'turndown';

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/import-wordpress.mjs export.xml'); process.exit(1); }

const xml = readFileSync(file, 'utf8');
const parser = new XMLParser({ ignoreAttributes: false, cdataPropName: false });
const items = [].concat(parser.parse(xml).rss.channel.item ?? []);

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
td.keep(['iframe', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tr', 'th', 'td']);
td.remove(['script', 'style']);

const attachments = new Map();
for (const it of items) {
  if (it['wp:post_type'] === 'attachment') attachments.set(String(it['wp:post_id']), it['wp:attachment_url']);
}

const decode = s => String(s ?? '')
  .replace(/&#8217;|&#8216;/g, "'").replace(/&#8220;|&#8221;/g, '"').replace(/&#8211;/g, '-').replace(/&#8212;/g, '-')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&nbsp;/g, ' ');
const yaml = s => JSON.stringify(decode(s).trim());

mkdirSync('src/content/posts', { recursive: true });
let n = 0;
for (const it of items) {
  if (it['wp:post_type'] !== 'post' || it['wp:status'] !== 'publish') continue;
  const slug = String(it['wp:post_name'] || it['wp:post_id']);
  const date = String(it['wp:post_date']).slice(0, 10);
  let html = String(it['content:encoded'] ?? '');
  // WordPress YouTube embeds come through as bare URLs or [embed] shortcodes; turn them into iframes.
  html = html.replace(/\[youtube[ =]+[^\]]*?(?:v=|youtu\.be\/)([\w-]{11})[^\]]*\]/g,
    (_m, id) => `<iframe src="https://www.youtube.com/embed/${id}" allowfullscreen loading="lazy"></iframe>`);
  html = html.replace(/(?:\[embed\])?\s*(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})[^\s<\[]*)\s*(?:\[\/embed\])?/g,
    (_m, _u, id) => `<iframe src="https://www.youtube.com/embed/${id}" allowfullscreen loading="lazy"></iframe>`);
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  // Point links to old posts at their new /blog/<slug>/ address.
  html = html.replace(/https?:\/\/freshbrewrunclub\.(?:wordpress\.)?com\/\d{4}\/\d{2}\/\d{2}\/([\w-]+)\/?/g, '/blog/$1/');
  const body = td.turndown(html).replace(/\n{3,}/g, '\n\n').trim();
  const metas = [].concat(it['wp:postmeta'] ?? []);
  const thumbId = metas.find(m => m['wp:meta_key'] === '_thumbnail_id')?.['wp:meta_value'];
  const cover = thumbId ? attachments.get(String(thumbId)) : undefined;
  const tags = [].concat(it.category ?? []).map(c => decode(typeof c === 'string' ? c : c['#text'])).filter(t => t && t !== 'Uncategorized');
  const fm = [
    '---',
    `title: ${yaml(it.title)}`,
    `date: ${date}`,
    cover ? `cover: ${JSON.stringify(cover)}` : null,
    `tags: ${JSON.stringify([...new Set(tags)])}`,
    '---',
  ].filter(Boolean).join('\n');
  writeFileSync(`src/content/posts/${slug}.md`, `${fm}\n\n${body}\n`);
  n++;
}
console.log(`Imported ${n} posts into src/content/posts`);
