import { MutableRefObject, useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from 'three';

export interface View { pos: number[]; target: number[]; mm: number }
export type Shoot = (size: number, background: string | null, view?: View) => HTMLCanvasElement;

/** Renders a square image off screen size, then restores the viewport. */
export default function Capture({ shoot }: { shoot: MutableRefObject<Shoot | null> }) {
  const get = useThree(s => s.get);
  useEffect(() => {
    shoot.current = (size, background, view) => {
      const { gl, scene, camera, size: screen } = get();
      const cam = (camera as PerspectiveCamera).clone();
      cam.aspect = 1;
      if (view) {
        cam.position.fromArray(view.pos);
        cam.lookAt(new Vector3().fromArray(view.target));
        cam.setFocalLength(view.mm);
      }
      cam.updateProjectionMatrix();
      const picked: MeshStandardMaterial[] = [];
      scene.traverse(o => {
        const m = (o as Mesh).material as MeshStandardMaterial | undefined;
        if (m?.userData.picked) { picked.push(m); m.userData.was = m.color.clone(); m.color.set(m.userData.skin); }
      });
      const ratio = gl.getPixelRatio();
      gl.setPixelRatio(1); gl.setSize(size, size, false);
      gl.render(scene, cam);
      const out = document.createElement('canvas');
      out.width = out.height = size;
      const ctx = out.getContext('2d')!;
      if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, size, size); }
      ctx.drawImage(gl.domElement, 0, 0);
      picked.forEach(m => m.color.copy(m.userData.was as Color));
      gl.setPixelRatio(ratio); gl.setSize(screen.width, screen.height, false);
      gl.render(scene, camera);
      return out;
    };
  }, [get, shoot]);
  return null;
}

export function download(canvas: HTMLCanvasElement, name: string) {
  canvas.toBlob(async blob => {
    if (!blob) return alert('The image was too large for this device. Choose a smaller size.');
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.maxTouchPoints > 1 && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
}
