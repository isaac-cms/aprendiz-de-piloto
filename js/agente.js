// O aprendizado: Q-learning com tabela. Ninguém ensina a pilotar; só existe a nota de cada voo.

import { ACOES, comecarVoo, voar } from './voo.js';

// A posição e a velocidade são divididas em faixas. Mais estreitas perto do pouso, onde o erro custa caro.
const FAIXAS = {
  x: [-6, -3.5, -1.8, -0.6, 0.6, 1.8, 3.5, 6],
  y: [0.6, 1.5, 3, 5, 8, 11],
  vx: [-2.4, -1.2, -0.4, 0.4, 1.2, 2.4],
  vy: [-4, -2.8, -1.9, -1.1, -0.3, 0.8],
};
const TAMANHOS = Object.values(FAIXAS).map((cortes) => cortes.length + 1);
export const SITUACOES = TAMANHOS.reduce((total, tamanho) => total * tamanho, 1);

const faixa = (valor, cortes) => {
  let i = 0;
  while (i < cortes.length && valor >= cortes[i]) i += 1;
  return i;
};

export function lerSituacao({ x, y, vx, vy }) {
  let numero = faixa(x, FAIXAS.x);
  numero = numero * TAMANHOS[1] + faixa(y, FAIXAS.y);
  numero = numero * TAMANHOS[2] + faixa(vx, FAIXAS.vx);
  return numero * TAMANHOS[3] + faixa(vy, FAIXAS.vy);
}

/** Quanto a nave parece perto de um bom pouso. Só a mudança entre dois momentos vira nota. */
const promessa = ({ x, y, vx, vy }) => -(Math.abs(x) * 0.6 + y * 0.25 + Math.abs(vx) * 0.5 + Math.max(0, -vy - 1.5) * 0.8);

const VOLTA_DA_EXPERIENCIA = 700;
const DESCONTO = 0.99;
const NOTA_FINAL = { pouso: 20, queda: -10, fora: -15, tempo: -10 };

export function darNota(antes, depois) {
  if (depois.fim) return NOTA_FINAL[depois.fim] - promessa(antes);
  return DESCONTO * promessa(depois) - promessa(antes) - 0.02;
}

export class Aprendiz {
  constructor(sorteio) {
    this.sorteio = sorteio;
    this.valores = new Float32Array(SITUACOES * ACOES.length);
    this.voos = 0;
    this.experiencia = 0; // como `voos`, mas volta atrás quando o mundo muda
  }

  /** No começo tenta quase tudo ao acaso. Com a experiência, arrisca cada vez menos. */
  get curiosidade() { return Math.max(0.02, 0.9 * 0.9985 ** this.experiencia); }

  melhorAcao(situacao) {
    const inicio = situacao * ACOES.length;
    let melhor = 0;
    for (let acao = 1; acao < ACOES.length; acao += 1) {
      if (this.valores[inicio + acao] > this.valores[inicio + melhor]) melhor = acao;
    }
    return melhor;
  }

  escolher(situacao) {
    if (this.sorteio() < this.curiosidade) return Math.floor(this.sorteio() * ACOES.length);
    return this.melhorAcao(situacao);
  }

  aprender(situacao, acao, nota, proxima, acabou) {
    const lugar = situacao * ACOES.length + acao;
    const futuro = acabou ? 0 : this.valores[proxima * ACOES.length + this.melhorAcao(proxima)];
    const ritmo = Math.max(0.05, 0.3 * 0.9995 ** this.experiencia);
    this.valores[lugar] += ritmo * (nota + DESCONTO * futuro - this.valores[lugar]);
  }

  /** O que ela sabe continua valendo, mas ela volta a arriscar mais e a aprender mais rápido. */
  estranhar() {
    this.experiencia = Math.min(this.experiencia, VOLTA_DA_EXPERIENCIA);
  }

  /** Uma decisão de treino. Vários voos podem avançar juntos e usam a mesma memória. */
  avancar(nave, mundo) {
    const situacao = lerSituacao(nave);
    const acao = this.escolher(situacao);
    const nova = voar(nave, acao, mundo);
    this.aprender(situacao, acao, darNota(nave, nova), lerSituacao(nova), Boolean(nova.fim));
    if (nova.fim) {
      this.voos += 1;
      this.experiencia += 1;
    }
    return Object.assign(nova, { acao });
  }

  /** Um voo inteiro de treino. Devolve como terminou. */
  treinar(mundo) {
    let nave = comecarVoo(this.sorteio);
    while (!nave.fim) nave = this.avancar(nave, mundo);
    return nave.fim;
  }
}

/** Mede sem curiosidade e sem aprender, em voos que não fizeram parte do treino. */
export function avaliar(aprendiz, mundo, sorteio, quantidade = 500) {
  const fins = { pouso: 0, queda: 0, fora: 0, tempo: 0 };
  for (let i = 0; i < quantidade; i += 1) {
    let nave = comecarVoo(sorteio);
    while (!nave.fim) nave = voar(nave, aprendiz.melhorAcao(lerSituacao(nave)), mundo);
    fins[nave.fim] += 1;
  }
  return { ...fins, taxa: fins.pouso / quantidade };
}
