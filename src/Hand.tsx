import { useRef } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { Bar, Box, Dot, SegmentGuides, useGuides } from './guides';
import { Joints, Pose, clamp, limits } from './pose';

const R = MathUtils.degToRad;
const SKIN = '#c9957a', PICK = '#6fb1e6';
const FINGERS = [ // x, y of knuckle, segment lengths, radius, spread direction
  { x: .48, y: .72, len: [.62, .4, .34], r: .165, dir: 1 },
  { x: .14, y: .8, len: [.7, .46, .36], r: .17, dir: .25 },
  { x: -.2, y: .75, len: [.64, .43, .35], r: .16, dir: -.55 },
  { x: -.5, y: .62, len: [.5, .33, .31], r: .14, dir: -1 },
];
type Down = (e: ThreeEvent<PointerEvent>, digit: number, seg: number) => void;

function Skin({ on }: { on?: boolean }) {
  const g = useGuides();
  if (g.silhouette) return <meshBasicMaterial key="flat" color="#08090c" />;
  return <meshStandardMaterial key="skin" color={on ? PICK : SKIN} userData={{ picked: !!on, skin: SKIN }} roughness={.65} />;
}

/** A tapered bone segment with a rounded joint at each end. */
function Segment({ len, r, on }: { len: number; r: number; on: boolean }) {
  return <>
    <mesh><sphereGeometry args={[r, 24, 16]} /><Skin on={on} /></mesh>
    <mesh position-y={len / 2}><cylinderGeometry args={[r * .86, r, len, 24, 1, true]} /><Skin on={on} /></mesh>
    <mesh position-y={len}><sphereGeometry args={[r * .86, 24, 16]} /><Skin on={on} /></mesh>
  </>;
}

/** Nested groups: rotating a joint carries everything beyond it. */
function Chain({ digit, len, r, bends, on, down, seg = 0 }: {
  digit: number; len: number[]; r: number; bends: number[]; on: boolean; down: Down; seg?: number;
}) {
  return <group rotation-x={R(bends[seg])}>
    <group onPointerDown={e => down(e, digit, seg)}><Segment len={len[seg]} r={r} on={on} /></group>
    <SegmentGuides len={len[seg]} r={r} />
    {seg < len.length - 1 && <group position-y={len[seg]}>
      <Chain {...{ digit, len, bends, on, down }} r={r * .88} seg={seg + 1} />
    </group>}
  </group>;
}

export default function Hand({ pose, left, selected, onSelect, onChange }: {
  pose: Pose; left: boolean; selected: number;
  onSelect: (d: number) => void; onChange: (d: number, j: Joints) => void;
}) {
  const controls = useThree(s => s.controls) as unknown as { enabled: boolean } | null;
  const drag = useRef<{ id: number; x: number; y: number; d: number; seg: number; start: Joints } | null>(null);

  const down: Down = (e, d, seg) => {
    e.stopPropagation();
    if (drag.current) return; // ignore a second finger or resting palm
    (e.target as Element).setPointerCapture(e.pointerId);
    if (controls) controls.enabled = false;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, d, seg, start: pose.digits[d] };
    onSelect(d);
  };
  const move = (e: ThreeEvent<PointerEvent>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    e.stopPropagation();
    const bend = (e.clientY - g.y) * .6, side = (e.clientX - g.x) * .2;
    const lim = limits(g.d);
    const next = [...g.start] as Joints;
    const add = (i: number, v: number) => { next[i] = clamp(g.start[i] + v, lim[i]); };
    if (g.d === 0) {
      if (g.seg === 0) { add(1, bend * .7); add(0, side * (left ? -2 : 2)); }
      else { if (g.seg === 1) add(2, bend); add(3, bend); }
    } else if (g.seg === 0) {
      // Dragging the base curls the whole finger in a natural rhythm.
      add(1, bend * .85); add(2, bend); add(3, bend * .65);
      add(0, side * (left ? -1 : 1) * (FINGERS[g.d - 1].dir < 0 ? -1 : 1));
    } else {
      // The tip joint follows the middle one, as tendons make it in life.
      if (g.seg === 1) add(2, bend);
      add(3, bend * .66);
    }
    onChange(g.d, next);
  };
  const up = () => { drag.current = null; if (controls) controls.enabled = true; };

  const g = useGuides();
  const t = pose.digits[0];
  const [bend, twist, tilt] = pose.wrist;
  return (
    <group scale-x={left ? -1 : 1} position-y={-.4}
      onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {/* forearm stays put; the wrist rotates the hand above it */}
      <mesh position-y={-1.55} scale={[1, 1, .7]}><cylinderGeometry args={[.46, .56, 1.5, 32]} /><Skin /></mesh>
      {g.wrist && <Bar from={[0, -2.3]} to={[0, -.8]} w={.025} />}
      <group position-y={-.8} rotation={[R(bend), R(twist), R(tilt)]}>
        <group position-y={.8}>
          {g.wrist && <><Bar from={[0, -.8]} to={[0, .8]} w={.025} /><Bar from={[-.55, -.8]} to={[.55, -.8]} w={.025} /><Dot at={[0, -.8]} r={.09} /></>}
          {g.construction && <Box y={-.05} size={[1.2, 1.5, .5]} />}
          {g.palm && [[-.42, -.8], ...[...FINGERS].reverse().map(f => [f.x, f.y]), [.48, -.6], [.36, -.8]].map((p, i, all) =>
            <Bar key={i} from={p as [number, number]} to={all[(i + 1) % all.length] as [number, number]} />)}
          {g.knuckles && FINGERS.slice(1).map((f, i) => <Bar key={i} from={[FINGERS[i].x, FINGERS[i].y]} to={[f.x, f.y]} />)}
          {/* palm length beside middle finger length, for comparison */}
          {g.proportion && <><Bar from={[-1, -.8]} to={[-1, .8]} w={.035} /><Bar from={[-1.15, -.8]} to={[-1.15, .72]} w={.035} />
            <Bar from={[-1.25, -.8]} to={[-.9, -.8]} /></>}
          <mesh scale={[1, 1, .6]}><sphereGeometry args={[.48, 32, 24]} /><Skin /></mesh>
          <mesh position-y={-.45} scale={[1, 1, .65]}><capsuleGeometry args={[.42, .5, 8, 24]} /><Skin /></mesh>
          {FINGERS.map((f, i) => {
            const [spread, a, b, c] = pose.digits[i + 1];
            // palm bone from the wrist to the knuckle
            const v = new Vector3(f.x * .6, f.y + .7, 0), l = v.length();
            return <group key={i}>
              <group position={[f.x * .4, -.7, 0]} rotation-z={-Math.atan2(v.x, v.y)}>
                <mesh position-y={l / 2} scale={[1, 1, .8]}><capsuleGeometry args={[f.r * 1.25, l, 8, 20]} /><Skin /></mesh>
              </group>
              <group position={[f.x, f.y, 0]} rotation-z={-R(spread * (f.dir < 0 ? -1 : 1) + f.dir * 3)}>
                <Chain digit={i + 1} len={f.len} r={f.r} bends={[a, b, c]} on={selected === i + 1} down={down} />
              </group>
            </group>;
          })}
          {/* thumb: spread, then swing across the palm, then turn its bend axis */}
          <group position={[.36, -.55, .08]} rotation={[R(t[1] * .8), R(-t[1] * .4), -R(t[0] + 10)]}>
            <group rotation-y={R(-55)}>
              <Chain digit={0} len={[.66, .45, .38]} r={.24} bends={[t[1] * .2, t[2], t[3]]} on={selected === 0} down={down} />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
