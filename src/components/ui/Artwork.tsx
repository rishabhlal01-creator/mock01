import sage from '../../assets/stones-sage.webp';
import sageWide from '../../assets/stones-sage-wide.webp';
import sand from '../../assets/stones-sand.webp';
import sandWide from '../../assets/stones-sand-wide.webp';
import { useThemeName } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';

const ART = { dark: { tall: sage, wide: sageWide }, light: { tall: sand, wide: sandWide } };

/**
 * Balanced stones on still water, lit to match the theme. Decorative.
 * Wide screens get a panorama so the whole stack fits. Source: scripts/art/stones.py
 */
export function Artwork({ className }: { className?: string }) {
  const art = ART[useThemeName()];
  return (
    <picture>
      <source media="(min-width: 40rem)" srcSet={art.wide} />
      <img src={art.tall} alt="" width={1200} height={800} className={cn('object-cover', className)} />
    </picture>
  );
}
