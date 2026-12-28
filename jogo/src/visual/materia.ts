import * as T from 'three';

/** De 0 (desconhecido, cinza) a 1 (cor plena): o mundo ganha cor ao ser descoberto (D-38). */
export type Tinta = { value: number };
/** Manchas de cor no chão do mundo: x, z, raio e força de cada uma. */
export type Manchas = { value: T.Vector4[] };
type Tempo = { value: number };

/** O acabamento esculpido (D-82): cada matéria tem o seu desenho e o seu brilho. A forma traz a cor, a matéria e a sombra dos cantos. */
const LADO = 256;
let grao: T.DataTexture | undefined;
/** Ruídos que se repetem sem emenda: manchas largas, veios de madeira, fios e grão fino. */
function textura(): T.DataTexture {
  if (grao) return grao;
  const d = new Uint8Array(LADO * LADO * 4);
  const canal = (c: number, camadas: readonly (readonly [number, number, number])[], semente: number) => {
    const s = new Float32Array(LADO * LADO); let total = 0;
    camadas.forEach(([nx, ny, peso], q) => {
      let r = semente * 7919 + q * 104729 + 1; const g = Float32Array.from({ length: nx * ny }, () => (r = (r * 16807) % 2147483647) / 2147483647); total += peso;
      const doce = (t: number) => t * t * (3 - 2 * t);
      for (let y = 0; y < LADO; y++) for (let x = 0; x < LADO; x++) { const u = (x / LADO) * nx, v = (y / LADO) * ny, i = Math.floor(u), j = Math.floor(v), a = doce(u - i), b = doce(v - j), p = (m: number, n: number) => g[(m % nx) + (n % ny) * nx]!; s[x + y * LADO]! += peso * ((p(i, j) * (1 - a) + p(i + 1, j) * a) * (1 - b) + (p(i, j + 1) * (1 - a) + p(i + 1, j + 1) * a) * b); }
    });
    for (let i = 0; i < s.length; i++) d[i * 4 + c] = (s[i]! / total) * 255;
  };
  canal(0, [[6, 6, 1], [13, 13, 0.5], [29, 29, 0.25]], 3); canal(1, [[3, 34, 1], [6, 90, 0.8], [2, 9, 0.7]], 5); canal(2, [[44, 5, 1], [90, 9, 0.8]], 7); canal(3, [[128, 128, 1], [64, 64, 0.6]], 11);
  grao = new T.DataTexture(d, LADO, LADO); grao.wrapS = grao.wrapT = T.RepeatWrapping; grao.magFilter = T.LinearFilter; grao.minFilter = T.LinearMipmapLinearFilter; grao.generateMipmaps = true; grao.needsUpdate = true;
  return grao;
}
const ANTES = `
uniform sampler2D uGrao; varying vec3 vL; varying float vM; varying float vA; varying vec3 vNL; float altura = 0.0;
bool eh(float m){ return abs(vM - m) < 0.5; }
vec4 emVolta(float e){ vec3 a = abs(vNL); return texture2D(uGrao, (a.y > a.x && a.y > a.z ? vL.xz : a.x > a.z ? vL.zy : vL.xy) * e); }
`;
const COR = `#include <color_fragment>
  { vec3 c = diffuseColor.rgb; vec4 g = emVolta(eh(4.0) ? 0.9 : vM > 9.5 && vM < 11.5 ? 0.35 : 1.6); c *= 0.9 + 0.2 * g.r;
  if (eh(4.0)) { vec3 a = abs(vNL); vec2 u = a.y > 0.7 ? vL.zx : a.x > a.z ? vL.zy : vL.xy; float v = texture2D(uGrao, (a.y > 0.7 || a.y > max(a.x, a.z) ? u : u.yx) * vec2(0.55, 1.3)).g; c *= 0.62 + 0.76 * v; altura = v * 0.0016; }
  else if (eh(10.0)) { vec4 f = emVolta(1.1); c *= 0.55 + 0.6 * f.b + 0.5 * g.r; c.g *= 0.94 + 0.12 * f.r; altura = f.b * 0.006; }
  else if (eh(11.0)) { vec4 f = emVolta(1.7); c *= 0.62 + 0.5 * f.r + 0.26 * g.g; altura = f.r * 0.004 + f.a * 0.001; }
  else if (vViewPosition.z > 5.0) {}
  else if (eh(1.0)) { vec4 f = emVolta(9.0); c *= 0.9 + 0.2 * f.a; altura = f.a * 0.0009; }
  else if (eh(2.0)) { vec4 f = emVolta(4.5); c *= 0.62 + 0.76 * f.b; altura = f.b * 0.003; }
  else if (eh(12.0)) { vec4 f = emVolta(3.0); c *= 0.78 + 0.44 * f.b; altura = f.b * 0.0016; }
  else if (eh(0.0)) { c = mix(c, c * vec3(1.10, 0.88, 0.82), smoothstep(0.45, 0.7, g.r) * 0.5); }
  else if (eh(5.0)) { c *= 0.95 + 0.1 * emVolta(6.0).a; }
  else if (eh(6.0)) { altura = emVolta(7.0).a * 0.0007; }
  else if (eh(7.0)) { vec4 f = emVolta(3.4); c *= 0.8 + 0.4 * f.r; altura = f.r * 0.002; }
  else if (eh(9.0)) { c *= 0.9 + 0.2 * emVolta(2.6).g; }
  FIM }`;
