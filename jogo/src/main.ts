import * as T from 'three';
import { Entrada } from './entrada';
import { Jogo } from './jogo';
import { carregarEsculturas } from './visual/escultura';
import { nomeDoDia, type Noite, type Progresso } from './regras/noite';
import { Som } from './som';

const el = (id: string) => document.getElementById(id)!;
const tela = el('tela') as HTMLCanvasElement;
const capa = el('capa'), convite = el('convite'), fala = el('fala'), acao = el('acao'), veu = el('veu'), medo = el('medo'), sono = el('sono'), fim = el('fim'), medidor = el('medidor'), dias = el('dias'), recomecar = el('recomecar') as HTMLButtonElement, proxima = el('proxima');

const CHAVE = 'outself';
function ler(): Progresso | undefined {
  try { const p = JSON.parse(localStorage.getItem(CHAVE) ?? '') as Progresso; return p.noite > 1 && p.seres ? p : undefined; } catch { return undefined; }
}
/** Visita a uma noite, só no ambiente de construção (`?noite=10`): não grava nada na história. */
const VISITA = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('noite')) || 0 : 0;
function guardar(p: Progresso): void { if (VISITA) { visita = p; return; } try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* sem espaço ou bloqueado: joga sem gravar */ } }

let visita: Progresso | undefined;

const renderer = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
// refeitas a cada três quadros: o quarto quase não se mexe
renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const som = new Som();
const entrada = new Entrada(tela, (ativa) => {
  capa.classList.toggle('oculta', ativa || !fim.hidden);
  convite.textContent = 'Pausado. Clique para continuar';
  if (ativa) recomecar.hidden = true;
  if (ativa) som.ligar(); else if (fim.hidden) som.pausar();
});
await carregarEsculturas();
const jogo = new Jogo(entrada, som);
const prender = () => void entrada.prender().then((ok) => { if (ok) return; capa.classList.remove('oculta'); convite.textContent = 'O navegador pede um instante. Clique de novo'; });
capa.addEventListener('click', prender);
/** Uma história inventada, para a visita a uma noite. */
function atalho(n: number): Progresso | undefined {
  if (n < 2) return undefined;
  const conhecidos = [[], [], [], [], [], ['urso'], ['peixe', 'girafa', 'polvo'], ['coruja', 'baleia'], ['andorinha'], ['espelho']].slice(0, n).flat();
  return { noite: n, seres: n > 2 ? { garca: 1, caracol: 1, gato: 1, mariposa: 1 } : {}, ...(n > 3 && { partes: ['cachorro', 'macaco', 'guardachuva'], habito: 0, viuObstinado: true, atendeu: true }), ...(n > 4 && { feitas: Math.min(10, n) - 1, conhecidos, casa: { regou: true, apagou: true, ourico: 1, partes: ['vaso', 'abajur', 'ima'] } }) };
}
/** O fim de cada noite, da quinta em diante: concluída, ou interrompida. */
function fimNovo(): [string, string, string] {
  const { capitulo: c, concluiu, despertos, conhecidos, progresso } = jogo.noite, meio = progresso.meio;
  if (concluiu) return [
    { 5: 'O sábado foi seu', 6: 'Ele largou', 7: 'Três da manhã', 8: 'Ela voou', 9: 'Ele viu você', 10: 'Outself' }[c]!,
    { 5: 'Um dia inteiro também cabe em uma noite.', 6: 'O que ele segurava caiu, e nada quebrou. As paredes já não são só paredes.', 7: despertos.length ? `${despertos.length === 1 ? 'Um vizinho dormiu' : `${despertos.length} vizinhos dormiram`} a noite inteira. A cidade ficou um pouco mais escura, e melhor.` : 'Há gente na sua rua que faz o mesmo gesto a noite toda. As casas continuam lá.', 8: 'Você apontou um lugar, e ela sabia o caminho.', 9: 'Todas as noites levaram a esta. Falta sair por vontade própria.', 10: `Lá fora, é uma ${nomeDoDia(jogo.noite.data + 1).toLowerCase()} como as outras. O que você faz com ela?` }[c]!,
    c === 10 ? 'Começar uma nova história' : 'Continuar'];
  if (c === 10) return ['Uma noite comum', 'Você tentou sair, e o corpo só queria dormir. Para sair por vontade própria, é preciso chegar descansado à cama.', 'Continuar'];
  const dica = c === 5 ? 'Cada ser pede uma coisa de quem olha: ficar parado, acompanhar, não dar as costas.'
    : c === 6 ? (meio?.partes.includes('soltou') ? 'A parede ainda brilha. O escritório continua dos dois lados dela.' : meio?.partes.length ? `Você reconheceu ${meio.partes.length} de 3 partes dele. O que se aprende não se perde.` : 'Ele tem oito braços, todos ocupados. Observe do que é feito.')
    : c === 7 ? (conhecidos.includes('coruja') ? 'O cordão já alcança mais longe. O telhado mais alto espera.' : 'O cordão cede a cada coisa que você entende.')
    : c === 8 ? (meio?.partes.length ? `Você reconheceu ${meio.partes.length} de 3 partes dela. O que se aprende não se perde.` : 'Alguma coisa bate contra o vento, no telhado mais alto.')
    : 'O lugar continua lá. Cada pedaço pede uma coisa que você já aprendeu.';
  return ['Fim desta noite', dica, 'Continuar'];
}
/** A história só anda para a frente: não há como voltar a uma noite nem a uma escolha. */
const ir = (p?: Progresso) => { fim.hidden = true; document.body.classList.remove('final'); jogo.comecar(p?.noite, p?.seres, p); prender(); };
const salvo = VISITA ? atalho(VISITA) : ler();
if (salvo) { jogo.comecar(salvo.noite, salvo.seres, salvo); convite.textContent = VISITA ? `Visitar a noite ${VISITA}` : salvo.terminou ? 'Voltar à última manhã' : `Continuar: ${nomeDoDia(jogo.noite.data).toLowerCase()}`; }
recomecar.hidden = !salvo || !!VISITA;
let certeza = false;
recomecar.addEventListener('click', () => {
  if (!certeza) { certeza = true; recomecar.classList.add('certeza'); recomecar.textContent = 'Apagar a história atual? Clique de novo'; return; }
  apagar(); ir();
});
const apagar = () => { visita = undefined; try { localStorage.removeItem(CHAVE); } catch { /* nada a apagar */ } };
proxima.addEventListener('click', () => { if (jogo.noite.progresso.terminou) { apagar(); ir(); } else ir(visita ?? ler() ?? jogo.progresso); });

