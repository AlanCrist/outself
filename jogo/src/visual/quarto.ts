import * as T from 'three';
import { COURO, GRAMA, LOUCA, MADEIRA, PEDRA, PELO } from './materias';
import { arbusto, arvore, casa, piquete, poste } from './pecas';
import { CABECA, MOVEIS, PORTA, QUARTO } from '../regras/lugares';
import { brilho, Formas, halo, materialDoMundo, type Tinta } from './formas';
import { Desenho, TRACOS, type NomeDoDesenho } from './desenhos';
import { escultura } from './escultura';
import { materiaEsculpida } from './materia';
import { Pessoa, corpoDormindo } from './pessoa';

export type Hora = 'noite' | 'astral' | 'manha';

export class Quarto {
  readonly cena = new T.Scene();
  readonly tinta: Tinta = { value: 1 };
  /** Onde fica cada lembrança na parede da cama (D-29). */
  private papeis = {} as Record<NomeDoDesenho, Desenho>;
  private gato: T.Mesh;
  private fresta = new T.Group();
  /** O trecho de parede que se atravessa (D-76). */
  private passagem = [halo(0x9fdcff, 2.6, 0), halo(0xd8c0ff, 1.3, 0)];
  private haloDoAdesivo = halo(0xb48aff, 0.9, 0);
  private haloDaFresta = halo(0x9fdcff, 1.9, 0.5);
  readonly dormindo: ReturnType<typeof corpoDormindo>;
  private abajur: T.PointLight;
  private lampada: T.MeshStandardMaterial;
  private monitor: T.MeshStandardMaterial;
  private luzTela: T.PointLight;
  private fora = new T.DirectionalLight(0xffffff, 1);
  private geral = new T.HemisphereLight(0xffffff, 0x000000, 1);
  private poste: T.MeshStandardMaterial;
  private estrelas: T.Points;
  private vulto = new T.Group();
  private cachorro: T.Mesh;
  private poeira: T.Points;
  private numeros: T.CanvasTexture;
  private relogio = document.createElement('canvas');
  private coberta: T.Mesh;
  private bolsa: T.Mesh;
  /** O que só existe na última manhã (D-46). */
  private fim = { viva: new T.Group(), seca: new T.Group(), malaPerto: new T.Group(), malaAlta: new T.Group(), porta: new T.Group(), visita: new Pessoa('colega', { value: 1 }), claro: halo(0xffe8c0, 3.4, 0.7) };
  private haloAbajur = halo(0xffa850, 1.25, 0.6);
  private haloPoste = halo(0xffc878, 2.6, 0.6);

