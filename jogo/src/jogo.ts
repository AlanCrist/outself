import * as T from 'three';
import type { Entrada } from './entrada';
import { CABECA, PEITO, CABINE, PORTA_DA_RUA, SOLIDOS_DA_RUA, SOLIDOS_DO_ESCRITORIO, SOLIDOS_DO_QUARTO, SOLIDOS_DO_SONHO } from './regras/lugares';
import { flutuar, mover, novoCorpo, rapidez, RITMO } from './regras/movimento';
import { CHEGADA, DURACAO, giroPara, Noite, vendoOCorpo, type Fase, type Progresso } from './regras/noite';
import type { Falante, Som } from './som';
import { Camera } from './visual/camera';
import { halo } from './visual/formas';
import { Cordao } from './visual/cordao';
import { Pessoa } from './visual/pessoa';
import { Quarto } from './visual/quarto';
import { Escritorio } from './visual/escritorio';
import { Rua } from './visual/rua';
import type { NomeDoDesenho } from './visual/desenhos';
import type { NomeDoSer } from './regras/rua';
import { Sonho } from './visual/sonho';

const PASSO = 1 / 60;
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const INICIO: Partial<Record<Fase, { x: number; z: number; giro: number; inclinacao: number }>> = {
  chegada: { x: 0.7, z: 1.5, giro: 0.35, inclinacao: -0.12 },
  sonho: { x: 0, z: 0.4, giro: 0, inclinacao: -0.05 },
  // de costas para a cama: o corpo fica fora da vista até ele se virar
  astral: { x: 0.5, z: 0.7, giro: -0.55, inclinacao: -0.06 },
  trabalho: { x: 1, z: 0.6, giro: -0.45, inclinacao: -0.08 },
  rua: { x: 0, z: 1.2, giro: 0, inclinacao: -0.05 },
  manha: { x: -0.1, z: 0.6, giro: 0.12, inclinacao: -0.1 },
};
const RITMO_DA_FASE: Partial<Record<Fase, number>> = { trabalho: RITMO.cansado, chegada: RITMO.cansado, sonho: RITMO.sonho, astral: RITMO.inseguro, manha: RITMO.descansado };

/** Liga as regras da noite ao desenho e ao som. */
export class Jogo {
  noite = new Noite();
  readonly corpo = novoCorpo({ x: 0, z: 0 });
  readonly olho = new Camera();
  readonly quarto = new Quarto();
  readonly sonho = new Sonho();
  readonly rua = new Rua();
  readonly escritorio = new Escritorio();
  private antes: NomeDoDesenho[] = [];
  private noCordao = new T.Vector3();
  private flutuou = false;
  private fov = 56;
  private pessoas = { trabalho: new Pessoa('trabalho', this.quarto.tinta), luz: new Pessoa('luz', this.quarto.tinta), pijama: new Pessoa('pijama', this.quarto.tinta) };
  private cordao = new Cordao();
  private luzDoEspirito = new T.PointLight(0x6fc4ff, 2.2, 4.5, 1.6);
  private luzDoCorpo = new T.PointLight(0xffb27a, 0, 2.4, 1.6);
  private haloDoEspirito = halo(0x4fa8ff, 2.7, 0.3);
  private haloDaCorda = halo(0xcfe2ff, 0.7, 0.5);
  private fase?: Fase;
  private resto = 0;
  private t = 0;
  private passadas = 0;
  private feito = new Set<string>();
  private partida = { x: 0, z: 0, pos: new T.Vector3(), rot: new T.Quaternion() };
  /** De 0 a 1: a câmera se aproxima do desenho na parede. */
  private foco = 0;
  /** Quanto a tela está coberta, de 0 a 1. */
  veu = 1;

