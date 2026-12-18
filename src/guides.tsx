import { createContext, useContext } from 'react';
import { DoubleSide } from 'three';

export const KINDS = { construction: 'Block construction', palm: 'Palm shape', lines: 'Finger direction lines',
  knuckles: 'Knuckle markers', proportion: 'Proportion guides', wrist: 'Wrist alignment' };
export type Guides = Record<keyof typeof KINDS, boolean> & { silhouette: boolean; color: string; opacity: number };
export const NO_GUIDES: Guides = { construction: false, palm: false, lines: false, knuckles: false,
  proportion: false, wrist: false, silhouette: false, color: '#5ee0ff', opacity: .85 };
export const GuideContext = createContext(NO_GUIDES);
export const useGuides = () => useContext(GuideContext);
const skip = () => null; // guides never block finger dragging

/** Guide material: drawn on top of the hand. */
export function Ink({ wire }: { wire?: boolean }) {
  const g = useGuides();
  return <meshBasicMaterial color={g.color} opacity={g.opacity} transparent depthTest={false} wireframe={wire} side={DoubleSide} />;
}
export function Bar({ from, to, w = .018 }: { from: [number, number]; to: [number, number]; w?: number }) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  return <mesh raycast={skip} renderOrder={10} position={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 0]} rotation-z={-Math.atan2(dx, dy)}>
    <cylinderGeometry args={[w, w, Math.hypot(dx, dy), 6]} /><Ink /></mesh>;
}
export function Dot({ at = [0, 0], r = .065 }: { at?: [number, number]; r?: number }) {
  return <mesh raycast={skip} renderOrder={11} position={[at[0], at[1], 0]}><sphereGeometry args={[r, 12, 8]} /><Ink /></mesh>;
}
export function Box({ y, size }: { y: number; size: [number, number, number] }) {
  return <mesh raycast={skip} renderOrder={9} position-y={y}><boxGeometry args={size} /><Ink wire /></mesh>;
}
/** Guides that travel with one finger segment. */
export function SegmentGuides({ len, r }: { len: number; r: number }) {
  const g = useGuides();
  return <>
    {g.construction && <Box y={len / 2} size={[r * 1.8, len, r * 1.8]} />}
    {g.lines && <Bar from={[0, 0]} to={[0, len]} />}
    {g.knuckles && <Dot />}
    {g.proportion && <><Bar from={[-r, 0]} to={[r, 0]} /><Bar from={[-r, len]} to={[r, len]} /></>}
  </>;
}