function encerrar(): void {
  const { numero, seres, concluiu, partes, habito, trabalho, daCasa } = jogo.noite, casa = jogo.noite.capitulo === 4, nova = jogo.noite.capitulo >= 5;
  const quantos = Object.values(seres).filter((v) => v === 1).length;
  guardar(jogo.progresso);
  document.body.classList.toggle('final', jogo.branco);
  const dela = daCasa.partes?.length ?? 0;
  const [titulo, texto, botao] = nova ? fimNovo() : numero === 1 ? ['Fim da primeira noite', 'Na próxima, a porta do quarto estará aberta.', 'Continuar']
    : casa ? (concluiu ? ['Ela ficou', 'Dormiu ao lado da cama até de manhã.', 'Continuar']
      : dela < 3 ? ['Fim desta noite', dela ? `Você reconheceu ${dela} de 3 partes dela. O que se aprende não se perde.` : 'O que anda pela casa não tem pressa. Observe onde ela para.', 'Continuar']
      : ['Fim desta noite', !daCasa.regou && !daCasa.apagou ? 'O casco dela está seco, e a cabeça não apaga. Isso só se cuida acordado.' : !daCasa.regou ? 'O casco dela está seco. Isso só se cuida acordado.' : !daCasa.apagou ? 'A cabeça dela não apaga. Isso só se cuida acordado.' : 'Você cuidou da casa. Ela só espera que alguém chegue perto.', 'Continuar'])
    : concluiu ? ['Alguém atendeu', 'A pergunta fica com você.', 'Continuar']
    : trabalho && habito ? ['Fim desta noite', 'O obstinado continua no cordão. Ele se alimenta do que você faz de dia.', 'Continuar']
    : quantos < 4 ? ['Fim desta noite', quantos ? `Você entendeu ${quantos} de 4. O que se aprende não se perde.` : 'O que assusta continua lá. Observar de perto, com calma, tira o medo.', 'Continuar']
    : partes.length === 3 ? ['Fim desta noite', 'Você já sabe flutuar. No alto da rua, um telefone toca.', 'Continuar']
    : numero === 2 ? ['A rua tem cor', 'O bicho do guarda-chuva é feito de coisas que você já viu.', 'Continuar']
    : ['Fim desta noite', `Você reconheceu ${partes.length} de 3 partes dele. O que se aprende não se perde.`, 'Continuar'];
  el('fim-titulo').textContent = titulo!;
  el('fim-texto').textContent = texto!;
  proxima.textContent = botao!;
  fim.hidden = false;
  entrada.soltarMouse();
}

