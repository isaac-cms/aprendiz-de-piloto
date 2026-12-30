// Conduz uma turma de naves que treinam ao mesmo tempo e anota o progresso.

import { Aprendiz } from './agente.js';
import { criarSorteio, comecarVoo } from './voo.js';

const JANELA = 100; // a taxa olha para os últimos 100 voos
const INTERVALO = 20; // um ponto no gráfico a cada 20 voos

export class Treino {
  constructor({ semente, naves = 24, mundo }) {
    this.sorteio = criarSorteio(semente);
    this.aprendiz = new Aprendiz(this.sorteio);
    this.mundo = mundo;
    this.naves = Array.from({ length: naves }, () => comecarVoo(this.sorteio));
    this.ultimos = [];
    this.pontos = [];
    this.mudancas = [];
  }

  get voos() { return this.aprendiz.voos; }

  /** Pousos nos últimos voos, de 0 a 1, ou null antes do primeiro. */
  get taxa() {
    return this.ultimos.length ? this.ultimos.filter(Boolean).length / this.ultimos.length : null;
  }

  /** Avança uma decisão em todas as naves e devolve as que terminaram agora. */
  passo() {
    const terminadas = [];
    this.naves = this.naves.map((nave) => {
      const nova = this.aprendiz.avancar(nave, this.mundo);
      if (!nova.fim) return nova;
      terminadas.push(nova);
      this.anotar(nova.fim);
      return comecarVoo(this.sorteio);
    });
    return terminadas;
  }

  anotar(fim) {
    this.ultimos.push(fim === 'pouso');
    if (this.ultimos.length > JANELA) this.ultimos.shift();
    if (this.voos % INTERVALO === 0) this.pontos.push({ voos: this.voos, taxa: this.taxa });
  }

  mudarMundo(mudanca) {
    this.mundo = { ...this.mundo, ...mudanca };
    this.aprendiz.estranhar();
    this.mudancas.push(this.voos);
  }
}
