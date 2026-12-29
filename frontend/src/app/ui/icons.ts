import { ArrowLeft, Camera, CircleHelp, CircleUserRound, Cloud, CloudOff, Image, Music2, Pause, Play, Plus, RefreshCw, RotateCcw, SkipBack, SkipForward, Smartphone, TriangleAlert, type IconNode } from 'lucide';

/** Iconos de la interfaz. Solo entran en el paquete los que están aquí. */
export const ICONS: Record<string, IconNode> = { alert: TriangleAlert, back: ArrowLeft, camera: Camera, 'circle-help': CircleHelp, cloud: Cloud, device: Smartphone, image: Image, music: Music2, next: SkipForward, offline: CloudOff, pause: Pause, play: Play, plus: Plus, previous: SkipBack, reset: RotateCcw, sync: RefreshCw, user: CircleUserRound };