/** Quanto cada matéria devolve de brilho. */
const BRILHO = 'float specularStrength = eh(3.0) || eh(8.0) ? 1.6 : eh(9.0) ? 1.2 : eh(6.0) ? 0.55 : eh(4.0) ? 0.34 : eh(12.0) ? 0.3 : eh(0.0) ? 0.16 : 0.03;';
const RELEVO = `#include <normal_fragment_maps>
  // as derivadas ficam fora da condição: dentro dela, as beiras ganhariam pontos escuros
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec2 sobe = vec2(dFdx(altura), dFdy(altura));
  if (vViewPosition.z < 4.5 && altura > 0.0) { vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec3 novo = abs(det) * normal - sign(det) * (sobe.x * r1 + sobe.y * r2) * smoothstep(4.5, 2.0, vViewPosition.z); if (dot(novo, novo) > 0.0) normal = normalize(novo); }`;
const LUZ = `
  { vec3 olhar = normalize(vViewPosition); float beira = pow(1.0 - abs(dot(normal, olhar)), 3.0); vec3 ambiente = reflectedLight.indirectDiffuse;
    outgoingLight += ambiente * beira * 0.55;
    // o que brilha reflete um lugar imaginado: claro em cima, escuro embaixo
    if (eh(3.0) || eh(8.0) || eh(9.0)) { vec3 r = inverseTransformDirection(reflect(-olhar, normal), viewMatrix); float ceu = smoothstep(-0.1, 0.9, r.y) * 0.5 + smoothstep(0.93, 0.97, dot(r, normalize(vec3(-0.5, 0.7, -0.45)))) * 1.6; outgoingLight += (ambientLightColor + vec3(0.15)) * ceu * (0.05 + 0.4 * beira) * vA * (eh(8.0) ? 0.35 : eh(9.0) ? 0.6 : 1.0); }
    if (eh(7.0)) outgoingLight += diffuseColor.rgb * ambiente * 0.25; }
  #include <opaque_fragment>`;
