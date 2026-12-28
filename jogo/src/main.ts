import * as T from 'three';
import { Entrada } from './entrada';
import { Jogo } from './jogo';
import { capitulo, type Progresso } from './regras/noite';
import { Som } from './som';

const el = (id: string) => document.getElementById(id)!;
const tela = el('tela') as HTMLCanvasElement;
const capa = el('capa'), convite = el('convite'), fala = el('fala'), acao = el('acao'), veu = el('veu'), medo = el('medo'), sono = el('sono'), fim = el('fim'), medidor = el('medidor'), noites = el('noites'), proxima = el('proxima');

const CHAVE = 'outself';
function ler(): Progresso | undefined {
  try { const p = JSON.parse(localStorage.getItem(CHAVE) ?? '') as Progresso; return p.noite > 1 && p.seres ? p : undefined; } catch { return undefined; }
}
function guardar(p: Progresso): void { try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* sem espaço ou bloqueado: joga sem gravar */ } }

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
  if (ativa) noites.hidden = true;
  if (ativa) som.ligar(); else if (fim.hidden) som.pausar();
});
const jogo = new Jogo(entrada, som);
const prender = () => void entrada.prender().then((ok) => { if (!ok) convite.textContent = 'O navegador pede um instante. Clique de novo'; });
capa.addEventListener('click', prender);
const SERES = { garca: 1, caracol: 1, gato: 1, mariposa: 1 };
/** Onde cada noite começa, para quem quer ir direto a ela. */
const QUARTA: Progresso = { noite: 4, seres: SERES, partes: ['cachorro', 'macaco', 'guardachuva'], habito: 0, viuObstinado: true, atendeu: true };
const DEPOIS: Progresso = { ...QUARTA, noite: 5, feitas: 4, casa: { regou: true, apagou: true, ourico: 1, partes: ['vaso', 'abajur', 'ima'] } };
const NOITES: Record<string, Progresso | undefined> = { primeira: undefined, segunda: { noite: 2, seres: {} }, terceira: { noite: 3, seres: SERES }, quarta: QUARTA, quinta: DEPOIS,
  sexta: { ...DEPOIS, noite: 6, feitas: 5, conhecidos: ['urso'] },
  setima: { ...DEPOIS, noite: 7, feitas: 6, conhecidos: ['urso', 'peixe', 'girafa', 'polvo'] },
  oitava: { ...DEPOIS, noite: 8, feitas: 7, conhecidos: ['urso', 'peixe', 'girafa', 'polvo', 'coruja', 'baleia'] },
  nona: { ...DEPOIS, noite: 9, feitas: 8, conhecidos: ['urso', 'peixe', 'girafa', 'polvo', 'coruja', 'baleia', 'andorinha'] } };
const ORDINAIS: Record<number, string> = { 5: 'quinta', 6: 'sexta', 7: 'sétima', 8: 'oitava', 9: 'nona' };
/** O fim de cada noite, da quinta em diante: concluída, ou interrompida. */
function fimNovo(): [string, string, string] {
  const { capitulo: c, concluiu, despertos, conhecidos, progresso } = jogo.noite, meio = progresso.meio;
  if (concluiu) return [
    { 5: 'O sábado foi seu', 6: 'Ele largou', 7: 'Três da manhã', 8: 'Ela voou', 9: 'Ele viu você' }[c]!,
    { 5: 'Um dia inteiro também cabe em uma noite.', 6: 'O que ele segurava caiu, e nada quebrou. As paredes já não são só paredes.', 7: despertos.length ? `${despertos.length === 1 ? 'Um vizinho dormiu' : `${despertos.length} vizinhos dormiram`} a noite inteira. A cidade ficou um pouco mais escura, e melhor.` : 'Há gente na sua rua que faz o mesmo gesto a noite toda. As casas continuam lá.', 8: 'Você apontou um lugar, e ela sabia o caminho.', 9: 'Todas as noites levaram a esta. Falta sair por vontade própria. O protótipo termina aqui, por enquanto.' }[c]!,
    c === 9 ? 'Jogar de novo a nona noite' : `Ir para a ${ORDINAIS[c + 1]} noite`];
  const dica = c === 5 ? 'Cada ser pede uma coisa de quem olha: ficar parado, acompanhar, não dar as costas.'
    : c === 6 ? (meio?.partes.includes('soltou') ? 'A parede ainda brilha. O escritório continua dos dois lados dela.' : meio?.partes.length ? `Você reconheceu ${meio.partes.length} de 3 partes dele. O que se aprende não se perde.` : 'Ele tem oito braços, todos ocupados. Observe do que é feito.')
    : c === 7 ? (conhecidos.includes('coruja') ? 'O cordão já alcança mais longe. O telhado mais alto espera.' : 'O cordão cede a cada coisa que você entende.')
    : c === 8 ? (meio?.partes.length ? `Você reconheceu ${meio.partes.length} de 3 partes dela. O que se aprende não se perde.` : 'Alguma coisa bate contra o vento, no telhado mais alto.')
    : 'O lugar continua lá. Cada pedaço pede uma coisa que você já aprendeu.';
  return ['Fim desta noite', dica, 'Viver mais um dia'];
}
const ir = (p?: Progresso) => { fim.hidden = true; jogo.comecar(p?.noite, p?.seres, p); prender(); };
const salvo = ler();
if (salvo) { jogo.comecar(salvo.noite, salvo.seres, salvo); convite.textContent = `Continuar: noite ${capitulo(salvo)}`; }
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-noite]')) b.addEventListener('click', () => ir(NOITES[b.dataset.noite!]));
proxima.addEventListener('click', () => ir(ler() ?? jogo.progresso));

