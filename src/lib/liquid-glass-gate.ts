// Capability gate for the WebGL liquid-glass surfaces.
// Every surface checks this gate before it loads the engine.
// The gate closes for reduced motion, reduced transparency (OS or the
// in-app setting), forced colours, and missing WebGL2.
// The caller then keeps the plain CSS look. No state survives a close.

export function hasWebGL2(): boolean {
  if (typeof window.WebGL2RenderingContext === 'undefined') return false;
  const context = document.createElement('canvas').getContext('webgl2', { antialias: false });
  if (!context) return false;
  context.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
}

export function liquidGlassDisabled(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  if (window.matchMedia('(prefers-reduced-transparency: reduce)').matches) return true;
  if (window.matchMedia('(forced-colors: active)').matches) return true;
  if (document.documentElement.getAttribute('data-reduce-transparency') === 'true') return true;
  return false;
}

export function onLiquidGlassGateChange(callback: () => void): () => void {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const transparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
  const forced = window.matchMedia('(forced-colors: active)');
  const handler = () => callback();
  motion.addEventListener('change', handler);
  transparency.addEventListener('change', handler);
  forced.addEventListener('change', handler);
  const observer = new MutationObserver(handler);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-reduce-transparency'],
  });
  return () => {
    motion.removeEventListener('change', handler);
    transparency.removeEventListener('change', handler);
    forced.removeEventListener('change', handler);
    observer.disconnect();
  };
}
