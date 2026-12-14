# Zeliê — Moda & Beleza

Site vitrine da Zeliê: catálogo de roupas e maquiagens com pedido pelo WhatsApp ou Instagram,
e um painel administrativo para cadastrar, editar e remover produtos.

O backend é o [Supabase](https://supabase.com): banco PostgreSQL, API REST gerada automaticamente,
login, armazenamento das fotos e funções no banco (registrar e cancelar venda). O frontend é um site
estático montado com [Vite](https://vite.dev).

```
backend/
├── schema.sql              tabelas do banco
└── supabase_setup.sql      permissões (RLS), fotos, admins, vendas, funções
frontend/
├── index.html, admin.html  a loja e o painel
├── src/
│   ├── config.js           URL/chave do Supabase, WhatsApp, Instagram
│   ├── api/                ÚNICO lugar que fala com o backend (catálogo, produtos, vendas, fotos, login)
│   ├── comum/              utilidades da loja e do painel (formatação, regras de produto, avisos)
│   ├── loja/               a vitrine: catálogo, janela do produto, sacola, pedido, rodapé
│   ├── painel/             o painel: uma pasta por aba (produtos, formulário, estoque, vendas, categorias)
│   └── styles/             visual: principal.css junta as partes, nesta ordem
│       ├── base/           tokens.css (paleta, fontes), reset.css, marca.css (slogan, coração, moldura)
│       ├── componentes/    botões, chips, campos, janelas, miudezas (avisos, quantidade, toast)
│       ├── loja/           topo, destaque, catálogo, produto, sacola, rodapé
│       └── painel/         layout, formulário, estoque, vendas
└── public/img/             imagens servidas como estão:
    ├── logo-240/480/880.webp   logo em 3 tamanhos (o navegador escolhe pelo tamanho da tela)
    ├── logo.png, folha.png     reservas para navegadores sem WebP (e prévia de link)
    ├── folha.webp              folha decorativa
    └── favicon-32.png, apple-touch-icon.png   ícone da aba e da tela inicial do celular
```

As telas nunca falam com o Supabase diretamente: pedem os dados às funções de `src/api/`.
Para trocar de backend no futuro (por exemplo, uma API própria em FastAPI), só `src/api/` muda.

## Como colocar no ar

### 1. Banco (Supabase → SQL Editor)
1. Rode `backend/schema.sql`, se as tabelas ainda não existirem.
2. Rode `backend/supabase_setup.sql` inteiro.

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
Edite `frontend/src/config.js`:
- `supabaseUrl` e `supabaseAnonKey`: em **Project Settings → API** (use a chave *anon public*)
- `whatsapp`: número só com dígitos, com DDI e DDD (ex.: `5511987654321`)
- `instagram`: o @ da loja, sem o @

A chave *anon* pode ficar pública, porque as regras do banco só deixam visitantes **lerem** o catálogo.
Nunca coloque no site a chave *service_role/secret* nem a senha do banco.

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
conecte o repositório do GitHub e configure **Base directory** = `frontend`. O comando de build
(`npm run build`) e a pasta publicada (`dist`) já estão em `frontend/netlify.toml`.
