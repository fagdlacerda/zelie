// Cabeçalho e rolagem: some ao descer e volta ao subir.
// No alto da página ele mostra só a logo, porque menu, busca e sacola estão na barra
// branca logo abaixo (.pp-busca-topo); quando ela sai da tela, os ícones voltam para ele.

const topo = document.querySelector(".pp-topo");
const barra = document.querySelector(".pp-busca-topo");
const FOLGA = 6;   // px: ignora tremidas do dedo

if (topo && barra) {
  let anterior = 0;

  const atualizar = () => {
    // no iPhone a página "estica" além do começo e do fim: não conta como rolagem
    const fim = document.documentElement.scrollHeight - window.innerHeight;
    const y = Math.min(Math.max(window.scrollY, 0), Math.max(fim, 0));

    // "no alto" enquanto pelo menos metade da barra aparece embaixo do cabeçalho
    const area = barra.getBoundingClientRect();
    const noAlto = area.bottom - area.height / 2 > topo.offsetHeight;
    topo.classList.toggle("no-alto", noAlto);

    if (noAlto) topo.classList.remove("escondido");
    else if (Math.abs(y - anterior) < FOLGA) return;
    else topo.classList.toggle("escondido", y > anterior);
    anterior = y;
  };

  window.addEventListener("scroll", atualizar, { passive: true });
  window.addEventListener("resize", atualizar);
  atualizar();
}