  constructor(private entrada: Entrada, private som: Som) {
    entrada.aoMoverMouse = (dx, dy) => { if (this.noite.controla) this.olho.olhar(dx, dy); };
    this.quarto.cena.add(this.pessoas.pijama.grupo, this.luzDoCorpo);
    this.luzDoCorpo.position.set(CABECA.x + 0.5, 1.5, CABECA.z + 0.2);
    this.entrarNaFase();
  }
  get cena(): T.Scene { return this.noite.lugar === 'sonho' ? this.sonho.cena : this.noite.lugar === 'rua' ? this.rua.cena : this.noite.lugar === 'escritorio' ? this.escritorio.cena : this.quarto.cena; }
  get acao(): { tecla: string; texto: string } | undefined {
    const a = this.noite.alvo(this.corpo, this.olho.giro);
    if (a) return { tecla: 'E', texto: a.acao };
    const r = this.noite.fase === 'rua' ? this.noite.rua : undefined;
    if (r?.flutua) {
      if (this.entrada.flutuando && r.medo > 0.6) return { tecla: '', texto: 'Com medo, os pés não saem do chão' };
      if (!this.flutuou) return { tecla: 'Espaço', texto: 'Segure para flutuar' };
    }
    if (r?.bicho.ativo && !r.bicho.inteiro) {
      const d = Math.hypot(r.bicho.x - this.corpo.x, r.bicho.z - this.corpo.z), observa = this.entrada.observando;
      if (r.bicho.lembrancas.size) return observa && d < 6 ? undefined : d < 6 ? { tecla: 'mouse', texto: 'Segure o botão para mostrar a lembrança' } : { tecla: '', texto: 'Leve a lembrança até ele' };
      if (d < 11 && !observa && r.bicho.sabidas.size < 3) return { tecla: 'mouse', texto: 'Segure o botão para observar, sem chegar perto demais' };
    }
    // só até o primeiro ser: depois, já se sabe
    if (!r?.alvo || r.entendidos) return undefined;
    if (!this.entrada.observando) return { tecla: 'mouse', texto: 'Segure o botão para observar com calma' };
    return r.longe ? { tecla: '', texto: 'O resto só se vê mais de perto' } : undefined;
  }
  get progresso(): Progresso { return this.noite.progresso; }
  private get pessoa(): Pessoa { return ['astral', 'susto', 'rua', 'ligacao', 'puxado', 'volta'].includes(this.fase!) ? this.pessoas.luz : this.fase === 'manha' || this.fase === 'fim' ? this.pessoas.pijama : this.pessoas.trabalho; }

  comecar(numero = 1, seres: Progresso['seres'] = {}, resto: Partial<Progresso> = {}): void {
    this.noite = new Noite(numero, seres, resto);
    this.antes = (Object.keys(seres) as NomeDoSer[]).filter((k) => seres[k]! >= 1);
    if (resto.partes?.length === 3) this.antes.push('bicho');
    if (resto.viuObstinado) this.antes.push('obstinado');
    this.foco = 0;
    this.mural(0);
    this.entrarNaFase();
  }
  private mural(quanto: number): void {
    const primeira = this.noite.numero === 1;
    this.quarto.mural(primeira ? [] : ['corpo', ...this.antes], primeira ? ['corpo'] : this.noite.novos.length ? this.noite.novos : this.antes.length ? [] : ['vulto'], quanto);
  }

  private entrarNaFase(): void {
    const vinha = this.fase;
    const f = (this.fase = this.noite.fase);
    this.feito.clear();
    const i = INICIO[f];
    if (i) {
      Object.assign(this.corpo, { x: i.x, z: i.z, vx: 0, vz: 0, y: 0, vy: 0, base: 0, folego: 1 });
      // quem volta da rua entra pela porta
      if (f === 'astral' && vinha === 'rua') Object.assign(this.corpo, { x: 1.4, z: 2.5 });
      this.olho.giro = i.giro;
      this.olho.inclinacao = i.inclinacao;
      this.pessoa.grupo.rotation.y = i.giro;
    }
    if (f === 'chegada') this.quarto.preparar('noite', this.noite.numero, this.noite.trabalho && CHEGADA[this.noite.trabalho]);
    if (f === 'astral') { this.quarto.preparar('astral', this.noite.numero); this.cordao.reiniciar(); }
    if (f === 'rua') { this.cordao.reiniciar(); this.som.calar(); }
    if (f === 'manha') { this.quarto.preparar('manha', this.noite.numero); this.som.despertador(); }
    if (f === 'lucidez') this.som.toque();
    if (f === 'susto' || f === 'puxado') {
      this.olho.tranco(1);
      this.som.impacto();
      this.partida.x = this.corpo.x;
      this.partida.z = this.corpo.z;
    }
    const astral = this.pessoa === this.pessoas.luz, naRua = this.noite.lugar === 'rua';
    if (astral) this.cena.add(this.pessoas.luz.grupo, this.cordao.malha, this.luzDoEspirito, this.haloDoEspirito, this.haloDaCorda);
    if (naRua) this.haloDaCorda.position.set(PORTA_DA_RUA.x, 1.15, PORTA_DA_RUA.z + 0.2); else this.haloDaCorda.position.set(PEITO.x, PEITO.y, PEITO.z);
    this.cordao.malha.visible = this.luzDoEspirito.visible = this.luzDoCorpo.visible = this.haloDoEspirito.visible = this.haloDaCorda.visible = astral;
    for (const p of Object.values(this.pessoas)) p.grupo.visible = p === this.pessoa;
    if (this.pessoa === this.pessoas.trabalho) this.cena.add(this.pessoas.trabalho.grupo);
  }
  private umaVez(nome: string, quando: boolean, faz: () => void): void { if (quando && !this.feito.has(nome)) { this.feito.add(nome); faz(); } }

