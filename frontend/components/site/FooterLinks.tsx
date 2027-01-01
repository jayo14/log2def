import Link from 'next/link';
import { CONTACT_EMAIL, PAGES } from '@/lib/site';

const LINKED = [PAGES.format, PAGES.fromLogbook, PAGES.about, PAGES.privacy, PAGES.terms];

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
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        <Link href="/login">Sign in</Link>
      </span>
    </div>
  );
}
