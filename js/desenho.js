// Desenha o céu, o mar, a plataforma e as naves. Recebe metros e converte para a tela.

import { ACOES, ALTURA, LARGURA, PLATAFORMA } from './voo.js';
import { lerSituacao } from './agente.js';

const ESPACO_DO_TITULO = 150;
const CORES = { mar: '#0f5c7f', onda: '#2b7da1', tinta: '#12304a', casco: '#ffffff', fogo: '#f2552c', brilho: '#ffb03b', certo: '#1d7f4f' };
const DIRECAO = { subir: [0, -1], esquerda: [-1, 0], direita: [1, 0] };

export class Ceu {
  constructor(tela) {
    this.tela = tela;
    this.ctx = tela.getContext('2d');
    this.marcas = []; // onde os últimos voos terminaram
    this.margemDoMar = 70;
  }

  medir() {
    const { clientWidth: largura, clientHeight: altura } = this.tela;
    const densidade = Math.min(devicePixelRatio, 2);
    if (this.tela.width !== Math.round(largura * densidade) || this.tela.height !== Math.round(altura * densidade)) {
      this.tela.width = Math.round(largura * densidade);
      this.tela.height = Math.round(altura * densidade);
    }
    this.ctx.setTransform(densidade, 0, 0, densidade, 0, 0);
    this.chao = altura - this.margemDoMar;
    this.metro = Math.min(largura / LARGURA, (this.chao - ESPACO_DO_TITULO) / (ALTURA - 1.5));
    this.centro = largura / 2;
    this.largura = largura;
    this.altura = altura;
  }

  ponto({ x, y }) { return [this.centro + x * this.metro, this.chao - y * this.metro]; }

  anotarFim({ x, y, fim }) {
    if (fim === 'pouso' || fim === 'queda') this.marcas.push({ x, y, fim, hora: performance.now() });
    if (this.marcas.length > 60) this.marcas.shift();
  }

  desenhar(naves, { agora, vento, aprendiz, jogador, rivais }) {
    this.medir();
    const { ctx } = this;
    ctx.clearRect(0, 0, this.largura, this.altura);
    if (vento) this.desenharVento(vento, agora);
    if (aprendiz) this.desenharAprendizado(aprendiz);
    this.desenharMar(agora);
    this.desenharMarcas(agora);
    ctx.globalAlpha = rivais ? 1 : 0.85;
    for (const nave of naves) this.desenharNave(nave, CORES.casco, rivais && 'IA');
    ctx.globalAlpha = 1;
    if (jogador) this.desenharNave(jogador, CORES.brilho, 'Você');
  }

  desenharMar(agora) {
    const { ctx, metro } = this;
    ctx.fillStyle = CORES.mar;
    ctx.beginPath();
    ctx.moveTo(0, this.altura);
    for (let x = 0; x <= this.largura + 20; x += 20) ctx.lineTo(x, this.chao + 12 + 4 * Math.sin(x / 46 + agora / 900));
    ctx.lineTo(this.largura + 20, this.altura);
    ctx.fill();
    const largura = PLATAFORMA * 2 * metro;
    ctx.fillStyle = CORES.tinta;
    ctx.beginPath();
    ctx.roundRect(this.centro - largura / 2, this.chao, largura, 16, 5);
    ctx.fill();
    ctx.fillRect(this.centro - largura * 0.32, this.chao + 12, 10, 40);
    ctx.fillRect(this.centro + largura * 0.32 - 10, this.chao + 12, 10, 40);
    ctx.fillStyle = CORES.brilho;
    for (const lado of [-1, 1]) ctx.fillRect(this.centro + lado * (largura / 2 - 14) - 8, this.chao + 4, 16, 5);
  }

