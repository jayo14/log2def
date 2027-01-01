import Link from 'next/link';
import { PAGES } from '@/lib/site';

const LINKED = [PAGES.format, PAGES.fromLogbook, PAGES.about];

export function FooterLinks() {
  return (
    <div className="lp-foot">
      <span>Independent app, not an official university or ITF portal.</span>
      <span className="lp-foot-links">
        {LINKED.map((page) => (
          <Link key={page.path} href={page.path}>
            {page.name}
          </Link>
        ))}
        <Link href="/login">Sign in</Link>
      </span>
    </div>
  );
}
