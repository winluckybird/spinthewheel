declare module 'spin-wheel' {
  export interface WheelItem {
    label: string;
    weight?: number;
    backgroundColor?: string;
    labelColor?: string;
  }

  export interface WheelProps {
    items?: WheelItem[];
    isInteractive?: boolean;
    itemBackgroundColors?: string[];
    itemLabelColors?: string[];
    itemLabelFont?: string;
    itemLabelFontSizeMax?: number;
    pointerAngle?: number;
    onCurrentIndexChange?: ((event: { currentIndex: number }) => void) | null;
    onRest?: (() => void) | null;
  }

  export class Wheel {
    constructor(container: HTMLElement, props?: WheelProps);
    items: WheelItem[];
    isInteractive: boolean;
    itemBackgroundColors: string[];
    itemLabelColors: string[];
    itemLabelFont: string;
    itemLabelFontSizeMax: number;
    itemLabelAlign: string;
    itemLabelRadius: number;
    itemLabelRadiusMax: number;
    radius: number;
    pointerAngle: number;
    onCurrentIndexChange: ((event: { currentIndex: number }) => void) | null;
    onRest: (() => void) | null;
    refresh(): void;
    getCurrentIndex(): number;
    spinToItem(
      index: number,
      duration?: number,
      spinToCenter?: boolean,
      numberOfRevolutions?: number,
      direction?: number,
      easingFunction?: ((n: number) => number) | null,
    ): void;
    remove(): void;
  }
}
