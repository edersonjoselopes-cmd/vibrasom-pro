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
| `SUPABASE_SERVICE_ROLE_KEY` | Sim | Chave secreta `service_role` (usada apenas no backend). |
| `MP_ACCESS_TOKEN` | Sim (pagamentos) | Access Token de produção da sua conta PJ no Mercado Pago Developers. |
| `APP_URL` | Sim (pagamentos) | URL pública do app (ex.: `https://vibrasom-pro.vercel.app`) usada nos redirects e `notification_url`. |
| `WEBHOOK_SECRET` | Opcional | Token secreto do webhook genérico (`/api/webhook-pagamento`) para Kiwify / Asaas / Stripe. |
| `GEMINI_MODEL` | Opcional | Força um modelo Gemini específico (ex.: `gemini-3.5-flash-lite`). |
| `RESEND_API_KEY` + `ADMIN_EMAIL` | Opcional | Aviso automático por e-mail quando um cliente assina ou cancela (`RESEND_FROM` opcional). |
| `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` | Opcional | Alerta instantâneo no celular via Telegram a cada nova venda. |
| `ADMIN_WEBHOOK_URL` | Opcional | Alerta via Discord, Slack, n8n, Make ou automação de WhatsApp. |

Após salvar ou alterar qualquer variável na Vercel, clique em **Redeploy** (ou faça um `git push`).

---

## 3. Configurar o Mercado Pago (Checkout + Webhook Oficial)

O botão **Assinar Mensal** e **Assinar Anual** dentro do app já chama `POST /api/criar-checkout` automaticamente:
- **Plano Mensal (`R$ 29,90/mês`):** cria assinatura recorrente via `POST /preapproval` (+32 dias a cada autorização).
- **Plano Anual (`R$ 197,00/ano`):** cria Checkout Pro via `POST /checkout/preferences` aceitando **Pix e Cartão parcelado** (+365 dias após aprovação).

No painel **Mercado Pago Developers → Sua Aplicação → Webhooks**:
1. Cadastre esta URL de produção:
   ```text
   https://vibrasom-pro.vercel.app/api/webhook-mp
   ```
2. Ative os eventos:
   - **Pagamentos** (`payment`)
   - **Assinaturas** (`subscription_preapproval`)
3. O endpoint `/api/webhook-mp` **sempre consulta a API oficial do Mercado Pago** com seu `MP_ACCESS_TOKEN` antes de liberar (`authorized` / `approved`) ou revogar (`cancelled` / `paused` / `refunded` / `charged_back`) o acesso no Supabase (`profiles` e `pending_subscriptions`).

### Webhook genérico alternativo (Kiwify / Asaas / Stripe)
Se também usar outra plataforma, cadastre:
```text
https://vibrasom-pro.vercel.app/api/webhook-pagamento?token=SEU_WEBHOOK_SECRET
```

---

## 4. Endpoints da API (Vercel Serverless)

- `GET /api/config` — retorna `supabaseUrl` e `supabaseAnonKey` (somente dados públicos).
- `POST /api/criar-checkout` — exige JWT Bearer do Supabase e gera o `init_point` oficial do Mercado Pago.
- `POST /api/webhook-mp` — recebe notificações oficiais do Mercado Pago (`payment` e `subscription_preapproval`) e atualiza o Supabase.
- `POST /api/tutor` — valida JWT Bearer no Supabase, controla cota diária (3/dia para `FREE`, ilimitado para `PRO`) e chama o Gemini.
- `POST /api/webhook-pagamento` — webhook genérico alternativo (Kiwify / Mercado Pago / Asaas / Stripe).

---

## 5. Desenvolvimento Local e Deploy

```powershell
# Rodar localmente com as funções /api/*
npx vercel dev

# Publicar manualmente em produção (ou via push automático na branch main)
npx vercel --prod
```

Os arquivos de configuração do PWA (`manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`) estão prontos na raiz do projeto, com estratégia **Network-First** para HTML/CSS/JS para evitar cache travado no celular.
