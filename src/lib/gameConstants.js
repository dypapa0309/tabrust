export const GAME_TIME = 30;
export const TARGET_SIZE = 86;
export const BASE_TARGET_LIFETIME = 920;
export const MAX_TARGETS = 5;

export const TARGET_TYPES = {
  normal: {
    label: '+1',
    points: 1,
    bubble: '버블',
    emoji: '🫧',
    gradient: 'from-sky-400 to-cyan-400',
    ring: 'ring-sky-300/50',
    shadow: 'shadow-sky-400/30',
    particle: 'sky',
  },
  bonus: {
    label: '+2',
    points: 2,
    bubble: '별',
    emoji: '⭐',
    gradient: 'from-amber-300 to-yellow-400',
    ring: 'ring-amber-200/60',
    shadow: 'shadow-amber-300/30',
    particle: 'gold',
  },
  trap: {
    label: '-3',
    points: -3,
    bubble: '함정',
    emoji: '💣',
    gradient: 'from-rose-400 to-fuchsia-500',
    ring: 'ring-rose-300/50',
    shadow: 'shadow-rose-400/30',
    particle: 'rose',
  },
};
