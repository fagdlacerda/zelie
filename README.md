# Zeliê — loja de roupas, maquiagem e perfumaria

Loja virtual completa, em uso: **https://lojazelie.com.br**

A cliente monta a sacola, calcula o frete pelo CEP e paga com Pix ou cartão, ou combina a compra
pelo WhatsApp. As donas cuidam de tudo por um painel próprio: produtos, estoque, pedidos, vendas,
cupons e a página inicial.

## O que o projeto faz

**Loja**
- Página inicial em blocos, catálogo por categoria com filtro de tamanho, busca e página do produto
- Sacola em gaveta, embrulho para presente e cupom de desconto (geral, por marca ou por produto)
- Frete: PAC e SEDEX pelo Melhor Envio; entrega local combinada pelo WhatsApp
- Pagamento na página da InfinitePay e acompanhamento do pedido por um código secreto

**Painel**
- Produtos com fotos, tamanhos, cores e ordem na loja; estoque e custos
- Pedidos do site, registro de vendas feitas fora dele e relatórios
- Edição da página inicial, do embrulho e dos cupons
- Dois papéis: quem administra e quem só visualiza

## Tecnologias

| Parte | Com o quê |
|---|---|
| Site | HTML, CSS e JavaScript (módulos ES), sem framework; montado com [Vite](https://vite.dev) |
| Banco, login e fotos | [Supabase](https://supabase.com) (PostgreSQL) |
| Servidor | Supabase Edge Functions, em TypeScript |
| Serviços externos | InfinitePay (pagamento), Melhor Envio (frete), ViaCEP (endereço), Telegram (aviso de pedido pago) |
| Hospedagem | [Netlify](https://netlify.com) |

## Como uma compra funciona

1. O navegador envia só os **ids e as quantidades** da sacola. A função `criar-pedido` recalcula preço,
   estoque, frete, embrulho e cupom pelo banco, grava o pedido e cria o link de pagamento.
2. A cliente paga na página da InfinitePay. O site nunca recebe os dados do cartão.
3. A InfinitePay avisa a função `confirmar-pagamento`. Esse aviso não é assinado, então a função consulta
   a InfinitePay e só aceita se o pagamento existir e o valor for igual ao total do pedido.
4. O banco trava o pedido, baixa o estoque e registra a venda. Avisos repetidos não duplicam nada, e um
   pedido pago sem estoque fica marcado para as donas resolverem.

## Segurança

- As regras de acesso ficam no banco (Row Level Security). Visitantes só leem o que aparece na loja;
  pedidos, vendas, custos e cupons ficam fechados.
- A chave `anon` do Supabase é pública por definição e vai para o navegador. As chaves secretas ficam só
  nos segredos das Edge Functions.
- O build gera os cabeçalhos de segurança (Content Security Policy e outros), e todo texto vindo do banco
  é escapado antes de virar HTML.

## Organização

```
frontend/
├── *.html              uma página por arquivo (início, catálogo, produto, compra, pedido, painel...)
├── vite.config.js      páginas do build e cabeçalhos de segurança
└── src/
    ├── api/            única camada que fala com o Supabase
    ├── comum/          formatação, regras de produto, avisos
    ├── novo/           partes comuns da loja: cabeçalho, menu, busca, gaveta da sacola
    ├── inicio/ loja/ produto/ pagamento/ pedido/    uma pasta por página
    ├── painel/         um arquivo por aba
    └── styles/
supabase/
├── NN_*.sql            tabelas, regras de acesso e funções do banco, em ordem
└── functions/          frete, criar-pedido, confirmar-pagamento
    └── _compartilhado/ regras usadas por elas, com testes
docs/design/            desenhos das telas, feitos antes do código (dados fictícios)
ferramentas/            scripts de apoio
```

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 24 ou mais novo e de um projeto no Supabase.

1. **Banco:** rode os arquivos `supabase/NN_*.sql` em ordem. O `13` e o `15` só trazem textos dos produtos
   da Zeliê e podem ser pulados.
2. **Administrador:** crie a pessoa em **Authentication → Users** e rode:
   ```sql
   insert into admins (user_id) select id from auth.users where email = 'SEU_EMAIL_AQUI';
   ```
   Desligue também o cadastro público (**Allow new users to sign up**).
3. **Site:** copie `frontend/.env.example` para `frontend/.env`, preencha e rode:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   A loja abre em http://localhost:5173 e o painel em http://localhost:5173/admin.html.

Testes das regras de pedido, frete e aviso:

```bash
node --test supabase/functions/_compartilhado/
```

### Segredos das Edge Functions

Cadastre em **Supabase → Edge Functions → Secrets**:

| Segredo | Para quê |
|---|---|
| `ORIGENS_PERMITIDAS` | endereços do site que podem chamar as funções, separados por vírgula |
| `INFINITEPAY_HANDLE` | InfiniteTag da loja, sem o `$` |
| `MELHOR_ENVIO_TOKEN`, `MELHOR_ENVIO_URL`, `MELHOR_ENVIO_USER_AGENT` | cotação do frete |
| `CEP_ORIGEM` | CEP de onde a loja envia |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | aviso de pedido pago (opcional) |

A função `confirmar-pagamento` é publicada com `--no-verify-jwt`, porque a InfinitePay não envia a chave
do Supabase.
