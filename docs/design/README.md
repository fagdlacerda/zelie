# Design (UX/UI) do novo visual da Zeliê

Desenhos das telas, feitos antes de programar e aprovados tela por tela.
Quadro online (privado): (link privado)

| Nº | Tela | Computador | Celular | Situação |
|---|---|---|---|---|
| 1 | Guia de estilo | `Main.dc.html` | — | aprovado |
| 2 | Loja · início (home: blocos divididos, imagem de um lado e produtos do outro; os 3 blocos em grade) | `Home.dc.html` | `HomeCelular.dc.html` | aprovado |
| 3 | Loja · página do produto | `Produto.dc.html` | `ProdutoCelular.dc.html` | aprovado |
| 4 | Loja · categoria (lista de produtos, com abas de categoria, tamanho e ordem) e menu ☰ aberto com busca | `Categoria.dc.html`, `CategoriaMenu.dc.html` | `CelCategoriaLoja.dc.html`, `CelMenuLoja.dc.html` | aprovado e implementado (no site as fotos da categoria são quadradas, como as fotos da loja) |
| 5 | Loja · sacola pequena (gaveta que abre em qualquer página) | `Sacola.dc.html` | `CelSacola.dc.html` | no ar desde 19/12/2026 |
| 6 | Loja · sacola e pagamento (página inteira: sacola grande à esquerda, dados à direita, escolha entre site e WhatsApp) | `Pagamento.dc.html` | `CelPagamento.dc.html` | no ar desde 19/12/2026 |
| 6 | Loja · embrulho para presente na sacola (escolher itens, juntos/separados/do meu jeito, recado) | `Presente.dc.html` | `CelPresente.dc.html` | no ar desde 19/12/2026 |
| 7 | Loja · pedido confirmado (volta da InfinitePay) | `PedidoConfirmado.dc.html` | `CelPedido.dc.html` | no ar desde 19/12/2026 |
| 7 | Loja · política de privacidade | `Privacidade.dc.html` | `CelPrivacidade.dc.html` | no ar desde 19/12/2026 |
| 8 | Painel · entrar | `PainelLogin.dc.html` | `CelLogin.dc.html` | aprovado |
| 9 | Painel · pedidos do site | `Painel.dc.html` | `PainelCelular.dc.html`, `CelMais.dc.html` | aprovado |
| 9 | Painel · embrulho: ligar/desligar, preço, limite e como o pedido aparece | `PainelEmbrulho.dc.html` | `CelPainelEmbrulho.dc.html` | no ar desde 19/12/2026 |
| 10 | Painel · produtos | `PainelProdutos.dc.html` | `CelProdutos.dc.html` | aprovado |
| 11 | Painel · editar produto | `PainelProduto.dc.html` | `CelEditar.dc.html` | aprovado |
| 12 | Painel · estoque | `PainelEstoque.dc.html` | `CelEstoque.dc.html` | aprovado |
| 13 | Painel · vendas | `PainelVendas.dc.html` | `CelVendas.dc.html` | aprovado |
| 14 | Painel · registrar venda | `PainelRegistrarVenda.dc.html` | `CelVender.dc.html`, `CelFechar.dc.html` | aprovado |
| 15 | Painel · relatórios | `PainelRelatorios.dc.html` | `CelRelatorios.dc.html` | aprovado |
| 16 | Painel · categorias | `PainelCategorias.dc.html` | `CelCategorias.dc.html`, `CelCategoria.dc.html` | aprovado |
| 17 | Painel · página inicial (donas escolhem textos, foto com posição no computador e no celular, abas e produtos da home) | `PainelInicio.dc.html` | `CelInicio.dc.html` | aprovado e implementado |
| 18 | Painel · cupons (criar, ligar/desligar, excluir, usos) | `PainelCupons.dc.html` | `CelPainelCupons.dc.html` | no ar desde 19/12/2026 |

Os celulares do painel são cópias de um único modelo navegável (`_modelo_celular.html`, com `__TELA__` no lugar da tela inicial); cada cópia abre numa tela.

`canvas.json` guarda a posição de cada tela no quadro.

Os arquivos `.dc.html` são o formato do quadro de design: só abrem certinho dentro dele
(usam `support.js` do quadro). Aqui no projeto servem de referência e histórico.
Os endereços `/_blob/...` são o logo guardado no quadro; no site, o mesmo logo está em
`frontend/public/img/logo-bordo.png` e `logo-preto.png`.
Desde 19/12/2026 o site usa a logo prata (`logo-prata-480.webp`) em fundo bordô no cabeçalho e no
rodapé; os desenhos ainda mostram a versão anterior (logo bordô em fundo branco).

Regras do visual (resumo):
- Fundo branco, foto grande, letras finas. Bordô `#6E0A33` em preço, botão principal, cabeçalho e rodapé; preto `#111111` nos outros botões.
- Fontes: Cormorant Garamond (títulos) + Jost (todo o resto).
- Botões retos, texto em maiúsculas espaçadas.
- Aproveitar a largura da tela (menu lateral, colunas, grades); nada de tudo empilhado numa coluna só.
