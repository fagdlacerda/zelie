// Pontinhos de luz na faixa bordô do cabeçalho: cada um acende e apaga no seu ritmo.
// É só enfeite: fica atrás da logo e dos ícones e não recebe cliques (novo/brilhos.css).

// [posição x %, posição y %, tamanho px, duração s, atraso s]
// Os 9 primeiros aparecem em toda tela; os outros só no computador.
const PONTOS = [
  [31, 24, 15, 3.4, 0.0], [70, 30, 17, 4.1, 1.3], [38, 78, 11, 2.9, 2.1],
  [64, 80, 13, 3.7, 0.7], [17, 82, 12, 4.4, 1.8], [84, 78, 12, 3.2, 2.6],
  [49, 10, 9, 3.0, 1.1], [6, 14, 10, 3.9, 3.0], [95, 16, 10, 4.6, 0.4],
  [12, 34, 16, 3.6, 2.4], [22, 52, 10, 2.8, 0.9], [27, 84, 13, 4.2, 3.3],
  [42, 34, 12, 3.8, 1.6], [57, 22, 11, 3.1, 2.8], [60, 56, 9, 2.7, 0.2],
  [76, 66, 11, 3.5, 1.9], [80, 26, 14, 4.5, 0.6], [89, 48, 15, 3.3, 2.2],
];

const faixa = document.querySelector(".pp-topo, .cp-topo");
if (faixa) {
  const caixa = document.createElement("div");
  caixa.className = "brilhos";
  caixa.setAttribute("aria-hidden", "true");
  for (const [x, y, tamanho, duracao, atraso] of PONTOS) {
    const ponto = document.createElement("i");
    ponto.style.left = `${x}%`;
    ponto.style.top = `${y}%`;
    ponto.style.width = ponto.style.height = `${tamanho}px`;
    ponto.style.animationDuration = `${duracao}s`;
    ponto.style.animationDelay = `-${atraso}s`;   // negativo: já começam em momentos diferentes
    caixa.append(ponto);
  }
  faixa.prepend(caixa);
}
