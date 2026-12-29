import { CircleHelp, Music2, Pause, Play, RotateCcw, SkipBack, SkipForward, type IconNode } from 'lucide';

/** Iconos de la interfaz. Solo entran en el paquete los que están aquí. */
export const ICONS: Record<string, IconNode> = { 'circle-help': CircleHelp, music: Music2, next: SkipForward, pause: Pause, play: Play, previous: SkipBack, reset: RotateCcw };
