import { GlassLayer } from './liquid-glass/glass-layer';

// Mounted by createRoot on an empty Astro-rendered host element.
// The host carries data-glass-host and .liquid-glass-mount classes.
// swell and pull stay off. A container surface must not move under the pointer.
export default function LiquidGlassMount() {
  return <GlassLayer material="clear" swell={false} pull={false} />;
}
