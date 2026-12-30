import { lerSituacao } from './agente.js';
import { Ceu } from './desenho.js';
import { Grafico } from './grafico.js';
import { Treino } from './treino.js';
import { PASSO, comecarVoo, criarSorteio, voar } from './voo.js';

const pegar = (id) => document.getElementById(id);
const ceu = new Ceu(pegar('ceu'));
const grafico = new Grafico(pegar('grafico'));
const numero = new Intl.NumberFormat('pt-BR');

// Decisões por segundo. Na velocidade real são 10, porque cada decisão vale 0,1 segundo.
const RITMOS = { lento: 1 / PASSO, rapido: 120, turbo: 1500 };
const MAXIMO_POR_QUADRO = 60;
const FRASES = [
  [0.9, 'Ela já pousa quase sempre. Mude o vento e veja o que acontece.'],
  [0.5, 'Ela entendeu a plataforma. Agora está aprendendo a frear.'],
  [0.05, 'Os primeiros pousos apareceram. Ela repete o que deu certo.'],
  [0, 'Esta IA nunca pilotou. Cada foguete é uma tentativa, e todos aprendem juntos.'],
];

let treino;
let disputa = null; // { voce, ia, fimDoAviso }
let pausado = matchMedia('(prefers-reduced-motion: reduce)').matches;
let sobra = 0;
let anteriores = [];

const lerMundo = () => ({ gravidade: Number(pegar('gravidade').value), vento: Number(pegar('vento').value) });

function recomecar() {
  treino = new Treino({ semente: crypto.getRandomValues(new Uint32Array(1))[0], mundo: lerMundo() });
  anteriores = treino.naves;
  ceu.marcas = [];
  sobra = 0;
  mostrarProgresso();
}

function mostrarProgresso() {
  pegar('taxa').textContent = `${Math.round((treino.taxa ?? 0) * 100)}%`;
  pegar('voos').textContent = numero.format(treino.voos);
  if (!disputa) pegar('legenda').textContent = FRASES.find(([minimo]) => (treino.voos < 100 ? 0 : treino.taxa) >= minimo)[1];
  grafico.desenhar(treino);
}

/** Entre duas decisões, a nave aparece no meio do caminho. Assim a velocidade real fica suave. */
function entre(antes, depois, parte) {
  if (!antes || depois.passos <= antes.passos) return depois;
  return { ...depois, x: antes.x + (depois.x - antes.x) * parte, y: antes.y + (depois.y - antes.y) * parte };
}

function avancarTreino(segundos) {
  sobra += segundos * RITMOS[document.querySelector('[name=ritmo]:checked').value];
  const passos = Math.min(MAXIMO_POR_QUADRO, Math.floor(sobra));
  sobra = passos === MAXIMO_POR_QUADRO ? 0 : sobra - passos;
  for (let i = 0; i < passos; i += 1) {
    anteriores = treino.naves;
    for (const nave of treino.passo()) ceu.anotarFim(nave);
  }
  return treino.naves.map((nave, i) => entre(anteriores[i], nave, sobra % 1));
}

/* ---------- Disputa ---------- */

const teclas = new Map([['ArrowUp', 1], ['ArrowLeft', 2], ['ArrowRight', 3], ['w', 1], ['a', 2], ['d', 3]]);
const apertadas = new Set();
const acaoDoJogador = () => [...apertadas].at(-1) ?? 0;
const RESULTADO = { pouso: 'pousou', queda: 'caiu', fora: 'saiu da área', tempo: 'ficou sem tempo' };

function comecarDisputa() {
  const inicio = comecarVoo(criarSorteio(Date.now()));
  // Os dois saem da mesma altura, um de cada lado.
  const ia = { ...inicio, x: 5, vx: 0 };
  const voce = { ...inicio, x: -5, vx: 0 };
  disputa = { ia, voce, antes: { ia, voce }, sobra: 0, espera: 1.6 };
  pegar('jogar').textContent = 'Voltar ao treino';
  const porToque = matchMedia('(pointer: coarse)').matches;
  pegar('toque').hidden = !porToque;
  ceu.margemDoMar = porToque ? 120 : 70; // os botões ficam sobre o mar
  pegar('legenda').textContent = 'Pouse devagar no centro. Use as setas do teclado ou os botões.';
  pegar('placar').textContent = 'Preparar…';
  pegar('ceu').scrollIntoView({ block: 'nearest' });
}

function encerrarDisputa() {
  disputa = null;
  apertadas.clear();
  pegar('placar').textContent = '';
  pegar('toque').hidden = true;
  ceu.margemDoMar = 70;
  pegar('jogar').textContent = 'Jogar contra a IA';
  mostrarProgresso();
}

