import * as T from 'three';

const NOS = 34, LADOS = 7, RAIO = 0.013;

/** O cordão que liga o corpo astral ao corpo que dorme (D-11). Uma corda simulada, com pulsos de luz que correm por ela. */
export class Cordao {
  readonly malha: T.Mesh;
  private p = Array.from({ length: NOS }, () => new T.Vector3());
  private a = Array.from({ length: NOS }, () => new T.Vector3());
  /** A corda que se vê: a simulada, sem as quinas. */
  private s = Array.from({ length: NOS }, () => new T.Vector3());
  private posicao: T.BufferAttribute;
  private tempo = { value: 0 };
  private forca = { value: 1 };
  private solta = true;

  constructor() {
    const g = new T.BufferGeometry();
    this.posicao = new T.BufferAttribute(new Float32Array(NOS * LADOS * 3), 3).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position', this.posicao);
    const ao = new Float32Array(NOS * LADOS);
    const indice: number[] = [];
    for (let i = 0; i < NOS; i++) for (let k = 0; k < LADOS; k++) {
      ao[i * LADOS + k] = i / (NOS - 1);
      if (i < NOS - 1) { const b = i * LADOS + k, c = i * LADOS + ((k + 1) % LADOS); indice.push(b, c, b + LADOS, c, c + LADOS, b + LADOS); }
    }
    g.setAttribute('ao', new T.BufferAttribute(ao, 1));
    g.setIndex(indice);
    this.malha = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, side: T.DoubleSide, uniforms: { uTempo: this.tempo, uForca: this.forca },
      vertexShader: 'attribute float ao; varying float vAo; void main(){ vAo = ao; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uTempo; uniform float uForca; varying float vAo;
        void main(){ float pulso = pow(0.5 + 0.5 * sin(vAo * 16.0 - uTempo * 3.4), 6.0);
          gl_FragColor = vec4(mix(vec3(0.30, 0.58, 1.0), vec3(0.85, 0.95, 1.0), pulso) * (0.95 + pulso * 1.6) * uForca, 0.92);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.malha.frustumCulled = false;
    this.malha.renderOrder = 7;
  }
  reiniciar(): void { this.solta = true; }

  /** O ponto do cordão a uma distância de quem joga. */
  aDistancia(d: number, alvo: T.Vector3): T.Vector3 {
    let i = NOS - 1;
    for (let soma = 0; i > 0 && soma < d; i--) soma += this.s[i]!.distanceTo(this.s[i - 1]!);
    // entre dois nós, o mais perto da distância pedida
    const a = this.s[Math.min(NOS - 1, i + 1)]!, b = this.s[i]!, ate = a.distanceTo(this.s[NOS - 1]!), passo = a.distanceTo(b) || 1;
    return alvo.lerpVectors(a, b, Math.min(1, Math.max(0, (d - ate) / passo)));
  }

  /** `tensao` de 0 (frouxo) a 1 (esticado, puxando). */
  atualizar(de: T.Vector3, ate: T.Vector3, tensao: number, dt: number): void {
    this.tempo.value += dt * (1 + tensao * 3);
    this.forca.value = 0.8 + tensao * 1.2;
    const { p, a } = this;
    if (this.solta) {
      p.forEach((v, i) => { v.lerpVectors(de, ate, i / (NOS - 1)); v.y -= Math.sin((i / (NOS - 1)) * Math.PI) * 0.35; });
      a.forEach((v, i) => v.copy(p[i]!));
      this.solta = false;
    }
    const reta = de.distanceTo(ate);
    const passo = (reta * (1 + (1 - tensao) * 0.1) + (1 - tensao) * 0.4) / (NOS - 1);
    const h = Math.min(dt, 1 / 30);
    const t = this.tempo.value;
    const d = new T.Vector3();
    for (let i = 1; i < NOS - 1; i++) {
      const v = p[i]!, u = a[i]!;
      d.subVectors(v, u).multiplyScalar(0.965);
      u.copy(v);
      v.add(d);
      v.y -= (1 - tensao) * 1.5 * h * h;
      v.x += Math.sin(t * 0.8 + i * 0.55) * 0.05 * h * h * 10;
      v.z += Math.cos(t * 0.6 + i * 0.4) * 0.05 * h * h * 10;
    }
    for (let n = 0; n < 14; n++) {
      p[0]!.copy(de);
      p[NOS - 1]!.copy(ate);
      for (let i = 0; i < NOS - 1; i++) {
        const v = p[i]!, w = p[i + 1]!;
        d.subVectors(w, v);
        const k = (d.length() - passo) / (d.length() || 1) / 2;
        if (i > 0) v.addScaledVector(d, k);
        if (i < NOS - 2) w.addScaledVector(d, -k);
      }
      for (const v of p) v.y = Math.max(0.05, v.y);
    }
    p[0]!.copy(de);
    p[NOS - 1]!.copy(ate);
    const { s } = this;
    s.forEach((v, i) => v.copy(p[i]!));
    for (let n = 0; n < 6; n++) for (let i = 1; i < NOS - 1; i++) { d.addVectors(s[i - 1]!, s[i + 1]!).multiplyScalar(0.5); s[i]!.lerp(d, 0.5); }
    const eixo = new T.Vector3(), l = new T.Vector3(), c = new T.Vector3(), alto = new T.Vector3(0, 1, 0.01);
    for (let i = 0; i < NOS; i++) {
      eixo.subVectors(s[Math.min(NOS - 1, i + 1)]!, s[Math.max(0, i - 1)]!).normalize();
      l.crossVectors(eixo, alto).normalize();
      c.crossVectors(l, eixo);
      const r = RAIO * (1 + 0.35 * Math.sin((i / (NOS - 1)) * 16 - t * 3.4));
      for (let k = 0; k < LADOS; k++) {
        const g = (k / LADOS) * Math.PI * 2;
        d.copy(s[i]!).addScaledVector(l, Math.cos(g) * r).addScaledVector(c, Math.sin(g) * r);
        this.posicao.setXYZ(i * LADOS + k, d.x, d.y, d.z);
      }
    }
    this.posicao.needsUpdate = true;
  }
}
