import raw from '../data/site.json';

// The editor drops empty fields when saving, so fill in defaults here.
const data = raw as Record<string, any>;
const pub = String(data.adsenseClientId ?? '').trim();

export default {
  title: data.title ?? 'Fresh Brew Run Club',
  tagline: data.tagline ?? '',
  intro: data.intro ?? '',
  youtubeUrl: data.youtubeUrl ?? 'https://www.youtube.com/freshbrewrunclub',
  youtubeChannelId: data.youtubeChannelId ?? '',
  instagramUrl: data.instagramUrl ?? '',
  stravaUrl: data.stravaUrl ?? '',
  productsLabel: String(data.productsLabel ?? '').trim() || 'Recommended Products',
  contactEmail: data.contactEmail ?? '',
  contactFormEndpoint: data.contactFormEndpoint ?? '',
  // Accept "pub-123", "ca-pub-123" or just the digits.
  adsenseClientId: pub ? 'ca-pub-' + pub.replace(/^(ca-)?pub-/, '') : '',
  cloudflareAnalyticsToken: String(data.cloudflareAnalyticsToken ?? '').trim(),
  adsenseSlots: {
    home: data.adsenseSlots?.home ?? '',
    post: data.adsenseSlots?.post ?? '',
    products: data.adsenseSlots?.products ?? '',
  },
};
