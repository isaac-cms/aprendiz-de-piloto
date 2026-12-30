# Aprendiz de piloto

[![testes](https://github.com/isaac-cms/aprendiz-de-piloto/actions/workflows/testes.yml/badge.svg)](https://github.com/isaac-cms/aprendiz-de-piloto/actions/workflows/testes.yml)

Uma IA que aprende a pousar um foguete do zero, na frente de quem assiste. Dá para mudar o vento, acompanhar o gráfico e jogar contra ela.

🔗 **Ver agora:** https://isaac-cms.github.io/aprendiz-de-piloto/

## Como ela aprende

A técnica é o Q-learning, um tipo de aprendizado por reforço, programado em JavaScript puro e sem biblioteca de IA.

1. A IA vê posição e velocidade, divididas em faixas. Juntas, formam 3.087 situações.
2. Em cada situação, escolhe entre quatro ações: nada, subir, esquerda ou direita.
3. O fim do voo vira nota: pousar vale 20 pontos, cair tira 10. Chegar mais perto de um bom pouso dá um empurrão pequeno.
4. Ela guarda quanto cada escolha valeu e passa a repetir as melhores. No começo arrisca muito; depois, cada vez menos.

| Arquivo | O que faz |
| --- | --- |
| `js/voo.js` | Regras do jogo: motor, gravidade, vento e pouso |
| `js/agente.js` | Aprendizado, notas e avaliação |
| `js/treino.js` | 24 naves que treinam juntas e o progresso |
| `js/desenho.js`, `js/grafico.js` | Cena e gráfico |
| `js/app.js` | Controles e disputa |

Os três primeiros não dependem do navegador, então também rodam nos testes.

## Resultados

Repeti o treino 30 vezes com sorteios diferentes. Cada IA foi avaliada em 500 voos fora do treino, sem arriscar.

| Voos de treino | Pior | Mediana | Melhor |
| --- | --- | --- | --- |
| 0 | 0% | 0% | 0% |
| 500 | 16% | 30% | 39% |
| 1.000 | 31% | 55% | 78% |
| 2.000 | 84% | 97% | 100% |
| 4.000 | 91% | 99% | 100% |
| 8.000 | 94% | 99% | 100% |

Depois de 4 mil voos sem vento, mudei o mundo e medi 300 voos em cada treino:

| Mundo novo | Assim que muda | Com mais 4 mil voos |
| --- | --- | --- |
| Vento médio | 68% | 99% |
| Vento forte | 36% | 94% |
| Gravidade alta | 93% | 100% |
| Gravidade alta e vento forte | 13% | 46% |

Os valores são medianas. O último caso é difícil demais para esta versão.

## Decisões

- **Voltar a arriscar.** Na primeira versão, a IA às vezes travava em 54% depois que o vento mudava, porque já quase não experimentava nada novo. Agora, quando o mundo muda, ela guarda o que sabe, mas volta a explorar.
- **Tabela em vez de rede neural.** Para um problema deste tamanho, a tabela aprende em segundos e permite mostrar na tela o que a IA escolheria em cada ponto.
- **Sorteio com semente.** O mesmo número repete o mesmo treino. Assim os testes são confiáveis.
- **Avaliação separada do treino.** O gráfico mostra o treino, em que ela ainda arrisca. As tabelas acima medem só o que ela aprendeu.

## Testes

```bash
node --test testes/*.test.js
```

São 8 testes, sem instalar nada. Dois deles treinam a IA de verdade e exigem um resultado mínimo.

## Limites

- Ela só sabe pousar neste jogo.
- O resultado oscila durante o treino, porque a tabela muda o tempo todo.
- A física é simplificada: a nave não gira e o combustível não acaba.

## Crédito

Fonte [Fredoka](https://github.com/hafontia/Fredoka-One), licença OFL.
