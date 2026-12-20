import nameWheel from '../content/presets/name-wheel.json';
import yesNoWheel from '../content/presets/yes-no-wheel.json';
import numberWheel1To10 from '../content/presets/number-wheel-1-10.json';
import numberWheel1To100 from '../content/presets/number-wheel-1-100.json';
import letterWheel from '../content/presets/letter-wheel.json';
import countryWheel from '../content/presets/country-wheel.json';
import animalWheel from '../content/presets/animal-wheel.json';
import colorWheel from '../content/presets/color-wheel.json';
import classroomWheel from '../content/presets/classroom-wheel.json';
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
  allowNoRepeat?: boolean;
  allowRemoveWinner?: boolean;
}

export const toolPresets: ToolPreset[] = [
  {
    ...nameWheel,
    h1: 'Name Wheel',
    title: 'Name Wheel | Spin the Wheel',
    description: 'Randomly pick a student from your class list without repeats.',
    allowNoRepeat: true,
    allowRemoveWinner: true,
  },
  {
    ...yesNoWheel,
    h1: 'Yes or No Wheel',
    title: 'Yes or No Wheel | Spin the Wheel',
    description: 'Make quick decisions with a simple yes or no wheel.',
  },
  {
    ...numberWheel1To10,
    h1: 'Number Wheel 1-10',
    title: 'Number Wheel 1-10 | Spin the Wheel',
    description: 'Pick a random number from 1 to 10 for games and lessons.',
  },
  {
    ...numberWheel1To100,
    h1: 'Number Wheel 1-100',
    title: 'Number Wheel 1-100 | Spin the Wheel',
    description: 'Pick a random number from 1 to 100 for games and lessons.',
  },
  {
    ...letterWheel,
    h1: 'Letter Wheel',
    title: 'Letter Wheel | Spin the Wheel',
    description: 'Draw random letters for phonics, spelling, and classroom games.',
  },
  {
    ...countryWheel,
    h1: 'Country Wheel',
    title: 'Country Wheel | Spin the Wheel',
    description: 'Explore random countries for geography and language activities.',
  },
  {
    ...animalWheel,
    h1: 'Animal Wheel',
    title: 'Animal Wheel | Spin the Wheel',
    description: 'Pick a random animal for games, stories, and classroom activities.',
  },
  {
    ...colorWheel,
    h1: 'Color Wheel',
    title: 'Color Wheel | Spin the Wheel',
    description: 'Pick a random color for games, art, and classroom activities.',
  },
  {
    ...classroomWheel,
    h1: 'Classroom Wheel',
    title: 'Classroom Wheel | Spin the Wheel',
    description: 'Run classroom rewards, tasks, and activities with a shared wheel.',
  },
];

export const toolPaths = toolPresets.map((preset) => `/en/${preset.id}/`);