  quadro(dt: number): void {
    this.t += dt;
    const { noite, corpo, olho, quarto } = this;
    const alvo = noite.alvo(corpo, olho.giro);
    if (this.entrada.tocou('usar') && alvo) {
      noite.usar(alvo);
      if (alvo.id === 'janela' && noite.fase === 'chegada') this.som.latido(); else if (alvo.fala) this.som.toque();
    }
    if (noite.fase !== this.fase) this.entrarNaFase();
    const cmd = noite.controla ? this.entrada.comando() : { frente: 0, lado: 0 };
    const solidos = noite.lugar === 'sonho' ? SOLIDOS_DO_SONHO : noite.lugar === 'rua' ? SOLIDOS_DA_RUA : noite.lugar === 'escritorio' ? SOLIDOS_DO_ESCRITORIO : SOLIDOS_DO_QUARTO;
    const observando = noite.fase === 'rua' && this.entrada.observando;
    this.resto += dt;
    while (this.resto >= PASSO) {
      this.resto -= PASSO;
      const ritmo = noite.fase === 'rua' ? noite.rua!.ritmo * (observando ? 0.42 : 1) : RITMO_DA_FASE[noite.fase] ?? 1;
      if (noite.fase !== 'susto' && noite.fase !== 'puxado') mover(corpo, cmd, olho.giro, ritmo, noite.fase === 'astral' || noite.fase === 'rua' ? 3.2 : 12, PASSO, solidos);
      if (noite.rua?.flutua && noite.fase === 'rua') {
        const solto = corpo.y > corpo.base + 0.05;
        flutuar(corpo, this.entrada.flutuando, 1 - noite.rua.medo, PASSO, solidos);
        if (!solto && corpo.y > corpo.base + 0.05 && corpo.vy > 0) { this.som.subir(); this.flutuou = true; }
      }
      noite.avancar(PASSO, vendoOCorpo(olho.camera.position, olho.giro, olho.inclinacao), { corpo, rapidez: rapidez(corpo), giro: olho.giro, camera: olho.camera.position, observando });
      if (noite.fase !== this.fase) this.entrarNaFase();
    }
    if (noite.chamado > 0) olho.puxarOlhar(giroPara(olho.camera.position, CABECA), -0.25, noite.chamado * (1 - Math.exp(-dt * 0.9)));
    // a câmera vai para o ombro: sem esta ajuda, o que se observa sairia do centro
    const visto = observando ? noite.rua?.visto : undefined;
    if (visto) olho.puxarOlhar(giroPara(olho.camera.position, visto), olho.inclinacao, 1 - Math.exp(-dt * 3));
    for (const a of noite.rua?.avisos.splice(0) ?? []) {
      if (a.tipo === 'parte') this.som.parte(a.indice);
      else if (a.tipo === 'entendido') this.som.entendido();
      else if (a.tipo === 'fechou') this.som.fechou();
      else if (a.tipo === 'pista') this.som.toque();
      else if (a.tipo === 'lembrou') this.som.lembranca();
      else if (a.tipo === 'inteiro') this.som.entendido();
      else if (a.tipo === 'desculpa') this.som.dizer('obstinado', false);
      else if (a.tipo === 'soltou') this.som.dizer('obstinado', true);
      else { this.som.sobressalto(); olho.tranco(0.7); }
    }
    if (noite.fase === 'astral' || noite.fase === 'rua') olho.tranco(noite.medo > 0.4 ? (noite.medo - 0.3) * 0.5 : 0);

    const p = this.pessoa;
    const v = rapidez(corpo);
    p.atualizar(corpo.x, corpo.z, v > 0.15 ? Math.atan2(-corpo.vx, -corpo.vz) : p.grupo.rotation.y, v, dt, corpo.y, corpo.y > corpo.base + 0.05);
    p.forca.value += (1.05 - noite.medo * 0.75 - p.forca.value) * (1 - Math.exp(-dt * 5));
    if (p.passadas !== this.passadas) { this.passadas = p.passadas; this.som.passo(noite.fase); }
    const perto = olho.atualizar(corpo.x, corpo.z, solidos, dt, corpo.y);
    p.grupo.visible = perto >= 0.75;

    this.foco = noite.desenhando || noite.fase === 'fim' ? Math.min(1, this.foco + dt / 1.4) : 0;
    olho.ombro += ((observando ? 0.95 : 0.42) - olho.ombro) * (1 - Math.exp(-dt * 3.5));
    this.fov += ((observando ? 41 : 56) - this.fov) * (1 - Math.exp(-dt * 3.5));
    if (noite.fase === 'ligacao') this.veu = 0; else this.enquadrar();
    // no alto da rua, o olhar se volta para baixo, para tudo o que ganhou cor
    if (noite.fase === 'ligacao' && noite.tempo > 4.5) olho.puxarOlhar(giroPara(corpo, { x: -1, z: -20 }), -0.3, 1 - Math.exp(-dt * 0.8));
    if (noite.lugar === 'escritorio') this.escritorio.atualizar(this.t, dt, corpo);
    else if (noite.lugar === 'sonho') this.sonho.atualizar(corpo.z, this.t);
    else if (noite.lugar === 'rua') { if (noite.rua) { 
      const r = noite.rua, b = r.bicho;
      this.rua.atualizar(r, corpo, this.cordao.aDistancia(2.4, this.noCordao), noite.fala.startsWith('"'), dt);
      const outros: Falante[] = [];
      if (b.ativo || r.entendidos === 4) outros.push({ id: 'bicho', x: b.x, z: b.z, claro: b.inteiro, peso: 1 - b.partes.size * 0.25 });
      // o telefone do alto da rua toca até alguém atender
      if (b.inteiro && noite.fase === 'rua') outros.push({ id: 'mariposa', x: CABINE.x, z: CABINE.z, claro: true, peso: 1, alcance: 45, chave: 'cabine' });
      this.som.rua(r.seres, { x: corpo.x, z: corpo.z, giro: olho.giro }, this.t, outros);
    } }
    if (noite.fase === 'astral' && noite.rua) { const b = noite.rua.bicho; quarto.lembrar(b.sabidas.has('macaco') && !b.partes.has('macaco') && !b.lembrancas.has('macaco'), this.t); }
    if (noite.lugar === 'quarto') quarto.atualizar(this.t, noite.fase === 'susto' ? 7 : 1.45 + noite.medo * 2);
    if (noite.desenhando || noite.fase === 'fim') {
      this.mural(noite.desenho);
      if (noite.fase !== 'fim') this.umaVez(`risco${Math.floor(noite.desenho * 26)}`, noite.desenho < 1, () => this.som.risco());
    }
    if (this.cordao.malha.visible) {
      const costas = new T.Vector3();
      const tensao = noite.fase === 'susto' || noite.fase === 'puxado' ? suave(0.4, 1.1, noite.tempo) : noite.rua && noite.fase === 'rua' ? Math.max(noite.rua.tensao * 0.7, noite.rua.obstinado.preso ? 0.25 : 0) : noite.chamado * 0.6;
      p.grupo.updateMatrixWorld();
      this.cordao.atualizar(this.haloDaCorda.position, p.costas(costas), tensao, dt);
      this.luzDoEspirito.position.set(corpo.x, corpo.y + 1.2, corpo.z);
      this.luzDoEspirito.intensity = 2.2 * p.forca.value;
      this.haloDoEspirito.position.set(corpo.x, corpo.y + 1.05, corpo.z);
      this.haloDoEspirito.material.opacity = 0.3 * p.forca.value * (p.grupo.visible ? 1 : 0);
      this.luzDoCorpo.intensity = 0.7 + noite.medo * 1.6;
    }
    this.som.atualizar(noite.fase, noite.medo, this.t);
  }

