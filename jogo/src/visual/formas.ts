import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** De 0 (desconhecido, cinza) a 1 (cor plena): o mundo ganha cor ao ser descoberto (D-38). */
export type Tinta = { value: number };

export function materialDoMundo(tinta: Tinta, extra: T.MeshLambertMaterialParameters = {}): T.MeshLambertMaterial {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTinta = tinta;
    s.fragmentShader = `uniform float uTinta;\n${s.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
      float luma = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      diffuseColor.rgb = mix(vec3(luma) * vec3(0.5, 0.58, 0.74), diffuseColor.rgb, uTinta);`);
  };
  return m;
}

type Trio = [number, number, number];
interface Opcoes { giro?: Trio; escala?: Trio }

/** Junta muitas formas em uma malha só, com a cor em cada vértice. */
export class Formas {
  private partes: T.BufferGeometry[] = [];

  por(g: T.BufferGeometry, cor: number, x: number, y: number, z: number, o: Opcoes = {}): this {
    const p = g.index ? g.toNonIndexed() : g;
    p.deleteAttribute('uv');
    p.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...(o.giro ?? [0, 0, 0]))), new T.Vector3(...(o.escala ?? [1, 1, 1]))));
    const n = p.getAttribute('position').count;
    const c = new T.Color(cor);
    const cores = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(cores, i * 3);
    p.setAttribute('color', new T.BufferAttribute(cores, 3));
    this.partes.push(p);
    return this;
  }
  caixa(l: number, a: number, p: number, cor: number, x: number, y: number, z: number, o?: Opcoes & { raio?: number }): this {
    const r = o?.raio ?? Math.min(0.025, Math.min(l, a, p) * 0.3);
    return this.por(r < 0.012 ? new T.BoxGeometry(l, a, p) : new RoundedBoxGeometry(l, a, p, r > 0.035 ? 2 : 1, r), cor, x, y, z, o);
  }
  cilindro(r0: number, r1: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.por(new T.CylinderGeometry(r0, r1, a, r1 > 0.3 ? 40 : r1 > 0.05 ? 18 : 8), cor, x, y, z, o);
  }
  esfera(r: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.por(new T.SphereGeometry(r, r > 0.1 ? 22 : 10, r > 0.1 ? 16 : 8), cor, x, y, z, o);
  }
  capsula(r: number, a: number, cor: number, x: number, y: number, z: number, o?: Opcoes): this {
    return this.por(new T.CapsuleGeometry(r, a, r > 0.1 ? 6 : 3, r > 0.1 ? 18 : 10), cor, x, y, z, o);
  }
  malha(m: T.Material, sombra = true): T.Mesh {
    const g = mergeGeometries(this.partes);
    this.partes.forEach((p) => p.dispose());
    const k = new T.Mesh(g, m);
    k.castShadow = k.receiveShadow = sombra;
    return k;
  }
}

export const brilho = (cor: number, forca: number): T.MeshStandardMaterial =>
  new T.MeshStandardMaterial({ color: 0x000000, emissive: cor, emissiveIntensity: forca });

let mancha: T.Texture | undefined;
/** Halo em volta das luzes. Faz o papel do brilho em tela cheia, que pesa demais em vídeo integrado. */
export function halo(cor: number, tamanho: number, forca: number): T.Sprite {
  if (!mancha) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${((1 - i / 10) ** 2.6).toFixed(4)})`);
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    mancha = new T.CanvasTexture(c);
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: mancha, color: cor, opacity: forca, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  s.scale.setScalar(tamanho);
  s.renderOrder = 4;
  return s;
}
