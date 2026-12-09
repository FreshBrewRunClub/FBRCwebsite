import site from './site';

export interface Video { id: string; title: string; published: string; thumb: string; url: string }

// Pulls the latest uploads from the channel's public RSS feed at build time.
// The site rebuilds hourly (see .github/workflows/deploy.yml) so this stays fresh.
// If the feed can't be reached, the section is simply hidden.
export async function getLatestVideos(limit = 6): Promise<Video[]> {
  if (!site.youtubeChannelId) return [];
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${site.youtubeChannelId}`);
    if (!res.ok) { console.warn(`[youtube] feed returned HTTP ${res.status}`); return []; }
    const xml = await res.text();
    const entries = xml.split('<entry>').slice(1);
    console.log(`[youtube] feed has ${entries.length} videos`);
    return entries.slice(0, limit).map(e => {
      const id = e.match(/<yt:videoId>([^<]+)/)?.[1] ?? '';
      const title = (e.match(/<title>([^<]+)/)?.[1] ?? '')
        .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
      const published = e.match(/<published>([^<]+)/)?.[1] ?? '';
      return { id, title, published, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, url: `https://www.youtube.com/watch?v=${id}` };
    }).filter(v => v.id);
  } catch (err) {
    console.warn('[youtube] feed fetch failed', err);
    return [];
  }
}
