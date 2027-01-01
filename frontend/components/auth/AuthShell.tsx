import type { ReactNode } from 'react';
import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { display } from '@/lib/brand-font';
import '@/app/brand.css';
import '@/app/auth.css';

interface AuthShellProps {
  photo: StaticImageData;
  photoAlt: string;
  /** Illustrative product UI laid over the photo. */
  overlay: ReactNode;
  children: ReactNode;
}

export function AuthShell({ photo, photoAlt, overlay, children }: AuthShellProps) {
  return (
    <div className={`lp au ${display.variable}`}>
      <div className="au-side">
        <Link href="/" className="lp-logo">
          <Image src="/icons/icon-72.png" alt="" width={32} height={32} />
          Log2Def
        </Link>
        <div className="au-box">{children}</div>
        <p className="au-foot">Independent app, not an official university or ITF portal.</p>
      </div>
      <div className="au-photo">
        <Image
          src={photo}
          alt={photoAlt}
          fill
          sizes="(max-width: 900px) 1px, 55vw"
          placeholder="blur"
        />
        <div className="au-overlay" aria-hidden="true">
          {overlay}
        </div>
        <small>Illustrative example</small>
      </div>
    </div>
  );
}
