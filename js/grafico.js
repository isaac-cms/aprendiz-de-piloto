// Gráfico de linha em SVG: uma série, um eixo e o valor exato ao passar o mouse.

const NS = 'http://www.w3.org/2000/svg';
const MARGEM = { topo: 10, direita: 14, base: 28, esquerda: 48 };
const numero = new Intl.NumberFormat('pt-BR');

function criar(tipo, atributos, texto) {
  const elemento = document.createElementNS(NS, tipo);
  for (const [nome, valor] of Object.entries(atributos)) elemento.setAttribute(nome, valor);
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

/** Arredonda o fim do eixo para 500, 1.000, 2.000, 5.000, 10.000… */
export function fimDoEixo(voos) {
  let potencia = 100;
  for (;;) {
    for (const n of [5, 10, 20]) if (voos <= n * potencia) return n * potencia;
    potencia *= 10;
  }
}

export class Grafico {
  constructor(lugar) {
    this.lugar = lugar;
    this.svg = criar('svg', { role: 'img' });
    this.dica = Object.assign(document.createElement('p'), { className: 'dica', hidden: true });
    lugar.append(this.svg, this.dica);
    lugar.addEventListener('pointermove', (evento) => { this.mouse = evento.clientX - lugar.getBoundingClientRect().left; this.apontar(); });
    lugar.addEventListener('pointerleave', () => { this.mouse = null; this.apontar(); });
  }

  desenhar({ pontos, mudancas, voos }) {
    const { clientWidth: largura, clientHeight: altura } = this.lugar;
    const fim = fimDoEixo(voos);
    const x = (valor) => MARGEM.esquerda + (valor / fim) * (largura - MARGEM.esquerda - MARGEM.direita);
    const y = (valor) => altura - MARGEM.base - valor * (altura - MARGEM.topo - MARGEM.base);
    // Um ponto por pixel basta. O treino longo não deixa o desenho pesado.
    const salto = Math.ceil(pontos.length / largura) || 1;
    this.visiveis = pontos.filter((_, i) => i % salto === 0 || i === pontos.length - 1).map((ponto) => ({ ...ponto, px: x(ponto.voos), py: y(ponto.taxa) }));

    const partes = [];
    for (const valor of [0, 0.5, 1]) {
      partes.push(criar('line', { x1: MARGEM.esquerda, x2: largura - MARGEM.direita, y1: y(valor), y2: y(valor), stroke: '#c9d8e4' }));
      partes.push(criar('text', { x: MARGEM.esquerda - 8, y: y(valor) + 5, 'text-anchor': 'end', fill: '#47617a', 'font-size': 14 }, `${valor * 100}%`));
    }
    for (const valor of [0, fim / 2, fim]) {
      const lado = valor === fim ? 'end' : valor ? 'middle' : 'start';
      partes.push(criar('text', { x: x(valor), y: altura - 6, 'text-anchor': lado, fill: '#47617a', 'font-size': 14 }, valor === fim ? `${numero.format(valor)} voos` : numero.format(valor)));
    }
    for (const valor of mudancas) {
      partes.push(criar('line', { x1: x(valor), x2: x(valor), y1: y(1), y2: y(0), stroke: '#47617a', 'stroke-dasharray': '4 4' }));
    }
    if (mudancas.length) {
      const px = x(mudancas.at(-1));
      const cabe = px < largura - 130;
      partes.push(criar('text', { x: px + (cabe ? 6 : -6), y: y(0) - 8, 'text-anchor': cabe ? 'start' : 'end', fill: '#12304a', 'font-size': 14 }, 'o mundo mudou'));
    }
    partes.push(criar('polyline', { points: this.visiveis.map(({ px, py }) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '), fill: 'none', stroke: '#d43f14', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
    this.mira = criar('g', { visibility: 'hidden' });
    this.linha = criar('line', { y1: y(1), y2: y(0), stroke: '#12304a' });
    this.bola = criar('circle', { r: 5, fill: '#d43f14', stroke: '#fff', 'stroke-width': 2 });
    this.mira.append(this.linha, this.bola);
    partes.push(this.mira);

    const ultimo = pontos.at(-1);
    this.svg.setAttribute('viewBox', `0 0 ${largura} ${altura}`);
    this.svg.setAttribute('aria-label', ultimo ? `Depois de ${numero.format(ultimo.voos)} voos, ${Math.round(ultimo.taxa * 100)}% dos últimos 100 pousaram.` : 'O treino ainda vai começar.');
    this.svg.replaceChildren(...partes);
    this.apontar();
  }

  apontar() {
    const escondido = this.mouse == null || !this.visiveis?.length;
    this.dica.hidden = escondido;
    this.mira?.setAttribute('visibility', escondido ? 'hidden' : 'visible');
    if (escondido) return;
    const perto = this.visiveis.reduce((a, b) => (Math.abs(b.px - this.mouse) < Math.abs(a.px - this.mouse) ? b : a));
    this.linha.setAttribute('x1', perto.px);
    this.linha.setAttribute('x2', perto.px);
    this.bola.setAttribute('cx', perto.px);
    this.bola.setAttribute('cy', perto.py);
    this.dica.textContent = `${Math.round(perto.taxa * 100)}% com ${numero.format(perto.voos)} voos`;
    const sobra = this.lugar.clientWidth - this.dica.offsetWidth;
    this.dica.style.left = `${Math.max(0, Math.min(sobra, perto.px + 10))}px`;
  }
}
