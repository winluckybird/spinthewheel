declare module 'spin-wheel' {
  export interface WheelItem {
    label: string;
    weight?: number;
    value?: unknown;
    backgroundColor?: string;
    labelColor?: string;
  }

  export interface WheelProps {
    items?: WheelItem[];
    isInteractive?: boolean;
    itemBackgroundColors?: string[];
    itemLabelColors?: string[];
    pointerAngle?: number;
    onRest?: (() => void) | null;
  }

  export class Wheel {
    constructor(container: HTMLElement, props?: WheelProps);
    items: WheelItem[];
    isInteractive: boolean;
    itemBackgroundColors: string[];
    itemLabelColors: string[];
    pointerAngle: number;
    onRest: (() => void) | null;
    spinToItem(
      index: number,
      duration?: number,
      spinToCenter?: boolean,
      numberOfRevolutions?: number,
      direction?: number,
      easingFunction?: ((n: number) => number) | null,
    ): void;
    stop(): void;
    remove(): void;
  }
}
