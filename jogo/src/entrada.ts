import type { Comando } from './regras/movimento';

export const TECLAS = { frente: 'KeyW', tras: 'KeyS', esquerda: 'KeyA', direita: 'KeyD', usar: 'KeyE', flutuar: 'Space', observar: 'ShiftLeft', medidor: 'F3' } as const;
type Acao = keyof typeof TECLAS;

/** Teclado e mouse. Adaptado do Greedlock. */
export class Entrada {
  private apertadas = new Set<string>();
  private toques = new Set<string>();
  ativa = false;
  /** O botão do mouse seguro: observar com calma. */
  private botao = false;
  aoMoverMouse: (dx: number, dy: number) => void = () => {};

  constructor(private alvo: HTMLElement, aoMudar: (ativa: boolean) => void) {
    addEventListener('keydown', (e) => {
      if (e.code === TECLAS.medidor || (this.ativa && e.code === TECLAS.flutuar)) e.preventDefault();
      if (e.repeat || (!this.ativa && e.code !== TECLAS.medidor)) return;
      this.apertadas.add(e.code);
      this.toques.add(e.code);
    });
    addEventListener('keyup', (e) => { if (this.ativa && e.code === TECLAS.flutuar) e.preventDefault(); this.apertadas.delete(e.code); });
    addEventListener('blur', () => this.soltar());
    addEventListener('mousemove', (e) => { if (this.ativa) this.aoMoverMouse(e.movementX, e.movementY); });
    addEventListener('mousedown', () => { this.botao = this.ativa; });
    addEventListener('mouseup', (e) => { if (!e.buttons) this.botao = false; });
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => {
      this.ativa = document.pointerLockElement === alvo;
      this.soltar();
      aoMudar(this.ativa);
    });
  }
  /** O navegador recusa prender o mouse logo depois do Esc. */
  async prender(): Promise<boolean> {
    try { await this.alvo.requestPointerLock(); return true; } catch { return false; }
  }
  soltarMouse(): void { document.exitPointerLock(); }
  private soltar(): void { this.apertadas.clear(); this.toques.clear(); this.botao = false; }
  private segura(a: Acao): boolean { return this.apertadas.has(TECLAS[a]); }
  tocou(a: Acao): boolean { return this.toques.delete(TECLAS[a]); }
  get observando(): boolean { return this.botao || this.segura('observar'); }
  get flutuando(): boolean { return this.segura('flutuar'); }
  comando(): Comando {
    return { frente: Number(this.segura('frente')) - Number(this.segura('tras')), lado: Number(this.segura('direita')) - Number(this.segura('esquerda')) };
  }
}
