import { CARD_EFFECTS } from '../effects/cardEffects';
import { SANDY_SWAP_STYLES } from '../effects/sandySwap';

export interface Choice {
  value: string;
  label: string;
}

function titleCase(id: string): string {
  return id
    .split('-')
    .map((word, i) => (i === 0 ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

const choices = (ids: string[]): Choice[] => ids.map((value) => ({ value, label: titleCase(value) }));

/** skwd-wall's transition families; every ported transition appears exactly once. */
export const TRANSITION_FAMILIES: { label: string; effects: Choice[] }[] = [
  {
    label: 'Fade',
    effects: choices([
      'crossfade',
      'fadecolor',
      'colour-distance',
      'soft-warp-fade',
      'chromatic-bloom',
      'morph',
      'perlin',
      'pixelfade-wave',
    ]),
  },
  {
    label: 'Wipe',
    effects: choices([
      'directional',
      'directional-wipe',
      'directional-scaled',
      'iris',
      'circle-crop',
      'polka-dots-curtain',
      'crosshatch',
      'randomsquares',
      'inkwell-drop',
    ]),
  },
  {
    label: 'Warp',
    effects: choices([
      'crosswarp',
      'zoom-blur-pull',
      'heat-melt',
      'plasma-flow',
      'smoke',
      'ink-splash',
      'glitch',
      'glitch-displace',
      'parametric-glitch',
    ]),
  },
  {
    label: 'Break up',
    effects: choices(['pixelate', 'voronoi-shatter', 'mosaic-tumble', 'puzzle-right']),
  },
  {
    label: 'Sand',
    effects: choices([
      'sand-bloom',
      'sand-maelstrom',
      'sand-murmuration',
      'sand-donut',
      'sand-globe',
      'sand-helix',
      'sand-galaxy',
      'sand-mobius',
      'sand-tornado',
    ]),
  },
  {
    label: 'Studio (fixed timing)',
    effects: choices(['photo-cutout', 'slat-turn', 'crop-relay', 'sunlit-arcade', 'paper-heart']),
  },
];

export const CARD_EFFECT_CHOICES: Choice[] = choices(CARD_EFFECTS);

export const SANDY_SWAP_CHOICES: Choice[] = choices(Object.keys(SANDY_SWAP_STYLES));

export const LAUNCH_ANIMATIONS: Choice[] = [
  { value: 'none', label: 'None' },
  { value: 'fade', label: 'Fade' },
  { value: 'rise', label: 'Rise' },
  { value: 'zoom', label: 'Zoom' },
];

export const MOTION_SPEEDS: Choice[] = [
  { value: 'fast', label: 'Fast' },
  { value: 'standard', label: 'Standard' },
  { value: 'slow', label: 'Slow' },
];
