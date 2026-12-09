# Barbearia Nova Petrópolis

Site + agendamento online + painel do responsável. Regras de projeto em [`CLAUDE.md`](./CLAUDE.md).

## Rodar localmente
```bash
npm install
npm run admin:hash -- "uma senha longa"   # imprime ADMIN_PASSWORD_HASH e SESSION_SECRET
cp .env.example .env.local                # cole as duas linhas geradas
npm run dev                               # http://localhost:3000   |   painel: /admin
```
O banco (`data/barbearia.db`) é criado automaticamente, já com a tabela de serviços/preços da barbearia e o expediente
(Seg–Sáb 9h–19h, Dom 9h–16h).

## Antes de abrir ao público
1. Entre em **/admin → Serviços** e confira **as durações** (foram colocadas valores provisórios) e clique em "Durações conferidas".
2. **/admin → Profissionais**: renomeie "Equipe Nova Petrópolis" e cadastre quem atende.
3. **/admin → Funcionamento**: confirme os horários (o perfil do WhatsApp diz "Aberta 24 horas", a descrição diz Seg–Sáb 9h–19h e Dom 9h–16h).
4. Troque os espaços reservados da galeria por fotos reais (`src/content/gallery.ts`) e, se possível, substitua `public/images/*` por originais em alta resolução.

## Publicar
- **Precisa de banco persistente.** Em VPS/Docker com disco persistente use `DATABASE_URL=file:./data/barbearia.db`.
  Em Vercel/serverless crie um banco no [Turso](https://turso.tech) e defina `DATABASE_URL` (`libsql://…`) e `DATABASE_AUTH_TOKEN`.
- Defina `ADMIN_PASSWORD_HASH`, `SESSION_SECRET` e `SITE_URL` nas variáveis de ambiente da hospedagem.
- Sirva sempre por HTTPS (o cookie do painel é `secure` em produção).
- O limitador de tentativas é em memória (por processo). Com várias instâncias, troque por um armazenamento compartilhado (ex.: Upstash Redis) em `src/lib/rate-limit.ts`.

## O que não está incluído
- Aviso automático (SMS/WhatsApp/e-mail) ao cliente: exigiria a API oficial do WhatsApp Business ou um provedor de SMS/e-mail. Hoje o cliente vê a confirmação com código na tela e o responsável vê tudo no painel.
- Cancelamento/remarcação pelo próprio cliente: é feito pelo WhatsApp (o responsável cancela/remarca no painel).
- Cobrança online e contratação automática dos planos mensais.
- Reserva manual criada pelo responsável (use um Bloqueio para segurar um horário).
