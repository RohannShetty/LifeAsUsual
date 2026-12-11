import { createElement } from 'react';
import {
  hasWebGL2,
  liquidGlassDisabled,
  onLiquidGlassGateChange,
} from '../lib/liquid-glass-gate';

// Loads the WebGL glass engine on chrome surfaces that carry
// a [data-liquid-glass-mount] host. The CSS look stays underneath.
// The engine takes over only after the gate passes.
// View transitions swap the DOM. Unmount every root before a swap.

type RootHandle = { unmount: () => void };

const roots = new Map<Element, RootHandle>();
let loading = false;

function withinWidthGate(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const min = el.dataset.liquidGlassMinWidth;
  const max = el.dataset.liquidGlassMaxWidth;
  if (min && window.innerWidth < Number(min)) return false;
  if (max && window.innerWidth > Number(max)) return false;
  return true;
}

function unmountAll(): void {
  for (const root of roots.values()) root.unmount();
  roots.clear();
  for (const el of document.querySelectorAll('.liquid-glass-armed')) {
    el.classList.remove('liquid-glass-armed');
  }
}

async function mountAll(): Promise<void> {
  if (loading || roots.size > 0) return;
  if (liquidGlassDisabled() || !hasWebGL2()) return;
  const mounts = [...document.querySelectorAll('[data-liquid-glass-mount]')].filter(withinWidthGate);
  if (mounts.length === 0) return;
  loading = true;
  try {
    const [{ createRoot }, mountModule] = await Promise.all([
      import('react-dom/client'),
      import('../components/LiquidGlassMount'),
      import('../components/liquid-glass.css'),
    ]);
    if (liquidGlassDisabled()) return;
    for (const el of mounts) {
      if (!el.isConnected || roots.has(el)) continue;
      el.parentElement?.classList.add('liquid-glass-armed');
      const root = createRoot(el);
      roots.set(el, root);
      const dataset = (el as HTMLElement).dataset;
      root.render(
        createElement(mountModule.default, {
          except: dataset.liquidGlassExcept,
          rim: dataset.liquidGlassRim ? Number(dataset.liquidGlassRim) : undefined,
          light: dataset.liquidGlassLight ? Number(dataset.liquidGlassLight) : undefined,
        })
      );
    }
  } finally {
    loading = false;
  }
}

document.addEventListener('astro:page-load', () => {
  void mountAll();
});
document.addEventListener('astro:before-swap', () => {
  unmountAll();
});
onLiquidGlassGateChange(() => {
  if (liquidGlassDisabled()) {
    unmountAll();
  } else {
    void mountAll();
  }
});