function avancarDisputa(segundos) {
  if (disputa.espera > 0) {
    disputa.espera -= segundos;
    if (disputa.espera <= 0) pegar('placar').textContent = '';
    return;
  }
  const { mundo, aprendiz } = treino;
  disputa.sobra += segundos / PASSO;
  while (disputa.sobra >= 1) {
    disputa.sobra -= 1;
    const { ia, voce } = disputa;
    disputa.antes = { ia, voce };
    const pilotar = (nave, acao) => (nave.fim ? nave : { ...voar(nave, acao, mundo), acao });
    disputa.ia = pilotar(ia, aprendiz.melhorAcao(lerSituacao(ia)));
    disputa.voce = pilotar(voce, acaoDoJogador());
    for (const quem of ['ia', 'voce']) if (disputa[quem].fim && !disputa.antes[quem].fim) ceu.anotarFim(disputa[quem]);
  }
  if (disputa.ia.fim && disputa.voce.fim && !disputa.acabou) {
    disputa.acabou = true;
    pegar('placar').textContent = `Você ${RESULTADO[disputa.voce.fim]}. A IA ${RESULTADO[disputa.ia.fim]}.`;
    pegar('jogar').textContent = 'Jogar de novo';
  }
}

pegar('jogar').addEventListener('click', () => {
  if (disputa && !disputa.acabou) encerrarDisputa();
  else { apertadas.clear(); comecarDisputa(); }
});
addEventListener('keydown', (evento) => {
  if (!disputa) return;
  if (evento.key === 'Escape') return encerrarDisputa();
  const acao = teclas.get(evento.key);
  if (!acao) return;
  evento.preventDefault();
  apertadas.delete(acao);
  apertadas.add(acao);
});
addEventListener('keyup', ({ key }) => apertadas.delete(teclas.get(key)));
addEventListener('blur', () => apertadas.clear());
document.querySelectorAll('[data-acao]').forEach((botao) => {
  const acao = Number(botao.dataset.acao);
  botao.addEventListener('pointerdown', () => apertadas.add(acao));
  for (const fim of ['pointerup', 'pointercancel', 'pointerleave']) botao.addEventListener(fim, () => apertadas.delete(acao));
});

/* ---------- Controles ---------- */

function mostrarMundo({ vento, gravidade }) {
  const forca = ['nenhum', 'fraco', 'médio', 'forte'][Math.abs(vento) * 2];
  pegar('valor-vento').textContent = vento ? `${forca}, para a ${vento > 0 ? 'direita' : 'esquerda'}` : forca;
  pegar('valor-gravidade').textContent = { 2: 'baixa', 2.5: 'um pouco baixa', 3: 'normal', 3.5: 'um pouco alta', 4: 'alta' }[gravidade];
}
for (const id of ['vento', 'gravidade']) {
  pegar(id).addEventListener('input', () => mostrarMundo(lerMundo()));
  pegar(id).addEventListener('change', () => { treino.mudarMundo(lerMundo()); mostrarProgresso(); });
}

const mostrarPausa = () => { pegar('pausar').textContent = pausado ? 'Continuar' : 'Pausar'; };
pegar('pausar').addEventListener('click', () => { pausado = !pausado; mostrarPausa(); });
pegar('recomecar').addEventListener('click', () => { if (disputa) encerrarDisputa(); recomecar(); });

/* ---------- Início ---------- */

let ultimo = performance.now();
let ultimaTela = 0;
function quadro(agora) {
  requestAnimationFrame(quadro);
  const segundos = Math.min(0.1, (agora - ultimo) / 1000);
  ultimo = agora;

  let naves = treino.naves;
  let jogador = null;
  if (disputa) {
    avancarDisputa(segundos);
    naves = [entre(disputa.antes.ia, disputa.ia, disputa.sobra)];
    jogador = entre(disputa.antes.voce, disputa.voce, disputa.sobra);
  } else if (!pausado) naves = avancarTreino(segundos);

  ceu.desenhar(naves, {
    agora, vento: treino.mundo.vento, jogador, rivais: Boolean(disputa),
    aprendiz: pegar('pensamento').checked ? treino.aprendiz : null,
  });
  if (!disputa && !pausado && agora - ultimaTela > 200) {
    ultimaTela = agora;
    mostrarProgresso();
  }
}

mostrarMundo(lerMundo());
mostrarPausa();
recomecar();
requestAnimationFrame(quadro);