/** Em placas fracas, baixa a resolução antes de deixar o jogo lento. */
const ESCALAS = [1, 0.8, 0.62];
let escala = 0;
function ajustar(): void {
  const r = Math.min(devicePixelRatio, 1) * ESCALAS[escala]!;
  renderer.setPixelRatio(r);
  renderer.setSize(innerWidth, innerHeight, false);
  jogo.olho.camera.aspect = innerWidth / innerHeight;
  jogo.olho.camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

let textoDaAcao = '', gravada: Noite | undefined, marca = 0, acordou = false;
/** Cada escolha do dia é gravada na hora, e a noite, ao acordar. Fechar a página não a desfaz. */
function gravar(): void {
  const { noite } = jogo;
  if (gravada !== noite) { gravada = noite; marca = noite.marca; acordou = false; }
  if (noite.marca !== marca && noite.numero > 1 && !acordou) { marca = noite.marca; guardar(noite.agora); }
  if (!acordou && (noite.fase === 'manha' || (noite.fase === 'final' && noite.tempo > 0))) { acordou = true; guardar(noite.progresso); }
}
function painel(): void {
  const { noite } = jogo;
  gravar();
  if (dias.hidden !== (noite.fase !== 'dias')) {
    dias.hidden = noite.fase !== 'dias';
    if (!dias.hidden) dias.innerHTML = noite.passaram.map((d, i) => `<span style="animation-delay:${0.3 + i * 0.9}s">${d}</span>`).join('') + `<small style="animation-delay:${0.6 + noite.passaram.length * 0.9}s">${noite.passaram.length > 1 ? 'Noites comuns.' : 'Uma noite comum.'} O corpo dormiu, e você também.</small>`;
  }
  veu.style.background = jogo.branco ? '#fff4de' : '';
  if (fala.textContent !== noite.fala && noite.fala) fala.textContent = noite.fala;
  fala.classList.toggle('visivel', !!noite.fala && entrada.ativa);
  const a = entrada.ativa ? jogo.acao : undefined;
  const html = a ? (a.tecla && `<kbd>${a.tecla}</kbd>`) + a.texto : '';
  if (html !== textoDaAcao) { textoDaAcao = html; acao.innerHTML = html; }
  veu.style.opacity = jogo.veu.toFixed(3);
  medo.style.opacity = (noite.medo * 0.95).toFixed(3);
  sono.style.opacity = (jogo.clarear * 0.8).toFixed(3);
  if (noite.fase === 'fim' && fim.hidden && entrada.ativa) encerrar();
}

let cenaAnterior: T.Scene | undefined, total = 0;
/** O que a placa de vídeo já sabe desenhar. Cada fase muda as luzes, e isso pede programas novos: eles se preparam com o jogo parado, em vez de travar o primeiro quadro. */
const prontas = new Set<string>();
const esperas: [string, number][] = [];
let preparando = 0, fechado = false;
function preparar(cena: T.Scene, chave: string): void {
  prontas.add(chave);
  const vez = (preparando = performance.now()), pronto = () => { if (preparando === vez) { preparando = 0; esperas.push([jogo.noite.fase, Math.round(performance.now() - vez)]); } };
  // em um lugar novo, o véu cobre a espera; no mesmo lugar, a última imagem fica
  fechado = cena !== cenaAnterior;
  renderer.compileAsync(cena, jogo.olho.camera).then(pronto, pronto);
  setTimeout(pronto, 6000);
}
let anterior = performance.now(), inicio = anterior, quadros = 0, lentos = 0, primeiro = true, fixa = false;
renderer.setAnimationLoop(() => {
  const agora = performance.now();
  const dt = Math.min((agora - anterior) / 1000, 0.1);
  anterior = agora;
  if (preparando) { if (fechado) veu.style.opacity = '1'; inicio = agora; quadros = 0; return; }
  if (entrada.tocou('medidor')) medidor.hidden = !medidor.hidden;
  if (entrada.ativa || primeiro) jogo.quadro(entrada.ativa ? dt : 0);
  primeiro = false;
  painel();
  const chave = jogo.cena.uuid + jogo.noite.fase;
  if (!prontas.has(chave)) { preparar(jogo.cena, chave); if (fechado) veu.style.opacity = '1'; return; }
  if (cenaAnterior !== jogo.cena || total++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
  cenaAnterior = jogo.cena;
  renderer.render(jogo.cena, jogo.olho.camera);
  quadros++;
  if (!entrada.ativa) { inicio = agora; quadros = 0; }
  if (agora - inicio > 2000) {
    const fps = (quadros * 1000) / (agora - inicio);
    lentos = fps < 45 ? lentos + 1 : 0;
    if (!fixa && lentos >= 2 && escala < ESCALAS.length - 1) { escala++; lentos = 0; ajustar(); }
    medidor.textContent = `${Math.round(fps)} quadros/s, resolução ${Math.round(ESCALAS[escala]! * 100)}%`;
    quadros = 0;
    inicio = agora;
  }
});

// acesso dos testes automáticos: não entra na versão publicada
if (import.meta.env.DEV) Object.assign(window, { astral: { jogo, entrada, renderer, esperas, fixar: () => { fixa = true; } } });
