/** All angles are degrees.
 *  Fingers: [spread, knuckle, middle, tip]. Thumb: [spread, oppose, middle, tip]. */
export type Joints = [number, number, number, number];
export interface Pose { digits: Joints[]; wrist: [number, number, number] }

export const NAMES = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
export const LABELS = (d: number) => d === 0
  ? ['Spread', 'Oppose', 'Middle joint', 'Tip joint']
  : ['Spread', 'Knuckle', 'Middle joint', 'Tip joint'];
/** Anatomical range of motion per joint. */
export const limits = (d: number): [number, number][] => d === 0
  ? [[0, 70], [0, 60], [-10, 60], [-15, 80]]
  : [[-8, 20], [-20, 90], [0, 105], [0, 80]];
export const WRIST: [string, number, number][] = [
  ['Bend', -70, 80], ['Twist', -90, 90], ['Side tilt', -20, 35]];

export const clamp = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));

const make = (thumb: Joints, ...f: Joints[]): Pose => ({ digits: [thumb, ...f], wrist: [0, 0, 0] });
const open = (s = 4): Joints => [s, 0, 0, 0];
const shut: Joints = [0, 85, 100, 65];

export const PRESETS: Record<string, Pose> = {
  Relaxed: make([30, 10, 10, 15], [3, 15, 25, 12], [2, 22, 32, 16], [2, 28, 40, 20], [4, 32, 45, 22]),
  'Open palm': make([55, 0, 0, 0], open(8), open(2), open(6), open(14)),
  Fist: make([20, 45, 45, 55], shut, shut, shut, shut),
  Pointing: make([20, 40, 40, 40], open(0), shut, shut, shut),
  Peace: make([15, 55, 45, 50], open(14), open(10), shut, shut),
  'Thumbs up': make([70, 0, 0, -10], shut, shut, shut, shut),
  Pinch: make([30, 45, 20, 30], [0, 45, 55, 30], [2, 20, 25, 15], [3, 22, 28, 18], [6, 25, 30, 20]),
  Grip: make([40, 40, 25, 35], [2, 55, 65, 35], [0, 60, 70, 35], [0, 62, 70, 35], [3, 65, 70, 35]),
};