  desenharMarcas(agora) {
    const { ctx } = this;
    for (const marca of this.marcas) {
      const idade = (agora - marca.hora) / 900;
      if (idade > 1) continue;
      const [x, y] = this.ponto(marca);
      ctx.globalAlpha = 1 - idade;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = marca.fim === 'pouso' ? CORES.certo : CORES.fogo;
      ctx.beginPath();
      if (marca.fim === 'pouso') { // um certo para pouso, um X para queda
        ctx.moveTo(x - 9, y - 34 - 20 * idade); ctx.lineTo(x - 2, y - 27 - 20 * idade); ctx.lineTo(x + 11, y - 42 - 20 * idade);
      } else {
        ctx.moveTo(x - 8, y - 10); ctx.lineTo(x + 8, y + 6); ctx.moveTo(x + 8, y - 10); ctx.lineTo(x - 8, y + 6);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  desenharVento(vento, agora) {
    const { ctx } = this;
    ctx.strokeStyle = 'rgb(255 255 255 / .8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i += 1) {
      const y = this.chao * (0.25 + (0.68 * i) / 12);
      const volta = this.largura + 160;
      const x = ((((agora / 9) * vento + i * 217) % volta) + volta) % volta - 80;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 46 * vento, y);
      ctx.stroke();
    }
  }

  /** Para uma descida calma em cada ponto do céu, a escolha que a IA acha melhor. */
  desenharAprendizado(aprendiz) {
    const { ctx } = this;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let x = -9; x <= 9; x += 1.5) {
      for (let y = 0.8; y <= 13; y += 1.5) {
        const situacao = lerSituacao({ x, y, vx: 0, vy: -1.5 });
        const inicio = situacao * ACOES.length;
        const conhece = aprendiz.valores.subarray(inicio, inicio + ACOES.length).some((valor) => valor !== 0);
        const [px, py] = this.ponto({ x, y });
        const acao = conhece ? DIRECAO[ACOES[aprendiz.melhorAcao(situacao)]] : null;
        ctx.strokeStyle = CORES.tinta;
        ctx.fillStyle = CORES.tinta;
        ctx.globalAlpha = conhece ? 0.6 : 0.2;
        ctx.beginPath();
        if (acao) {
          const [dx, dy] = acao;
          ctx.moveTo(px - dx * 9, py - dy * 9);
          ctx.lineTo(px + dx * 9, py + dy * 9);
          ctx.lineTo(px + dx * 3 - dy * 6, py + dy * 3 - dx * 6);
          ctx.moveTo(px + dx * 9, py + dy * 9);
          ctx.lineTo(px + dx * 3 + dy * 6, py + dy * 3 + dx * 6);
          ctx.stroke();
        } else {
          ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  desenharNave(nave, casco, nome) {
    const { ctx } = this;
    const [x, y] = this.ponto(nave);
    const t = Math.max(0.62, Math.min(1.15, this.metro / 38)) * (nome ? 1.3 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(t, t);
    ctx.fillStyle = CORES.fogo;
    ctx.beginPath();
    if (nave.acao === 1) { ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(0, 16); }
    if (nave.acao === 2) { ctx.moveTo(9, -24); ctx.lineTo(9, -14); ctx.lineTo(23, -19); }
    if (nave.acao === 3) { ctx.moveTo(-9, -24); ctx.lineTo(-9, -14); ctx.lineTo(-23, -19); }
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = CORES.tinta;
    ctx.fillStyle = CORES.tinta;
    ctx.beginPath();
    ctx.moveTo(-9, -12); ctx.lineTo(-15, 0); ctx.lineTo(-7, -5); ctx.lineTo(7, -5); ctx.lineTo(15, 0); ctx.lineTo(9, -12);
    ctx.fill();
    ctx.fillStyle = casco;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.bezierCurveTo(12, -32, 13, -18, 8, -5);
    ctx.lineTo(-8, -5);
    ctx.bezierCurveTo(-13, -18, -12, -32, 0, -42);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CORES.mar;
    ctx.beginPath();
    ctx.arc(0, -24, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
    if (nome) {
      ctx.font = '600 18px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = CORES.tinta;
      ctx.fillText(nome, x, y - 60 * t);
    }
  }
}