  constructor() {
    const m = materialDoMundo(this.tinta);
    const q = QUARTO, L = q.x1 - q.x0, P = q.z1 - q.z0;
    const k = MOVEIS.criado, e = MOVEIS.mesa, zp = q.z1 - 0.02, ax = e.x + 0.175, ay = 0.93, az = e.z - 0.105;
    // o quarto esculpido só recebe sombra; quem a projeta é uma versão mais grossa, que não se vê
    const feito = materiaEsculpida(this.tinta), sala = escultura('quarto', feito), grossa = escultura('quartoSombra', new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    sala.castShadow = false; grossa.receiveShadow = false;
    this.bolsa = escultura('bolsa', feito); this.coberta = escultura('coberta', feito);
    this.cena.add(sala, grossa, this.bolsa, this.coberta);
    this.montarOFim(feito, zp);

    this.lampada = brilho(0xffc070, 1.4);
    const cupula = new T.Mesh(new T.CylinderGeometry(0.075, 0.14, 0.17, 24, 1, true), this.lampada);
    this.lampada.side = T.DoubleSide;
    cupula.position.set(k.x + 0.08, 0.83, k.z - 0.06);
    this.haloAbajur.position.copy(cupula.position);
    this.cena.add(cupula, this.haloAbajur);
    this.abajur = new T.PointLight(0xffb060, 6, 7, 1.7);
    this.abajur.position.set(k.x + 0.12, 0.98, k.z + 0.06);
    this.abajur.castShadow = true;
    this.abajur.shadow.mapSize.set(512, 512);
    this.abajur.shadow.bias = -0.004;
    this.abajur.shadow.normalBias = 0.03;
    this.monitor = brilho(0x8fc0ff, 0.9);
    const tela = new T.Mesh(new T.PlaneGeometry(0.58, 0.33), this.monitor);
    tela.position.set(e.x - 0.12, 1.135, e.z - 0.107);
    this.luzTela = new T.PointLight(0x86b4ff, 0.9, 2.6, 1.8);
    this.luzTela.position.set(e.x - 0.12, 1.12, e.z + 0.25);
    this.cena.add(this.abajur, tela, this.luzTela);
    // relógio digital
    this.relogio.width = 128; this.relogio.height = 64;
    this.numeros = new T.CanvasTexture(this.relogio);
    const mostrador = new T.Mesh(new T.PlaneGeometry(0.14, 0.065), new T.MeshBasicMaterial({ map: this.numeros, toneMapped: false }));
    mostrador.position.set(k.x - 0.12, 0.578, k.z + 0.1215);
    this.cena.add(mostrador);

    // da quinta noite em diante, a parede ao lado do armário; os quatro sábados dividem o mesmo lugar
    const sabado: [number, number, number, true] = [-0.42, 1.72, 0.04, true];
    const lugar: Record<NomeDoDesenho, [number, number, number, true?]> = { urso: sabado, pato: sabado, raposa: sabado, corvo: sabado, polvo: [-0.3, 1.08, -0.05, true], coruja: [0.24, 1.02, 0.03, true], andorinha: [0.78, 1.06, -0.04, true], voce: [1.22, 1.02, 0.02, true], peixe: [-0.4, 2.33, 0.03, true], girafa: [0.12, 2.35, -0.03, true], baleia: [0.66, 2.33, 0.04, true], espelho: [1.12, 1.7, 0.03, true], corpo: [-1.35, 1.5, 0.03], garca: [-1.88, 1.74, -0.05], caracol: [-2.42, 1.56, 0.04], gato: [-1.9, 1.12, 0.06], mariposa: [-0.82, 1.72, -0.04], vulto: [-2.44, 0.98, -0.05], bicho: [-1.36, 2.12, -0.03], obstinado: [-2.93, 1.44, -0.04], ourico: [-2.46, 2.22, 0.05], tartaruga: [-1.9, 2.4, -0.04] };
    for (const nome of Object.keys(TRACOS) as NomeDoDesenho[]) {
      const d = (this.papeis[nome] = new Desenho(TRACOS[nome])), [x, y, giro, oeste] = lugar[nome];
      if (oeste) { d.malha.position.set(q.x0 + 0.008, y, x); d.malha.rotation.set(0, Math.PI / 2, giro, 'YXZ'); } else { d.malha.position.set(x, y, q.z0 + 0.008); d.malha.rotation.z = giro; }
      this.cena.add(d.malha);
    }
    // a porta entreaberta da segunda noite
    const vao = new T.Mesh(new T.PlaneGeometry(0.07, PORTA.a - 0.04), new T.MeshBasicMaterial({ color: 0xa8e4ff }));
    vao.position.set(PORTA.x - PORTA.l / 2 + 0.02, PORTA.a / 2, zp - 0.04);
    vao.rotation.y = Math.PI;
    this.haloDaFresta.position.set(PORTA.x - PORTA.l / 2, 1.1, zp - 0.15);
    this.fresta.add(vao, this.haloDaFresta);
    this.haloDoAdesivo.position.set(ax, ay, az + 0.06);
    this.passagem.forEach((h) => h.position.set(q.x0 + 0.12, 1.25, 0.35));
    this.cena.add(this.fresta, this.haloDoAdesivo, ...this.passagem);

    this.dormindo = corpoDormindo(this.tinta);
    this.dormindo.grupo.position.set(CABECA.x, CABECA.y, CABECA.z);
    this.cena.add(this.dormindo.grupo);

    // rua, vista pela janela
    const rua = new Formas().de(GRAMA).caixa(60, 0.1, 40, 0x4d6a4a, 0, -0.35, -23, { raio: 0 }).de(PEDRA).caixa(60, 0.12, 5, 0x4a4d58, 0, -0.34, -8.6, { raio: 0 }).caixa(24, 0.16, 0.9, 0x8a8a92, 0, -0.34, -11.15, { raio: 0.02 });
    rua.longe(2); for (const [x, z, l, a, parede, telhado, s] of [[2.4, -16, 5.4, 3, 0xc9826a, 0x6a3a3a, 1], [-5, -17, 4.8, 2.8, 0x7f9a8a, 0x3f4a5a, 2], [9.6, -17, 5, 3, 0xb0a078, 0x4a4a5a, 3]] as const) rua.em(x, -0.3, z, [0, 0, 0], (g) => casa(g, { l, a, p: 4, parede, telhado, semente: s })); rua.longe(1);
    rua.em(-1.1, -0.3, -10.9, [0, 0, 0], (g) => poste(g, 4, 0x35373f, 0.6)); for (const [x, z, r2] of [[-2.2, -13.6, 0.5], [0.1, -13.4, 0.42], [4.9, -13.5, 0.5]] as const) rua.em(x, -0.3, z, [0, x, 0], (g) => arbusto(g, r2, 0x4a7a50, 1)); rua.em(-1.5, -0.3, -19.6, [0, 0, 0], (g) => arvore(g, 3, 1.7, [0x4a7a50, 0x5a8a58], 4));
    for (let i = -8; i < 16; i++) if (i < 3 || i > 5) rua.em(i * 0.42, -0.3, -11.6, [0, 0, 0], (g) => piquete(g, 0.95, 0xe3dccb)); rua.de(MADEIRA); for (const y of [0, 0.4]) rua.caixa(4.6, 0.07, 0.03, 0xd3ccbb, -1.24, y, -11.64, { raio: 0.008 }).caixa(4.3, 0.07, 0.03, 0xd3ccbb, 4.45, y, -11.64, { raio: 0.008 });
    for (const x of [1.15, 2.4]) rua.caixa(0.14, 1.25, 0.14, 0xe3dccb, x, 0.32, -11.6);
    this.cena.add(rua.malha(m, false));
    this.poste = brilho(0xffc878, 2);
    const globo = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), this.poste);
    globo.position.set(-0.5, 3.62, -10.9);
    const acesa = new T.Mesh(new T.PlaneGeometry(1.1, 1), this.poste);
    acesa.position.set(2.4 + 5.4 * 0.32, 1.45, -13.9);
    this.haloPoste.position.copy(globo.position);
    this.cena.add(globo, acesa, this.haloPoste);
    const cao = new Formas(), DOURADO = 0xc98a4a, CLARO = 0xe6c79a;
    cao.em(1.78, -0.28, -11.2, [0, 0, 0], (g) => { g.de(PELO, 0.05).osso([0, 0.24, -0.1], [0, 0.5, 0.06], 0.17, 0.12, DOURADO).esfera(0.1, CLARO, 0, 0.36, 0.1).esfera(0.12, DOURADO, 0, 0.72, 0.1).osso([0, 0.69, 0.16], [0, 0.67, 0.27], 0.065, 0.05, CLARO); for (const d of [-1, 1]) g.osso([d * 0.09, 0.42, 0.08], [d * 0.08, 0.04, 0.14], 0.055, 0.04, DOURADO).esfera(0.05, CLARO, d * 0.08, 0.03, 0.17, { escala: [1, 0.6, 1.3] }).esfera(0.1, DOURADO, d * 0.13, 0.12, -0.06, { escala: [0.7, 1, 1.3] }).osso([d * 0.08, 0.81, 0.08], [d * 0.16, 0.66, 0.1], 0.045, 0.035, 0x7a4a2c); g.osso([0, 0.12, -0.2], [0.18, 0.2, -0.3], 0.04, 0.025, DOURADO).de(LOUCA).esfera(0.026, 0x1a1010, 0, 0.7, 0.32); for (const d of [-1, 1]) g.esfera(0.019, 0x1a1010, d * 0.05, 0.75, 0.205); g.de(COURO).por(new T.TorusGeometry(0.1, 0.014, 6, 20), 0xb83a3a, 0, 0.57, 0.07, { giro: [Math.PI / 2 - 0.2, 0, 0] }); });
    this.cachorro = cao.malha(materialDoMundo(this.tinta, { emissive: 0x3a2410, emissiveIntensity: 0.6 }), false);
    this.cena.add(this.cachorro);
    // o gato do muro (origem do gato-bule)
    const felino = new Formas(), LARANJA = 0xf09a3c, LISTRA = 0xc8702a;
    felino.em(1.78, 0.93, -11.56, [0, 0, 0], (g) => { g.de(PELO, 0.05).osso([-0.16, 0.12, 0], [0.16, 0.13, 0], 0.1, 0.12, LARANJA).esfera(0.1, LARANJA, -0.28, 0.2, 0.07).esfera(0.045, 0xfff0d8, -0.28, 0.17, 0.155).membro([[0.24, 0.12, 0], [0.34, -0.05, 0.05], [0.33, -0.24, 0.06], [0.4, -0.32, 0.06]], (t) => 0.032 - t * 0.008, (t) => (Math.floor(t * 9) % 2 ? LISTRA : LARANJA), 9); for (const d of [-1, 1]) g.osso([-0.28 + d * 0.055, 0.27, 0.07], [-0.28 + d * 0.07, 0.34, 0.07], 0.035, 0.008, LARANJA); g.osso([-0.18, 0.06, 0.06], [-0.25, 0.03, 0.14], 0.04, 0.034, LARANJA); for (let i = 0; i < 4; i++) g.por(new T.TorusGeometry(0.11, 0.014, 6, 20), LISTRA, -0.08 + i * 0.08, 0.125, 0, { giro: [0, Math.PI / 2, 0], escala: [1, 1, 1] }); g.de(LOUCA); for (const d of [-1, 1]) g.esfera(0.016, 0x1a1a10, -0.28 + d * 0.04, 0.22, 0.155); g.esfera(0.012, 0xd86a6a, -0.28, 0.19, 0.195).de(MADEIRA).caixa(0.62, 0.05, 0.22, 0xe3dccb, 0, 0, 0, { raio: 0.01 }); });
    this.gato = felino.malha(materialDoMundo(this.tinta, { emissive: 0x3a2410, emissiveIntensity: 0.6 }), false);
    this.cena.add(this.gato);
    // o mesmo lugar, no astral: um vulto que ainda não se conhece (D-36)
    const sombra = new T.MeshBasicMaterial({ color: 0x04050a });
    this.vulto.add(new Formas().capsula(0.3, 0.5, 0, 0, 0.75, 0, { giro: [Math.PI / 2, 0, 0.5] }).esfera(0.27, 0, 0.12, 1.25, 0.35).capsula(0.07, 0.5, 0, -0.15, 0.3, 0.2).capsula(0.07, 0.5, 0, 0.2, 0.3, 0.25).capsula(0.07, 0.5, 0, -0.1, 0.3, -0.3).cilindro(0.02, 0.45, 0.22, 0, -0.35, 1.5, -0.5).malha(sombra, false));
    for (const d of [-1, 1]) { const o = new T.Mesh(new T.SphereGeometry(0.032, 10, 8), brilho(0xfff0c0, 4)); o.position.set(0.12 + d * 0.09, 1.29, 0.6); this.vulto.add(o); }
    this.vulto.position.set(1.78, -0.3, -11.3);
    this.cena.add(this.vulto);
    const ceu: T.Vector3[] = [];
    for (let i = 0; i < 700; i++) ceu.push(new T.Vector3((Math.random() - 0.5) * 2, Math.random() * 0.9 + 0.05, -Math.random()).normalize().multiplyScalar(80));
    this.estrelas = new T.Points(new T.BufferGeometry().setFromPoints(ceu), new T.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, fog: false }));
    this.cena.add(this.estrelas);
    const po: T.Vector3[] = [];
    for (let i = 0; i < 160; i++) po.push(new T.Vector3(q.x0 + Math.random() * L, Math.random() * 2.6, q.z0 + Math.random() * P));
    this.poeira = new T.Points(new T.BufferGeometry().setFromPoints(po), new T.PointsMaterial({ color: 0xffffff, size: 0.007, transparent: true, opacity: 0.28, depthWrite: false }));
    this.cena.add(this.poeira);

    this.fora.castShadow = true;
    this.fora.shadow.mapSize.set(1024, 1024);
    Object.assign(this.fora.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
    this.fora.shadow.bias = -0.0006;
    this.fora.shadow.normalBias = 0.03;
    this.cena.add(this.fora, this.fora.target, this.geral);
  }

  /** Muda a luz e o que existe em cada momento. */
  preparar(h: Hora, numero = 1, hora?: string, folga = false, atravessa = false): void {
    this.ultimaManha();
    this.atravessa = h === 'astral' && atravessa;
    const astral = h === 'astral', manha = h === 'manha';
    // o quarto já se conhece desde a primeira noite: volta com metade da cor (D-18)
    this.tinta.value = astral ? (numero > 1 ? 0.5 : 0.06) : 1;
    this.fresta.visible = astral && numero > 1;
    this.haloDoAdesivo.material.opacity = 0;
    this.cena.background = new T.Color(manha ? 0xbfdcf0 : astral ? 0x0a0d16 : 0x0b1230);
    this.cena.fog = manha ? null : new T.FogExp2(astral ? 0x0c101a : 0x0b1230, astral ? 0.045 : 0.02);
    this.fora.color.set(manha ? 0xffd9a0 : astral ? 0x7f9cc8 : 0x86a4f0);
    this.fora.intensity = manha ? 9 : astral ? 1.3 : 1.6;
    this.fora.position.set(manha ? 2.6 : 2.4, manha ? 4.6 : 5.2, -9);
    this.fora.target.position.set(manha ? 0 : -0.2, 0, manha ? 0.4 : 0);
    this.geral.color.set(manha ? 0xe8f0ff : astral ? 0x5f7396 : 0x5a72b8);
    this.geral.groundColor.set(manha ? 0xc9b8a4 : astral ? 0x181a22 : 0x4c3838);
    this.geral.intensity = manha ? 2.7 : astral ? 1.5 : 2.1;
    this.abajur.intensity = h === 'noite' ? 6 : 0;
    this.abajur.visible = h === 'noite';
    this.haloAbajur.material.opacity = h === 'noite' ? 0.6 : 0;
    this.haloPoste.material.opacity = manha ? 0 : astral ? 0.14 : 0.6;
    this.lampada.emissiveIntensity = h === 'noite' ? 1.4 : 0;
    this.lampada.color.set(h === 'noite' ? 0 : manha ? 0xe8c890 : 0x3a3f4a);
    this.monitor.emissiveIntensity = h === 'noite' ? 0.9 : manha ? 0.25 : 0.03;
    this.luzTela.visible = h === 'noite';
    this.poste.emissiveIntensity = manha ? 0 : astral ? 0.35 : 2;
    this.poste.color.set(manha ? 0xe8e2d0 : 0);
    this.estrelas.visible = !manha;
    this.cachorro.visible = h === 'noite' && numero !== 2;
    this.gato.visible = h === 'noite' && numero === 2;
    this.vulto.visible = astral;
    this.dormindo.grupo.visible = astral;
    this.coberta.visible = !astral;
    const c = this.relogio.getContext('2d')!;
    c.fillStyle = '#050507'; c.fillRect(0, 0, 128, 64);
    c.fillStyle = astral ? '#8a93a6' : '#ff5a3c'; c.font = 'bold 42px monospace'; c.textAlign = 'center';
    c.fillText(manha ? (hora ?? (folga ? '08:10' : '06:30')) : astral ? '88:88' : hora ?? (numero > 1 ? '22:15' : '23:47'), 64, 47);
    this.numeros.needsUpdate = true;
  }
  /** `quanto` do desenho de hoje já foi feito; os de antes continuam na parede. */
  mural(antes: readonly NomeDoDesenho[], hoje: readonly NomeDoDesenho[], quanto: number): void {
    for (const nome of Object.keys(this.papeis) as NomeDoDesenho[]) this.papeis[nome].mostrar(antes.includes(nome) ? 1 : hoje.includes(nome) ? quanto : 0);
  }
  /** O papel de hoje fica na parede ao lado, e não na da cama? */
  naOutra(nome: NomeDoDesenho): boolean { return Math.abs(this.papeis[nome].malha.rotation.y) > 1; }
  private montarOFim(m: T.Material, zp: number): void {
    const { fim } = this, peca = (g: T.Group, monta: (f: Formas) => void, mat: T.Material = m) => { const f = new Formas(); monta(f); g.add(f.malha(mat)); };
    fim.viva.add(escultura('plantaViva', m)); fim.seca.add(escultura('plantaSeca', m));
    for (const [g, x, y, z, giro] of [[fim.malaPerto, 0.62, 0, 2.95, 0.25], [fim.malaAlta, -2.85, 2.1, 2.3, Math.PI / 2]] as const) { g.add(escultura('mala', m)); if (g === fim.malaAlta) g.add(new Formas().caixa(0.1, 0.15, 0.01, 0xfff4e0, 0.05, 0.36, 0.118).malha(materialDoMundo(this.tinta))); g.position.set(x, y, z); g.rotation.y = giro; }
    // a porta aberta: o lado de fora é só luz
    const luz = new T.Mesh(new T.PlaneGeometry(PORTA.l, PORTA.a), new T.MeshBasicMaterial({ color: 0xfff2d8, toneMapped: false }));
    luz.position.set(PORTA.x, PORTA.a / 2, zp - 0.05); luz.rotation.y = Math.PI;
    const folha = new T.Group(); peca(folha, (f) => f.caixa(0.05, PORTA.a, PORTA.l, 0x9a6845, 0, PORTA.a / 2, -PORTA.l / 2).esfera(0.035, 0xd8b45a, -0.06, 1, -PORTA.l + 0.1)); folha.position.set(PORTA.x + PORTA.l / 2, 0, zp - 0.06); folha.rotation.y = -0.25;
    fim.claro.position.set(PORTA.x, 1.2, zp - 0.3);
    fim.porta.add(luz, folha, fim.claro);
    fim.visita.grupo.position.set(2.3, 0, 1.9);
    this.cena.add(fim.viva, fim.seca, fim.malaPerto, fim.malaAlta, fim.porta, fim.visita.grupo);
    this.ultimaManha();
  }
  /** Sem nada, esconde tudo: a última manhã ainda não chegou. */
  ultimaManha(q?: { cuidar: boolean; reparar: boolean; parar: boolean; tentar: boolean }): void {
    const { fim } = this;
    fim.viva.visible = !!q?.cuidar; fim.seca.visible = !!q && !q.cuidar;
    fim.malaPerto.visible = fim.porta.visible = !!q?.tentar; fim.malaAlta.visible = !!q && !q.tentar;
    fim.visita.grupo.visible = !!q?.reparar;
    this.bolsa.visible = !q?.cuidar;
    this.temVisita = !!q?.reparar;
  }
  private temVisita = false;
  private atravessa = false;
  /** O adesivo brilha para quem já teve a pista dele. */
  lembrar(sim: boolean, t: number): void { this.haloDoAdesivo.material.opacity = sim ? 0.7 + Math.sin(t * 2.4) * 0.25 : 0; }
  arrumada(sim: boolean): void { this.coberta.visible = sim; }
  /** Apaga o abajur aos poucos, ao deitar. */
  apagar(quanto: number): void { this.abajur.intensity = 6 * (1 - quanto); this.haloAbajur.material.opacity = 0.6 * (1 - quanto); this.lampada.emissiveIntensity = 1.4 * (1 - quanto); }
  atualizar(t: number, ritmo: number): void {
    this.dormindo.respirar(t, ritmo);
    this.poeira.position.set(Math.sin(t * 0.1) * 0.1, Math.sin(t * 0.17) * 0.06, Math.cos(t * 0.08) * 0.1);
    this.vulto.rotation.y = Math.sin(t * 0.5) * 0.12;
    if (this.temVisita) this.fim.visita.atualizar(2.3, 1.9, 0.95, 0, 1 / 60);
    this.passagem.forEach((h, i) => { h.material.opacity = this.atravessa ? 0.5 + Math.sin(t * (1.3 + i) + i) * 0.14 : 0; });
  }
}
