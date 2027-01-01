'use client';

import { useEffect } from 'react';
import { ICON_FONT_URL } from '@/lib/icon-font';

/**
 * Public pages draw no icons, so the icon stylesheet loads after paint, ready
 * for toasts and overlays. App layouts link it directly instead.
 */
export function IconFont() {
  useEffect(() => {
    if (document.querySelector(`link[href="${ICON_FONT_URL}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = ICON_FONT_URL;
    document.head.append(link);
  }, []);
  return null;
}