/** O que muda de um uso para outro: como a cor chega, e o que se soma no fim. */
interface Jeito { nome: string; uniformes: Record<string, { value: unknown }>; vertice?: string; antesDoVertice?: string; antes: string; fim: string; emite?: string; luz?: string }
function vestir(extra: T.MeshPhongMaterialParameters, j: Jeito): T.MeshPhongMaterial {
  const m = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x8a8a8a, shininess: 26, ...extra });
  m.customProgramCacheKey = () => j.nome;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGrao: { value: textura() } }, j.uniformes);
    s.vertexShader = `attribute float mat; attribute float ao; varying vec3 vL; varying float vM; varying float vA; varying vec3 vNL; ${j.antesDoVertice ?? ''}\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\n vL = position; vM = mat; vA = ao; vNL = normal; ${j.vertice ?? ''}`);
    s.fragmentShader = (j.antes + ANTES + s.fragmentShader).replace('#include <color_fragment>', COR.replace('FIM', j.fim)).replace('#include <specularmap_fragment>', BRILHO).replace('#include <normal_fragment_maps>', RELEVO)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${j.emite ?? ''}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vA; reflectedLight.directDiffuse *= mix(0.6, 1.0, vA);').replace('#include <opaque_fragment>', j.luz ? LUZ.replace('#include <opaque_fragment>', j.luz) : LUZ);
  };
  return m;
}
/** Tudo na mesma medida de cor: corpos e lugares de dentro de casa. */
export function materiaEsculpida(tinta: Tinta, extra: T.MeshPhongMaterialParameters = {}): T.MeshPhongMaterial {
  return vestir(extra, { nome: 'esculpida', uniformes: { uTinta: tinta }, antes: 'uniform float uTinta;', fim: 'float luma = dot(c, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(vec3(luma) * vec3(0.5, 0.58, 0.74), c, uTinta);' });
}
export const materialDoMundo = materiaEsculpida;
/** A cor vem de manchas que crescem a partir dos seres entendidos (D-38). A beira que avança brilha. */
export function materialDaRua(manchas: Manchas, tempo: Tempo, extra: T.MeshPhongMaterialParameters = {}): T.MeshPhongMaterial {
  const n = manchas.value.length;
  return vestir(extra, {
    nome: `rua${n}`, uniformes: { uManchas: manchas, uTempo: tempo }, antesDoVertice: 'varying vec3 vMundo;', vertice: 'vMundo = (modelMatrix * vec4(position, 1.0)).xyz;',
    antes: `uniform vec4 uManchas[${n}]; uniform float uTempo; varying vec3 vMundo; float cor = 0.0; float beira = 0.0; vec3 cheia;`,
    fim: `float onda = sin(vMundo.x * 1.3 + vMundo.y * 1.1 + uTempo * 0.5) * 0.45 + sin(vMundo.z * 1.7 - vMundo.y * 0.8 - uTempo * 0.35) * 0.45;
      for (int i = 0; i < ${n}; i++) { vec4 q = uManchas[i]; if (q.w <= 0.0) continue;
        float d = length(vMundo.xz - q.xy) + onda + vMundo.y * 0.25;
        cor = max(cor, q.w * (1.0 - smoothstep(q.z * 0.72, q.z, d)));
        beira = max(beira, q.w * smoothstep(q.z * 0.62, q.z * 0.86, d) * (1.0 - smoothstep(q.z * 0.86, q.z, d)) * step(0.5, q.z)); }
      cheia = c; diffuseColor.rgb = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.36, 0.42, 0.56), c, cor);`,
    emite: 'totalEmissiveRadiance += cheia * cor * 0.2 * vA + vec3(0.10, 0.30, 0.42) * beira * 0.28;',
  });
}
/** Um ser: sombra com contorno frio e forma instável, até a parte ser entendida (D-36). A forma também muda, para não depender só da cor. */
export function materialDoSer(tinta: Tinta, tempo: Tempo): T.MeshPhongMaterial {
  return vestir({}, {
    nome: 'ser', uniformes: { uTinta: tinta, uTempo: tempo }, antesDoVertice: 'uniform float uTinta; uniform float uTempo;', antes: 'uniform float uTinta;', fim: 'diffuseColor.rgb = c;',
    vertice: 'transformed += vec3(sin(position.y * 9.0 + uTempo * 2.3), sin(position.x * 8.0 - uTempo * 1.9), sin(position.y * 7.0 + position.x * 5.0 + uTempo * 2.7)) * 0.035 * (1.0 - uTinta);',
    luz: `float contorno = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);
      vec3 sombra = vec3(0.004, 0.005, 0.010) + vec3(0.07, 0.11, 0.20) * contorno;
      outgoingLight = mix(sombra, outgoingLight + diffuseColor.rgb * 0.2 * vA, uTinta) + vec3(0.5, 0.8, 1.0) * contorno * uTinta * (1.0 - uTinta) * 2.0;
      #include <opaque_fragment>`,
  });
}
