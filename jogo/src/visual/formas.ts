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
  /** Várias malhas, uma por trecho de z: o que está fora da vista não é desenhado. */
  blocos(m: T.Material, tamanho: number): T.Group {
    const trechos = new Map<number, T.BufferGeometry[]>();
    for (const p of this.partes) {
      p.computeBoundingBox();
      const b = p.boundingBox!;
      const k = b.max.z - b.min.z > tamanho ? NaN : Math.floor((b.min.z + b.max.z) / 2 / tamanho);
      trechos.set(k, [...(trechos.get(k) ?? []), p]);
    }
    const g = new T.Group();
    for (const partes of trechos.values()) { this.partes = partes; g.add(this.malha(m)); }
    return g;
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

/** Manchas de cor no chão do mundo: x, z, raio e força de cada uma. */
export type Manchas = { value: T.Vector4[] };
/** Como `materialDoMundo`, mas a cor vem de manchas que crescem a partir dos seres entendidos (D-38). A beira que avança brilha. */
export function materialDaRua(manchas: Manchas, tempo: { value: number }, extra: T.MeshLambertMaterialParameters = {}): T.MeshLambertMaterial {
  const m = new T.MeshLambertMaterial({ vertexColors: true, ...extra });
  const n = manchas.value.length;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uManchas: manchas, uTempo: tempo });
    s.vertexShader = `varying vec3 vMundo;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMundo = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = `uniform vec4 uManchas[${n}]; uniform float uTempo; varying vec3 vMundo;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', `#include <color_fragment>
      float cor = 0.0; float beira = 0.0;
      float onda = sin(vMundo.x * 1.3 + vMundo.y * 1.1 + uTempo * 0.5) * 0.45 + sin(vMundo.z * 1.7 - vMundo.y * 0.8 - uTempo * 0.35) * 0.45;
      for (int i = 0; i < ${n}; i++) {
        vec4 q = uManchas[i];
        float d = length(vMundo.xz - q.xy) + onda + vMundo.y * 0.25;
        cor = max(cor, q.w * (1.0 - smoothstep(q.z * 0.72, q.z, d)));
        beira = max(beira, q.w * smoothstep(q.z * 0.62, q.z * 0.86, d) * (1.0 - smoothstep(q.z * 0.86, q.z, d)) * step(0.5, q.z));
      }
      float luma = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
      vec3 cheia = diffuseColor.rgb;
      diffuseColor.rgb = mix(vec3(luma) * vec3(0.36, 0.42, 0.56), cheia, cor);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += cheia * cor * 0.2 + vec3(0.10, 0.30, 0.42) * beira * 0.28;');
  };
  return m;
}

/** Um ser: sombra com contorno frio e forma instável, até a parte ser entendida (D-36). A forma também muda, para não depender só da cor. */
export function materialDoSer(tinta: Tinta, tempo: { value: number }): T.MeshLambertMaterial {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTinta: tinta, uTempo: tempo });
    s.vertexShader = `uniform float uTinta; uniform float uTempo;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      float solto = 1.0 - uTinta;
      transformed += vec3(sin(position.y * 9.0 + uTempo * 2.3), sin(position.x * 8.0 - uTempo * 1.9), sin(position.y * 7.0 + position.x * 5.0 + uTempo * 2.7)) * 0.035 * solto;`);
    s.fragmentShader = `uniform float uTinta;\n${s.fragmentShader}`.replace('#include <opaque_fragment>', `
      float contorno = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);
      vec3 sombra = vec3(0.004, 0.005, 0.010) + vec3(0.07, 0.11, 0.20) * contorno;
      outgoingLight = mix(sombra, outgoingLight + diffuseColor.rgb * 0.22, uTinta) + vec3(0.5, 0.8, 1.0) * contorno * uTinta * (1.0 - uTinta) * 2.0;
      #include <opaque_fragment>`);
  };
  return m;
}
