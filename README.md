# Zeliê — Moda & Beleza

Site vitrine da Zeliê: catálogo de roupas e maquiagens com pedido pelo WhatsApp ou Instagram,
e um painel administrativo para cadastrar, editar e remover produtos.

O backend é o [Supabase](https://supabase.com): banco PostgreSQL, API REST gerada automaticamente,
login, armazenamento das fotos e funções no banco (registrar e cancelar venda). O frontend é um site
estático montado com [Vite](https://vite.dev).

```
supabase/                   o backend: banco PostgreSQL no Supabase, em SQL
├── 01_tabelas.sql          tabelas
└── 02_seguranca_e_funcoes.sql  regras de acesso (RLS), admins, fotos, vendas, funções
frontend/
├── index.html, admin.html  a loja e o painel
├── src/
│   ├── config.js           lê as variáveis de ambiente (Supabase, WhatsApp, Instagram)
│   ├── api/                ÚNICO lugar que fala com o backend (catálogo, produtos, vendas, fotos, login)
│   ├── comum/              utilidades da loja e do painel (formatação, regras de produto, avisos)
│   ├── loja/               a vitrine: cabeçalho/menu, catálogo, janela do produto, sacola, pedido, rodapé
│   ├── painel/             o painel: uma pasta por aba (produtos, formulário, estoque, vendas, categorias)
│   └── styles/             visual: principal.css junta as partes, nesta ordem
│       ├── base/           tokens.css (paleta, fontes), reset.css, marca.css (slogan, moldura)
│       ├── componentes/    botões, chips, campos, janelas, miudezas (avisos, quantidade, toast)
│       ├── loja/           topo, hero (destaque de cetim), catálogo, produto, sacola, rodapé
│       └── painel/         layout, formulário, estoque, vendas
└── public/img/             imagens servidas como estão:
    ├── logo-prata-480/783.webp logo prata perolado (o navegador escolhe pelo tamanho da tela)
    ├── logo-prata.png          reserva para navegadores sem WebP
    ├── cetim-cel/pc.webp       fundo de cetim do destaque e do rodapé (celular / computador)
    ├── logo.png                logo rosé, usado só na prévia do link (WhatsApp, redes)
    └── favicon-32.png, apple-touch-icon.png   ícone da aba e da tela inicial do celular
```

As telas nunca falam com o Supabase diretamente: pedem os dados às funções de `src/api/`.
Para trocar de backend no futuro (por exemplo, uma API própria em FastAPI), só `src/api/` muda.

## Como colocar no ar

### 1. Banco (Supabase → SQL Editor)
1. Rode `supabase/01_tabelas.sql`, se as tabelas ainda não existirem.
2. Rode `supabase/02_seguranca_e_funcoes.sql` inteiro. Ele pode ser rodado de novo sem duplicar nada.

### 2. Criar a conta de administrador
1. No Supabase, vá em **Authentication → Users → Add user → Create new user**, informe e-mail e senha
   e marque **Auto Confirm User**.
2. No SQL Editor, rode (com o seu e-mail):
   ```sql
   insert into admins (user_id) select id from auth.users where email = 'SEU_EMAIL_AQUI';
   ```
3. Recomendado: em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up**.
   Mesmo ligado, só quem está na tabela `admins` consegue alterar a loja.

### 3. Configurar o site
A configuração vem de variáveis de ambiente (modelo comentado em `frontend/.env.example`):

| Variável | O que é |
|---|---|
| `VITE_SUPABASE_URL` | Project URL do Supabase (**Project Settings → API**) |
| `VITE_SUPABASE_ANON_KEY` | chave *anon public* do Supabase |
| `VITE_WHATSAPP` | número com DDI e DDD, só dígitos (ex.: `5511987654321`) |
| `VITE_INSTAGRAM` | o @ da loja, sem o @ |

- **No computador:** copie `frontend/.env.example` para `frontend/.env` e preencha. O `.env` fica fora do Git.
- **Na Netlify:** cadastre as mesmas variáveis em **Site configuration → Environment variables**.

Sem `VITE_SUPABASE_URL` o build falha de propósito, com uma mensagem explicando o que falta.
A chave *anon* pode ser pública: as regras do banco (RLS) só deixam visitantes **lerem** o catálogo.
Nunca use a chave *service_role/secret* nem a senha do banco em variáveis `VITE_`, porque elas vão para o navegador.

### 4. Testar no computador
Precisa do [Node.js](https://nodejs.org) (versão 24 ou mais nova).
```bash
cd frontend
npm install      # só na primeira vez
npm run dev
```
Abra http://localhost:5173 (loja) e http://localhost:5173/admin.html (painel).
O site recarrega sozinho quando um arquivo muda. `npm run build` gera a versão final em `frontend/dist/`.

### 5. Publicar
Qualquer hospedagem de site estático serve. A mais simples é a [Netlify](https://netlify.com):
conecte o repositório do GitHub, configure **Base directory** = `frontend` e cadastre as variáveis de
ambiente (passo 3). O comando de build (`npm run build`) e a pasta publicada (`dist`) estão em
`frontend/netlify.toml`; os cabeçalhos de segurança (CSP etc.) são gerados no build em `dist/_headers`.
