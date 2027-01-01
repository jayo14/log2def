import { SITE_URL } from '@/lib/site';

// Written by hand, not with app/robots.ts, so the file can carry comments.
// Private pages are not listed: they send noindex, which crawlers must be able to read.
const BODY = `# Log2Def

User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/

# --- Search and answers ---
# These fetch pages to rank, quote and link to them. Keep them allowed.
User-agent: Googlebot
User-agent: Bingbot
User-agent: Applebot
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Claude-SearchBot
User-agent: Claude-User
Allow: /
Disallow: /api/
Disallow: /admin/

# --- AI model training ---
# To opt out, replace the three rules below with "Disallow: /".
# Google-Extended and Applebot-Extended do not affect normal search ranking.
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
User-agent: Applebot-Extended
Allow: /
Disallow: /api/
Disallow: /admin/

Sitemap: ${SITE_URL}/sitemap.xml
`;

export function GET() {
  return new Response(BODY, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
