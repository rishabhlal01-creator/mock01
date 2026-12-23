import { BookOpen, Calculator, Globe, Puzzle, Sparkle } from 'lucide-react';
import type { SectionConfig } from '../engine/types';

const ICONS = { reasoning: Puzzle, awareness: Globe, maths: Calculator, language: BookOpen, general: Sparkle };

export function SectionIcon({ icon, size = 22 }: { icon: SectionConfig['icon']; size?: number }) {
  const Icon = ICONS[icon];
  return <Icon size={size} strokeWidth={1.5} aria-hidden />;
}
