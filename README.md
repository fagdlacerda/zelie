# Zeliê — Moda & Beleza

Site vitrine da Zeliê: catálogo de roupas e maquiagens com pedido pelo WhatsApp ou Instagram,
e um painel administrativo para cadastrar, editar e remover produtos.

- `frontend/index.html`: a loja (o que as clientes veem)
- `frontend/admin.html`: o painel (login da administração)
- `backend/schema.sql`: as tabelas do banco
- `backend/supabase_setup.sql`: permissões, fotos e admins no Supabase

O site é estático (HTML/CSS/JS) e fala direto com o Supabase. Não precisa de servidor próprio.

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
Edite `frontend/js/config.js`:
- `supabaseUrl` e `supabaseAnonKey`: em **Project Settings → API** (use a chave *anon public*)
- `whatsapp`: número só com dígitos, com DDI e DDD (ex.: `5511987654321`)
- `instagram`: o @ da loja, sem o @

A chave *anon* pode ficar pública, porque as regras do banco só deixam visitantes **lerem** o catálogo.
Nunca coloque no site a chave *service_role/secret* nem a senha do banco.

### 4. Testar no computador
```bash
cd frontend
python3 -m http.server 8000
```
Abra http://localhost:8000 (loja) e http://localhost:8000/admin.html (painel).

### 5. Publicar
Qualquer hospedagem de site estático serve. A mais simples é a [Netlify](https://netlify.com):
conecte o repositório do GitHub e configure **Base directory** = `frontend` (sem build command).
Cloudflare Pages e Vercel funcionam do mesmo jeito.
