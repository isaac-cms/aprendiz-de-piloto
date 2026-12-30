import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Aprendiz, SITUACOES, avaliar, darNota, lerSituacao } from '../js/agente.js';
import { Treino } from '../js/treino.js';
import { MUNDO_PADRAO, comecarVoo, criarSorteio, voar } from '../js/voo.js';

const PARADA = { x: 0, y: 5, vx: 0, vy: 0, passos: 0, fim: null };

test('o mesmo sorteio repete o mesmo voo', () => {
  assert.deepEqual(comecarVoo(criarSorteio(7)), comecarVoo(criarSorteio(7)));
  assert.notDeepEqual(comecarVoo(criarSorteio(7)), comecarVoo(criarSorteio(8)));
});

test('sem motor a nave cai; com motor ela sobe', () => {
  assert.ok(voar(PARADA, 0, MUNDO_PADRAO).vy < 0);
  assert.ok(voar(PARADA, 1, MUNDO_PADRAO).vy > 0);
  assert.ok(voar(PARADA, 2, MUNDO_PADRAO).vx < 0);
  assert.ok(voar(PARADA, 3, MUNDO_PADRAO).vx > 0);
  assert.ok(voar(PARADA, 0, { gravidade: 3, vento: 1 }).vx > 0);
});

test('só conta como pouso se for devagar e na plataforma', () => {
  const perto = { ...PARADA, y: 0.05 };
  assert.equal(voar({ ...perto, vy: -1 }, 0, MUNDO_PADRAO).fim, 'pouso');
  assert.equal(voar({ ...perto, vy: -4 }, 0, MUNDO_PADRAO).fim, 'queda');
  assert.equal(voar({ ...perto, vy: -1, vx: 3 }, 0, MUNDO_PADRAO).fim, 'queda');
  assert.equal(voar({ ...perto, vy: -1, x: 5 }, 0, MUNDO_PADRAO).fim, 'queda');
  assert.equal(voar({ ...PARADA, x: 9.99, vx: 3 }, 0, MUNDO_PADRAO).fim, 'fora');
});

test('pousar vale mais do que qualquer outro fim', () => {
  const nota = (fim) => darNota(PARADA, { ...PARADA, fim });
  for (const fim of ['queda', 'fora', 'tempo']) assert.ok(nota('pouso') > nota(fim));
});

test('toda posição possível cabe na tabela', () => {
  for (const x of [-10, 0, 10]) for (const y of [0, 16]) for (const vx of [-30, 30]) for (const vy of [-30, 30]) {
    const numero = lerSituacao({ x, y, vx, vy });
    assert.ok(Number.isInteger(numero) && numero >= 0 && numero < SITUACOES);
  }
});

test('sem treino a IA não pousa; depois de 4 mil voos, pousa em mais de 85%', () => {
  for (const semente of [11, 12, 13, 14, 15]) {
    const treino = new Treino({ semente, mundo: MUNDO_PADRAO });
    assert.ok(avaliar(new Aprendiz(criarSorteio(1)), MUNDO_PADRAO, criarSorteio(999)).taxa < 0.05);
    while (treino.voos < 4000) treino.passo();
    const { taxa } = avaliar(treino.aprendiz, MUNDO_PADRAO, criarSorteio(999));
    assert.ok(taxa > 0.85, `semente ${semente}: ${taxa}`);
  }
});

test('com vento novo ela piora e se adapta com mais treino', () => {
  const vento = { gravidade: 3, vento: 1 };
  for (const semente of [21, 22, 23]) {
    const treino = new Treino({ semente, mundo: MUNDO_PADRAO });
    while (treino.voos < 4000) treino.passo();
    const antes = avaliar(treino.aprendiz, vento, criarSorteio(999)).taxa;
    treino.mudarMundo(vento);
    while (treino.voos < 8000) treino.passo();
    const depois = avaliar(treino.aprendiz, vento, criarSorteio(999)).taxa;
    assert.ok(depois > antes + 0.1, `${antes} -> ${depois}`);
    assert.equal(treino.mudancas.length, 1);
  }
});

test('a taxa olha só para os últimos 100 voos', () => {
  const treino = new Treino({ semente: 1, mundo: MUNDO_PADRAO });
  assert.equal(treino.taxa, null);
  for (let i = 0; i < 100; i += 1) treino.anotar('queda');
  for (let i = 0; i < 50; i += 1) treino.anotar('pouso');
  assert.equal(treino.taxa, 0.5);
});
