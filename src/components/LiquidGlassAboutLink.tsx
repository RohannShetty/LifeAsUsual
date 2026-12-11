import { useEffect, useLayoutEffect, useState } from 'react';
import GlassButton from './liquid-glass/glass-button';
import {
  hasWebGL2,
  liquidGlassDisabled,
  onLiquidGlassGateChange,
} from '../lib/liquid-glass-gate';

// Enhances the server-rendered plain link. The plain link carries fallbackId.
// The island renders nothing until the gate passes and the stylesheet loads.
// On any gate close the island unmounts and the plain link returns.
// The large size gives a 48 px target. Pull stays on at the library default.
export default function LiquidGlassAboutLink({
  href,
  fallbackId,
}: {
  href: string;
  fallbackId: string;
}) {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const updateAvailability = () => {
      if (liquidGlassDisabled() || !hasWebGL2()) {
        setAvailable(false);
        return;
      }
      import('./liquid-glass.css').then(() => {
        if (!cancelled && !liquidGlassDisabled()) setAvailable(true);
      });
    };
    updateAvailability();
    const unsubscribe = onLiquidGlassGateChange(updateAvailability);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useLayoutEffect(() => {
    const fallback = document.getElementById(fallbackId);
    if (!(fallback instanceof HTMLAnchorElement)) return;
    const restoreFocus = available && document.activeElement === fallback;
    fallback.hidden = available;
    if (restoreFocus) {
      document.querySelector<HTMLAnchorElement>('.liquid-glass-enhanced-link')?.focus({ preventScroll: true });
    }
    return () => {
      // Why: gate close unmounts the enhanced link. Focus must land on the plain link first (ADR-013).
      const active = document.activeElement;
      if (active instanceof HTMLAnchorElement && active.classList.contains('liquid-glass-enhanced-link')) {
        fallback.focus({ preventScroll: true });
      }
      fallback.hidden = false;
    };
  }, [available, fallbackId]);

  if (!available) return null;

  return (
    <GlassButton asChild material="tinted" className="liquid-glass-enhanced-link" size="lg">
      <a href={href} className="action-btn-secondary">Start Reading Guide</a>
    </GlassButton>
  );
}