  /** Cenas em que a câmera deixa o ombro, e o véu entre uma cena e outra. */
  private enquadrar(): void {
    const { noite, quarto } = this;
    const { camera } = this.olho;
    const t = noite.tempo;
    let fov = this.fov;
    if (noite.fase === 'deitando') {
      const deitou = t > 0.9;
      quarto.dormindo.grupo.visible = deitou;
      if (deitou) {
        this.pessoa.grupo.visible = false;
        camera.position.set(-0.55 - t * 0.05, 1.62 - t * 0.02, -0.35 - t * 0.04);
        camera.lookAt(-2.35, 0.62, -1.75);
        quarto.apagar(suave(1.8, 3.4, t));
      }
      quarto.arrumada(!deitou);
      this.veu = Math.max(1 - Math.min(1, Math.abs(t - 0.9) / 0.75), suave(3.6, DURACAO.deitando - 0.2, t));
    } else if (noite.fase === 'susto') {
      this.umaVez('guarda', true, () => { this.partida.pos.copy(camera.position); this.partida.rot.copy(camera.quaternion); });
      this.umaVez('puxao', t > 0.75, () => this.som.puxao());
      this.umaVez('batida', t > 3.05, () => this.som.impacto());
      const k = suave(1.1, 3, t) ** 1.6;
      this.corpo.x = T.MathUtils.lerp(this.partida.x, CABECA.x + 0.7, k);
      this.corpo.z = T.MathUtils.lerp(this.partida.z, CABECA.z + 0.1, k);
      const fim = new T.Vector3(CABECA.x + 0.34, CABECA.y + 0.5, CABECA.z + 0.22);
      camera.position.lerpVectors(this.partida.pos, fim, k);
      const olha = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position, new T.Vector3(CABECA.x, CABECA.y, CABECA.z), new T.Vector3(0, 1, 0)));
      const treme = Math.sin(t * 57) * 0.012 * Math.min(1, t * 2);
      camera.quaternion.slerpQuaternions(this.partida.rot, olha, suave(0.2, 1.4, t));
      camera.rotateZ(treme);
      fov = 56 - suave(0, 0.8, t) * 12 + k * 48;
      if (k > 0.45) this.pessoa.grupo.visible = this.cordao.malha.visible = this.haloDoEspirito.visible = false;
      this.veu = suave(2.75, 3.05, t);
    } else if (noite.fase === 'puxado') {
      // o cordão recolhe tudo de uma vez, rua acima
      this.umaVez('guarda', true, () => { this.partida.pos.copy(camera.position); this.partida.rot.copy(camera.quaternion); });
      this.umaVez('puxao', t > 0.4, () => this.som.puxao());
      const k = suave(0.7, 2.8, t) ** 1.7;
      const porta = new T.Vector3(PORTA_DA_RUA.x, 1.4, PORTA_DA_RUA.z - 0.6);
      this.corpo.y *= 1 - k * 0.2;
      this.corpo.x = T.MathUtils.lerp(this.partida.x, porta.x, Math.min(1, k * 1.15));
      this.corpo.z = T.MathUtils.lerp(this.partida.z, porta.z, Math.min(1, k * 1.15));
      camera.position.lerpVectors(this.partida.pos, porta, k);
      camera.position.y += Math.sin(k * Math.PI) * 2.2;
      const olha = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(camera.position, new T.Vector3(porta.x, 1.2, porta.z + 3), new T.Vector3(0, 1, 0)));
      camera.quaternion.slerpQuaternions(this.partida.rot, olha, suave(0.2, 1.2, t));
      camera.rotateZ(Math.sin(t * 57) * 0.012);
      fov = 56 + k * 45;
      this.veu = suave(2.3, 2.75, t);
    } else if (noite.fase === 'saindo') this.veu = suave(1.6, 3.4, t);
    else if (noite.fase === 'volta') this.veu = suave(0.4, 2.2, t);
    else if (noite.fase === 'lucidez') this.veu = suave(3.2, DURACAO.lucidez - 0.3, t);
    else this.veu = 1 - suave(0.2, ['chegada', 'astral', 'rua', 'trabalho'].includes(noite.fase) ? 2.8 : 1.8, noite.fase === 'fim' ? 9 : t);
    if (this.foco > 0) {
      const k = suave(0, 1, this.foco);
      // da segunda noite em diante, a parede inteira
      const [de, para] = noite.numero === 1 ? [new T.Vector3(-1.2, 1.55, -1.3), new T.Vector3(-1.32, 1.46, -2.6)] : [new T.Vector3(-1.5, 1.55, -0.75), new T.Vector3(-1.58, 1.43, -2.6)];
      camera.position.lerp(de, k);
      const olha = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(de, para, new T.Vector3(0, 1, 0)));
      camera.quaternion.slerp(olha, k);
      if (k > 0.35) this.pessoa.grupo.visible = false;
    }
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }
}
