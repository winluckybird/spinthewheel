import nameWheel from '../content/presets/name-wheel.json';
import type { WheelOption } from './wheel-engine';

export interface WheelPreset {
  id: string;
  label: string;
  options: WheelOption[];
}

export const nameWheelPreset: WheelPreset = nameWheel;
