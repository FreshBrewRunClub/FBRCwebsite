import rss from '@astrojs/rss';
import site from '../data/site.json';
import { getPosts, summarize } from '../lib/posts';

export async function GET(context: { site: URL }) {
  const posts = await getPosts();
  return rss({
    title: site.title,
    description: site.tagline,
    site: context.site,
    items: posts.map(p => ({
      title: p.data.title,
      pubDate: p.data.date,
      description: p.data.description ?? summarize(p.body),
      link: `/blog/${p.id}/`,
    })),
  });
}
