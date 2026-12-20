import nameWheel from '../content/presets/name-wheel.json';
import yesNoWheel from '../content/presets/yes-no-wheel.json';
import numberWheel1To10 from '../content/presets/number-wheel-1-10.json';
import numberWheel1To100 from '../content/presets/number-wheel-1-100.json';
import letterWheel from '../content/presets/letter-wheel.json';
import countryWheel from '../content/presets/country-wheel.json';
import animalWheel from '../content/presets/animal-wheel.json';
import colorWheel from '../content/presets/color-wheel.json';
import classroomWheel from '../content/presets/classroom-wheel.json';
import { getCopy, type CopyKey } from './copy';
import type { WheelOption } from './wheel-engine';

export interface WheelPreset {
  id: string;
  label: string;
  options: WheelOption[];
}

export interface ToolPreset extends WheelPreset {
  h1: string;
  title: string;
  description: string;
  intro: string;
  useCases: string;
  allowNoRepeat?: boolean;
  allowRemoveWinner?: boolean;
}

export function toolPath(id: string): string {
  return `/en/${id}/`;
}

function toolCopy(id: string): Pick<ToolPreset, 'h1' | 'title' | 'description' | 'intro' | 'useCases'> {
  const h1 = getCopy('en', `tools.${id}.h1` as CopyKey);
  const description = getCopy('en', `tools.${id}.description` as CopyKey);
  const intro = getCopy('en', `tools.${id}.intro` as CopyKey);
  const useCases = getCopy('en', `tools.${id}.useCases` as CopyKey);
  return {
    h1,
    description,
    intro,
    useCases,
    title: `${h1}${getCopy('en', 'tools.titleSuffix')}`,
  };
}

export const toolPresets: ToolPreset[] = [
  {
    ...nameWheel,
    ...toolCopy('name-wheel'),
    allowNoRepeat: true,
    allowRemoveWinner: true,
  },
  { ...yesNoWheel, ...toolCopy('yes-no-wheel') },
  { ...numberWheel1To10, ...toolCopy('number-wheel-1-10') },
  { ...numberWheel1To100, ...toolCopy('number-wheel-1-100') },
  { ...letterWheel, ...toolCopy('letter-wheel') },
  { ...countryWheel, ...toolCopy('country-wheel') },
  { ...animalWheel, ...toolCopy('animal-wheel') },
  { ...colorWheel, ...toolCopy('color-wheel') },
  { ...classroomWheel, ...toolCopy('classroom-wheel') },
];

export const toolPaths = toolPresets.map((preset) => toolPath(preset.id));
