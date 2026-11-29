import site from '../data/site.json';

// AdSense needs an ads.txt at the site root. Generated from the client id in site.json.
export function GET() {
  const pub = site.adsenseClientId.replace(/^ca-/, '');
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '';
  return new Response(body, { headers: { 'Content-Type': 'text/plain' } });
}
