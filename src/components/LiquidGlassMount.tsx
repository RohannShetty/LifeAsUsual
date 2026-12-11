import { GlassLayer } from './liquid-glass/glass-layer';

// Mounted by createRoot on an empty Astro-rendered host element.
// The host carries data-glass-host and .liquid-glass-mount classes.
// swell and pull stay off. A container surface must not move under the pointer.
// except excludes the surface content from the backdrop snapshot.
// Without it the engine draws the content a second time, refracted.
export default function LiquidGlassMount({
  except,
  rim,
  light,
}: {
  except?: string;
  rim?: number;
  light?: number;
}) {
  const optics = {
    ...(rim !== undefined ? { rim } : {}),
    ...(light !== undefined ? { light } : {}),
  };
  return (
    <GlassLayer
      material="clear"
      swell={false}
      pull={false}
      except={except}
      optics={Object.keys(optics).length > 0 ? optics : undefined}
    />
  );
}