function encerrar(): void {
  const { numero, seres, concluiu, partes, habito, trabalho, daCasa } = jogo.noite, casa = jogo.noite.capitulo === 4, nova = jogo.noite.capitulo >= 5;
  const quantos = Object.values(seres).filter((v) => v === 1).length;
  guardar(jogo.noite.capitulo === 9 && concluiu ? { ...jogo.progresso, noite: 9, feitas: 8 } : jogo.progresso);
  const dela = daCasa.partes?.length ?? 0;
  const [titulo, texto, botao] = nova ? fimNovo() : numero === 1 ? ['Fim da primeira noite', 'Na próxima, a porta do quarto estará aberta.', 'Ir para a segunda noite']
    : casa ? (concluiu ? ['Ela ficou', 'Dormiu ao lado da cama até de manhã.', 'Ir para a quinta noite']
      : dela < 3 ? ['Fim desta noite', dela ? `Você reconheceu ${dela} de 3 partes dela. O que se aprende não se perde.` : 'O que anda pela casa não tem pressa. Observe onde ela para.', 'Viver mais um dia']
      : ['Fim desta noite', !daCasa.regou && !daCasa.apagou ? 'O casco dela está seco, e a cabeça não apaga. Isso só se cuida acordado.' : !daCasa.regou ? 'O casco dela está seco. Isso só se cuida acordado.' : !daCasa.apagou ? 'A cabeça dela não apaga. Isso só se cuida acordado.' : 'Você cuidou da casa. Ela só espera que alguém chegue perto.', 'Viver mais um dia'])
    : concluiu ? ['Alguém atendeu', 'A pergunta fica com você.', 'Ir para a quarta noite']
    : trabalho && habito ? ['Fim desta noite', 'O obstinado continua no cordão. Ele se alimenta do que você faz de dia.', 'Viver mais um dia']
    : quantos < 4 ? ['Fim desta noite', quantos ? `Você entendeu ${quantos} de 4. O que se aprende não se perde.` : 'O que assusta continua lá. Observar de perto, com calma, tira o medo.', 'Viver mais um dia']
    : partes.length === 3 ? ['Fim desta noite', 'Você já sabe flutuar. No alto da rua, um telefone toca.', 'Viver mais um dia']
    : numero === 2 ? ['A rua tem cor', 'O bicho do guarda-chuva é feito de coisas que você já viu.', 'Ir para a terceira noite']
    : ['Fim desta noite', `Você reconheceu ${partes.length} de 3 partes dele. O que se aprende não se perde.`, 'Viver mais um dia'];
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

let textoDaAcao = '';
function painel(): void {
  const { noite } = jogo;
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
let anterior = performance.now(), inicio = anterior, quadros = 0, lentos = 0, primeiro = true, fixa = false;
renderer.setAnimationLoop(() => {
  const agora = performance.now();
  const dt = Math.min((agora - anterior) / 1000, 0.1);
  anterior = agora;
  if (entrada.tocou('medidor')) medidor.hidden = !medidor.hidden;
  if (entrada.ativa || primeiro) jogo.quadro(entrada.ativa ? dt : 0);
  primeiro = false;
  painel();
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
if (import.meta.env.DEV) Object.assign(window, { astral: { jogo, entrada, renderer, fixar: () => { fixa = true; } } });
