import { ArrowLeft, CircleHelp, CircleUserRound, Cloud, CloudOff, Music2, Pause, Play, RefreshCw, RotateCcw, SkipBack, SkipForward, Smartphone, TriangleAlert, type IconNode } from 'lucide';

/** Iconos de la interfaz. Solo entran en el paquete los que están aquí. */
export const ICONS: Record<string, IconNode> = { alert: TriangleAlert, back: ArrowLeft, 'circle-help': CircleHelp, cloud: Cloud, device: Smartphone, music: Music2, next: SkipForward, offline: CloudOff, pause: Pause, play: Play, previous: SkipBack, reset: RotateCcw, sync: RefreshCw, user: CircleUserRound };
