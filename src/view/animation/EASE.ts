import type { Easing } from '../../shared/design/Easing';

/** CSS easing of the entrance and of the exit for each design easing. */
export const EASE: Record<Easing, [string, string]> = {
    'expo-out': ['cubic-bezier(0.16, 1, 0.3, 1)', 'cubic-bezier(0.7, 0, 0.84, 0)'],
    spring: ['cubic-bezier(0.34, 1.56, 0.64, 1)', 'cubic-bezier(0.36, 0, 0.66, -0.56)'],
    linear: ['linear', 'linear'],
    ease: ['ease-out', 'ease-in'],
};
