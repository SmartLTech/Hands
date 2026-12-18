import { MutableRefObject, useState } from 'react';
import { Guides, KINDS } from './guides';
import { Shoot, View, download } from './Capture';

export default function Studio({ guides, setGuides, shoot, current }: {
  guides: Guides; setGuides: (g: Guides) => void;
  shoot: MutableRefObject<Shoot | null>; current: () => View;
}) {
  const [size, setSize] = useState(2048);
  const [clear, setClear] = useState(true);
  const [angles, setAngles] = useState<View[]>([]);
  const bg = () => clear ? null : '#d9dbe0';

  const sheet = () => {
    const mm = current().mm, d = mm * .17;
    const standard = [[0, 0, d], [0, 0, -d], [d, 0, 0], [-d, 0, 0]].map(pos => ({ pos, target: [0, 0, 0], mm }));
    const views = angles.length ? angles : standard;
    const cols = Math.ceil(Math.sqrt(views.length)), rows = Math.ceil(views.length / cols);
    const cell = Math.floor(size / cols);
    const out = document.createElement('canvas');
    out.width = cell * cols; out.height = cell * rows;
    const ctx = out.getContext('2d')!;
    views.forEach((v, i) => ctx.drawImage(shoot.current!(cell, bg(), v), (i % cols) * cell, Math.floor(i / cols) * cell));
    download(out, 'hand-reference-sheet.png');
  };
  const check = (label: string, on: boolean, set: (v: boolean) => void) =>
    <label className="check" key={label}><input type="checkbox" checked={on} onChange={e => set(e.target.checked)} />{label}</label>;

  return <>
    <h2>Drawing guides</h2>
    {Object.entries(KINDS).map(([k, label]) => check(label, guides[k as keyof typeof KINDS], v => setGuides({ ...guides, [k]: v })))}
    {check('Silhouette', guides.silhouette, v => setGuides({ ...guides, silhouette: v }))}
    <label className="check"><input type="color" value={guides.color} onChange={e => setGuides({ ...guides, color: e.target.value })} />Guide colour</label>
    <label className="slider"><span>Guide opacity</span><output>{Math.round(guides.opacity * 100)}%</output>
      <input type="range" min={10} max={100} value={guides.opacity * 100} onChange={e => setGuides({ ...guides, opacity: +e.target.value / 100 })} /></label>
    <h2>Export</h2>
    <div className="row">{[1024, 2048, 4096].map(n =>
      <button key={n} aria-pressed={size === n} onClick={() => setSize(n)}>{n} px</button>)}</div>
    {check('Transparent background', clear, setClear)}
    <div className="row"><button onClick={() => download(shoot.current!(size, bg(), current()), 'hand.png')}>Export PNG</button></div>
    <div className="row">
      <button onClick={() => setAngles([...angles, current()].slice(-9))}>Add angle ({angles.length})</button>
      <button onClick={() => setAngles([])} disabled={!angles.length}>Clear angles</button></div>
    <div className="row"><button onClick={sheet}>Export reference sheet</button></div>
  </>;
}
