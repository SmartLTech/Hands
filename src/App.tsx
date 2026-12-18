import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { PerspectiveCamera } from 'three';
import Studio from './Studio';
import Capture, { Shoot, View } from './Capture';
import { GuideContext, NO_GUIDES } from './guides';
import Hand from './Hand';
import { Joints, LABELS, NAMES, PRESETS, Pose, WRIST, limits } from './pose';
import { Saved, deletePose, listPoses, savePose } from './storage';

function Slider(p: { label: string; min: number; max: number; value: number; set: (v: number) => void }) {
  return <label className="slider"><span>{p.label}</span><output>{Math.round(p.value)}</output>
    <input type="range" min={p.min} max={p.max} value={p.value} onChange={e => p.set(+e.target.value)} /></label>;
}

export default function App() {
  const [pose, setPose] = useState<Pose>(PRESETS.Relaxed);
  const [left, setLeft] = useState(false);
  const [sel, setSel] = useState(1);
  const [mm, setMm] = useState(70);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const orbit = useRef<any>(null);
  const [guides, setGuides] = useState(NO_GUIDES);
  const shoot = useRef<Shoot | null>(null);
  const current = (): View => ({ pos: orbit.current.object.position.toArray(), target: orbit.current.target.toArray(), mm });
  const restore = (v?: View) => {
    const c = orbit.current; if (!v || !c) return;
    c.object.position.fromArray(v.pos); c.target.fromArray(v.target);
    c.object.setFocalLength(v.mm); setMm(v.mm); c.update();
  };

  const refresh = () => listPoses().then(setSaved).catch(() => setError('Saved poses could not be read on this device.'));
  useEffect(() => { refresh(); }, []);

  const setDigit = (d: number, j: Joints) =>
    setPose(p => ({ ...p, digits: p.digits.map((x, i) => i === d ? j : x) }));

  /** Place the camera; distance scales with focal length so the hand keeps its size. */
  const aim = (dir?: [number, number, number], focal = mm) => {
    const c = orbit.current; if (!c) return;
    const cam = c.object as PerspectiveCamera;
    const v = dir ? cam.position.clone().set(...dir) : cam.position.clone().sub(c.target);
    cam.position.copy(v.setLength(focal * .17).add(c.target));
    cam.setFocalLength(focal);
    c.update();
  };

  const save = async () => {
    const n = name.trim(); if (!n) return;
    try { await savePose({ name: n, pose, left, view: current() }); setName(''); refresh(); }
    catch { setError('The pose could not be saved. Check that storage is available.'); }
  };

  return <main>
    <section className="stage">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 12], fov: 30 }} onCreated={({ camera }) => (camera as PerspectiveCamera).setFocalLength(70)}>
        <hemisphereLight args={['#dfe8ff', '#3a2c28', 1.1]} />
        <directionalLight position={[4, 5, 6]} intensity={2} />
        <directionalLight position={[-5, 2, -4]} intensity={1.2} color="#9cc4ff" />
        <Capture shoot={shoot} />
        <GuideContext.Provider value={guides}><Hand pose={pose} left={left} selected={sel} onSelect={setSel} onChange={setDigit} /></GuideContext.Provider>
        <OrbitControls ref={orbit} makeDefault enableDamping />
      </Canvas>
      <p className="hint">Drag a finger to pose it. Drag the background to orbit, pinch to zoom, two fingers to pan.</p>
      <nav>
        <button onClick={() => aim([0, 0, 1])}>Palm</button>
        <button onClick={() => aim([0, 0, -1])}>Back</button>
        <button onClick={() => aim([left ? -1 : 1, 0, 0])}>Thumb side</button>
        <button onClick={() => aim([left ? 1 : -1, 0, 0])}>Little side</button>
      </nav>
    </section>
    <aside>
      <div className="row">
        <button aria-pressed={left} onClick={() => setLeft(true)}>Left hand</button>
        <button aria-pressed={!left} onClick={() => setLeft(false)}>Right hand</button>
      </div>
      <h2>Poses</h2>
      <div className="grid">{Object.entries(PRESETS).map(([n, p]) =>
        <button key={n} onClick={() => setPose(p)}>{n}</button>)}</div>
      <h2>Joints</h2>
      <div className="row">{NAMES.map((n, i) =>
        <button key={n} aria-pressed={sel === i} onClick={() => setSel(i)}>{n}</button>)}</div>
      {LABELS(sel).map((l, i) => <Slider key={sel + l} label={l} min={limits(sel)[i][0]} max={limits(sel)[i][1]}
        value={pose.digits[sel][i]} set={v => setDigit(sel, pose.digits[sel].map((x, k) => k === i ? v : x) as Joints)} />)}
      <h2>Wrist</h2>
      {WRIST.map(([l, min, max], i) => <Slider key={l} label={l} min={min} max={max} value={pose.wrist[i]}
        set={v => setPose({ ...pose, wrist: pose.wrist.map((x, k) => k === i ? v : x) as Pose['wrist'] })} />)}
      <button onClick={() => setPose(PRESETS.Relaxed)}>Reset pose</button>
      <h2>Lens</h2>
      <Slider label="Focal length (mm)" min={24} max={135} value={mm} set={v => { setMm(v); aim(undefined, v); }} />
      <Studio {...{ guides, setGuides, shoot, current }} />
      <h2>My poses</h2>
      <div className="row"><input value={name} placeholder="Pose name" onChange={e => setName(e.target.value)} />
        <button onClick={save}>Save pose</button></div>
      {error && <p role="alert">{error}</p>}
      {!saved.length && <p>Shape the hand, name it, and save it here.</p>}
      {saved.map(s => <div className="row" key={s.name}>
        <button onClick={() => { setPose(s.pose); setLeft(s.left); restore(s.view); }}>{s.name}</button>
        <button aria-label={`Delete ${s.name}`} onClick={() => deletePose(s.name).then(refresh)}>Delete</button>
      </div>)}
    </aside>
  </main>;
}
