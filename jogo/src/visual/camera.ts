import * as T from 'three';
import { distanciaLivre, type Caixa } from '../regras/geometria';

/** Terceira pessoa (D-32), um pouco ao lado. Adaptada da câmera do Greedlock: recua devagar, mas se aproxima na hora. */
export class Camera {
  readonly camera = new T.PerspectiveCamera(56, 16 / 9, 0.05, 200);
  giro = 0;
  inclinacao = -0.1;
  /** Quanto a câmera vai para o lado: mais, ao observar, para o corpo não cobrir o que se olha. */
  ombro = 0.42;
  private recuo = 2;
  private abalo = 0;
  private tempo = 0;
  tranco(f: number): void { this.abalo = Math.max(this.abalo, f); }
  olhar(dx: number, dy: number): void {
    this.giro -= dx * 0.0021;
    this.inclinacao = T.MathUtils.clamp(this.inclinacao - dy * 0.0021, -1.05, 0.7);
  }
  /** Gira devagar até um rumo, sem tomar o controle de vez. */
  puxarOlhar(giro: number, inclinacao: number, quanto: number): void {
    const falta = giro - this.giro;
    this.giro += Math.atan2(Math.sin(falta), Math.cos(falta)) * quanto;
    this.inclinacao += (inclinacao - this.inclinacao) * quanto;
  }
  /** Devolve a distância até a cabeça: perto demais, o personagem some. */
  atualizar(x: number, z: number, caixas: readonly Caixa[], dt: number, y = 0): number {
    const e = new T.Euler(this.inclinacao, this.giro, 0, 'YXZ');
    const cabeca = new T.Vector3(x, y + 1.5, z);
    const lado = new T.Vector3(1, 0, 0).applyEuler(e);
    const pivo = cabeca.clone().addScaledVector(lado, distanciaLivre(cabeca, lado, this.ombro, caixas, 0.15));
    const tras = new T.Vector3(0, 0.05, 1).normalize().applyEuler(e);
    const livre = distanciaLivre(pivo, tras, 2.3, caixas, 0.15);
    this.recuo = livre < this.recuo ? livre : this.recuo + (livre - this.recuo) * (1 - Math.exp(-dt * 5));
    this.camera.position.copy(pivo).addScaledVector(tras, this.recuo);
    this.camera.rotation.copy(e);
    if (this.abalo > 0.005) {
      this.tempo += dt;
      const a = this.abalo * this.abalo;
      this.camera.rotation.x += Math.sin(this.tempo * 53) * 0.02 * a;
      this.camera.rotation.z += Math.sin(this.tempo * 37) * 0.035 * a;
      this.abalo *= Math.exp(-dt * 2.5);
    }
    return this.camera.position.distanceTo(cabeca);
  }
}
