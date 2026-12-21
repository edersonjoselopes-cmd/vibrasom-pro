# VibraSom PRO — Frequência, Vibração & Terapia Sonora

Aplicativo web PWA completo (mobile-first, dark mode, instalável em Android e iOS) com autenticação **Supabase**, controle real de planos **Gratuito vs. PRO (paywall)**, **Tutor IA protegido no backend** (Gemini) e **webhook automático de pagamento** na Vercel.

---

## Regras de Acesso: Gratuito vs. PRO

| Recurso | Gratuito (sem login ou `FREE`) | Assinante `PRO` ativo |
|---|---|---|
| Analisador em tempo real (Hz, nota, cents, dB, estabilidade, Mandala Cimática) | ✅ Liberado | ✅ Liberado |
| Afinador em **440 Hz (Cromático)** | ✅ Liberado | ✅ Liberado |
| Gerador de **Tom Puro** (sem timer) e Biblioteca **Aprender** | ✅ Liberado | ✅ Liberado |
| Tutor IA (Gemini) | ✅ Exige login gratuito — **3 perguntas/dia** | ✅ **Ilimitado** |
| Exportação de relatórios (`.TXT`, `.CSV` e `PDF`) | 🔒 PRO | ✅ Liberado |
| Batidas **Binaurais Estéreo** + **Timer de sessão** | 🔒 PRO | ✅ Liberado |
| Afinador **432 Hz** e modos de **instrumentos** com cordas | 🔒 PRO | ✅ Liberado |

---

## 1. Configurar o Banco de Dados no Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. Vá em **SQL Editor → New query**.
3. Cole todo o conteúdo de [`supabase-schema.sql`](./supabase-schema.sql) e clique em **Run**.
   - Isso cria `public.profiles`, `public.pending_subscriptions`, o trigger automático `on_auth_user_created` e as políticas **RLS** (usuários só conseguem ler o próprio perfil; apenas o backend `service_role` altera `plan` e `subscription_status`).
4. Em **Authentication → URL Configuration**, adicione o seu domínio da Vercel em **Site URL** e **Redirect URLs** (ex.: `https://SEU-DOMINIO.vercel.app/**`) para que o e-mail de recuperação de senha funcione corretamente.
5. Copie suas chaves em **Settings → API**:
   - **Project URL** (`SUPABASE_URL`)
   - **anon public** (`SUPABASE_ANON_KEY`)
   - **service_role secret** (`SUPABASE_SERVICE_ROLE_KEY`) — *nunca exponha no frontend!*

---

## 2. Variáveis de Ambiente na Vercel

No painel da Vercel → **Settings → Environment Variables**, configure:

| Variável | Obrigatória | Descrição |
|---|---|---|
| `GEMINI_API_KEY` | Recomendada | Chave do Google AI Studio para o Tutor IA (fallback automático `gemini-2.5-flash` → `gemini-3.5-flash-lite`). |
| `SUPABASE_URL` | Sim | URL pública do projeto Supabase (`https://xxxx.supabase.co`). |
| `SUPABASE_ANON_KEY` | Sim | Chave pública `anon` do Supabase (retornada por `/api/config`). |
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave secreta `service_role` (usada apenas em `/api/tutor` e `/api/webhook-pagamento`). |
| `WEBHOOK_SECRET` | Sim | Token secreto aleatório longo para validar webhooks de pagamento. |
| `CHECKOUT_URL_MENSAL` | Opcional | URL do checkout do Plano Mensal (se omitida, usa a constante no topo de `app.js`). |
| `CHECKOUT_URL_ANUAL` | Opcional | URL do checkout do Plano Anual (se omitida, usa a constante no topo de `app.js`). |
| `GEMINI_MODEL` | Opcional | Força um modelo Gemini específico (ex.: `gemini-3.5-flash-lite`). |

> **Links de Checkout:** você pode definir `CHECKOUT_URL_MENSAL` e `CHECKOUT_URL_ANUAL` diretamente nas variáveis de ambiente da Vercel **ou** editar as duas constantes no topo do arquivo [`app.js`](./app.js). Quando o usuário estiver logado, o app envia automaticamente `?email=email-do-usuario` para pré-preencher o checkout.

Após salvar ou alterar qualquer variável na Vercel, clique em **Redeploy** (ou faça um `git push`).

---

## 3. Configurar o Webhook Automático de Pagamento

Cadastre esta **URL exata** na sua plataforma de pagamento (**Kiwify, Mercado Pago, Asaas ou Stripe**):

```text
https://SEU-DOMINIO.vercel.app/api/webhook-pagamento?token=SEU_WEBHOOK_SECRET
```

*(O endpoint também aceita o token via headers `x-webhook-token`, `x-webhook-secret`, `asaas-access-token`, `x-kiwify-signature` ou `Authorization: Bearer ...`.)*

### Como o webhook funciona
- **Eventos de aprovação/renovação** (`paid`, `approved`, `order_approved`, `compra_aprovada`, `subscription_renewed`, `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `checkout.session.completed`, `invoice.paid`, etc.):
  - Ciclo **anual** soma `+365 dias`; ciclo **mensal** soma `+31 dias`.
  - Se o e-mail já tiver conta em `public.profiles`, ativa imediatamente `plan = 'pro'` e `subscription_status = 'active'`.
  - Se o comprador ainda **não** tiver criado conta no app, salva em `public.pending_subscriptions` — assim que ele se cadastrar com o mesmo e-mail, o trigger `on_auth_user_created` já libera o plano **PRO** automaticamente!
- **Eventos de cancelamento / estorno / atraso** (`refunded`, `chargedback`, `canceled`, `subscription_canceled`, `PAYMENT_OVERDUE`, etc.):
  - Atualiza `public.profiles` para `plan = 'free'` e `subscription_status = 'canceled'` (ou `'past_due'`).

---

## 4. Endpoints da API (Vercel Serverless)

- `GET /api/config` — retorna `supabaseUrl`, `supabaseAnonKey`, `checkoutUrlMensal`, `checkoutUrlAnual` (somente dados públicos).
- `POST /api/tutor` — valida JWT Bearer no Supabase, controla cota diária (3/dia para `FREE`, ilimitado para `PRO`) e chama o Gemini.
- `POST /api/webhook-pagamento` — recebe notificações de pagamento e libera/revoga assinaturas no Supabase.

---

## 5. Desenvolvimento Local e Deploy

```powershell
# Rodar localmente com as funções /api/*
npx vercel dev

# Publicar manualmente em produção (ou via push automático na branch main)
npx vercel --prod
```

Os arquivos de configuração do PWA (`manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) estão prontos na raiz do projeto, com estratégia **Network-First** para HTML/CSS/JS para evitar cache travado no celular.
