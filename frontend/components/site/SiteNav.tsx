import Image from 'next/image';
import Link from 'next/link';

const LINKS = [
  ['How it works', '/#how'],
  ['The report', '/#report'],
  ['Price', '/#price'],
  ['Questions', '/#questions'],
];

export function SiteNav() {
  return (
    <nav className="lp-nav" aria-label="Main">
      <Link href="/" className="lp-logo">
        <Image src="/icons/icon-72.png" alt="" width={32} height={32} />
        Log2Def
      </Link>
      <div className="lp-links">
        {LINKS.map(([label, href]) => (
          <Link key={href} href={href}>
            {label}
          </Link>
        ))}
      </div>
      <Link href="/login" className="lp-signin">
        Sign in
      </Link>
      <Link href="/register" className="lp-btn">
        Get started
      </Link>
    </nav>
  );
}
