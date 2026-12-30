// As regras do jogo. A nave precisa tocar a plataforma devagar e quase sem andar de lado.

export const ACOES = ['nada', 'subir', 'esquerda', 'direita'];
export const PASSO = 0.1; // segundos simulados entre duas decisões
export const LARGURA = 20; // o céu vai de -10 a 10 metros
export const ALTURA = 16;
export const PLATAFORMA = 2; // metros para cada lado do centro
export const LIMITE = { queda: 2, lado: 1.2 };
const TEMPO_MAXIMO = 300; // decisões

const FORCA = { subir: 7, lado: 4 };
export const MUNDO_PADRAO = { gravidade: 3, vento: 0 };

/** Sorteio com semente (mulberry32): o mesmo número sempre gera a mesma sequência. */
export function criarSorteio(semente) {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let n = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    n = (n + Math.imul(n ^ (n >>> 7), 61 | n)) ^ n;
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

export function comecarVoo(sorteio) {
  return {
    x: (sorteio() * 2 - 1) * 8,
    y: 12 + sorteio() * 2,
    vx: (sorteio() * 2 - 1) * 2,
    vy: -sorteio(),
    passos: 0,
    fim: null, // 'pouso', 'queda', 'fora' ou 'tempo'
  };
}

export function voar(nave, acao, { gravidade, vento }) {
  const ax = vento + (acao === 3 ? FORCA.lado : 0) - (acao === 2 ? FORCA.lado : 0);
  const ay = (acao === 1 ? FORCA.subir : 0) - gravidade;
  const vx = nave.vx + ax * PASSO;
  const vy = nave.vy + ay * PASSO;
  const nova = { x: nave.x + vx * PASSO, y: nave.y + vy * PASSO, vx, vy, passos: nave.passos + 1, fim: null };

  if (nova.y <= 0) {
    nova.y = 0;
    const suave = -vy <= LIMITE.queda && Math.abs(vx) <= LIMITE.lado;
    nova.fim = suave && Math.abs(nova.x) <= PLATAFORMA ? 'pouso' : 'queda';
  } else if (Math.abs(nova.x) > LARGURA / 2 || nova.y > ALTURA) nova.fim = 'fora';
  else if (nova.passos >= TEMPO_MAXIMO) nova.fim = 'tempo';
  return nova;
}
