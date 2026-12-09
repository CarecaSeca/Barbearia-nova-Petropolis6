# CLAUDE.md — Barbearia Nova Petrópolis

Site institucional cinematográfico + agendamento online + painel do responsável.
Next.js (App Router) · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger + SplitText · Lenis · libSQL.

## Regras de conteúdo (inegociáveis)
- Nunca inventar história, tradição, depoimentos, nomes de profissionais, preços ou fotos de trabalhos.
- Dados confirmados pelo proprietário ficam em `src/lib/site.ts` (telefone, endereço, planos). Serviços, preços, durações, horários e profissionais vivem **no banco** e são editados em `/admin`.
- Galeria: só fotos reais. Faltou foto → espaço reservado em `src/content/gallery.ts` (sem `src`).
- Nenhuma funcionalidade simulada. Planos mensais são contratados por WhatsApp (não há cobrança no site).
- Não usar emojis, cards repetitivos com ícones, gradientes exagerados nem textos genéricos de marketing.

## Direção de arte
- Paleta (tokens em `globals.css` `@theme`): `ink` #0a0908, `coal`, `graphite`, `cream` #efe6d5, `bone` (texto secundário), `brass` #b8975a (dourado envelhecido — somente detalhes: rótulos, filetes, hover), `ember` (erros).
- Tipografia: **Fraunces** (display, itálico para ênfase) · **Barlow Condensed** (rótulos/preços, caixa alta, `.label`) · **Barlow** (corpo). Fontes self-hosted via `@fontsource`.
- Composição assimétrica, muito espaço vazio, filetes finos (`border-white/10`). A sofisticação vem de tipografia, fotografia e ritmo — não de efeitos.
- Fotos reais tratadas (gamma/tom quente) em `public/images`. Fotos de origem são prints do Instagram (720 px): substituir por originais quando houver.

## Arquitetura
```
src/app/            páginas, rotas de API, painel (/admin)
src/app/api/        availability (GET) · bookings (POST)
src/app/admin/      login, (panel)/{agenda,servicos,profissionais,horarios,bloqueios}, actions.ts (Server Actions)
src/components/     seções do site; Motion.tsx orquestra GSAP; SmoothScroll.tsx = Lenis
src/lib/            db, availability, bookings, auth, rate-limit, time, phone, site
src/content/        gallery.ts
```
- `lib/db.ts` cria o esquema e a configuração inicial na primeira execução. `DATABASE_URL` = `file:` (local/VPS) ou `libsql://` (Turso).
- **Reserva**: `createBooking` roda numa transação de escrita, revalida expediente + bloqueios + sobreposição + antecedência e só então insere. Índice único parcial `uq_bookings_slot` é a última barreira. Nunca confiar em horário vindo do cliente.
- `lib/availability.ts`: passo de 30 min, antecedência mínima 30 min, janela de 30 dias (constantes no topo).
- Admin: senha com scrypt (`ADMIN_PASSWORD_HASH`), cookie HMAC `httpOnly` + `sameSite=strict`. **Toda** página e Server Action do painel chama `requireAdmin()`.
- Dados de cliente (nome/telefone) só trafegam no painel. A API pública devolve apenas horários e o resumo da própria reserva.
- Segredos só em variáveis de ambiente (`.env.local`, nunca commitar). `server-only` protege módulos de servidor.

## Animações
- Um único orquestrador (`Motion.tsx`) lê atributos: `data-hero`, `data-split`, `data-reveal`, `data-stagger`, `data-parallax`. Novas seções só adicionam atributos.
- Easing padrão `power3.out`; entradas longas usam `expo.out`. Só `transform` e `opacity` (sem layout shift).
- Tudo dentro de `gsap.matchMedia()` e revertido no unmount (`mm.revert()`); `ResizeObserver` + `ScrollTrigger.refresh()` para conteúdo dinâmico.
- **Lenis + ScrollTrigger**: Lenis sem `autoRaf`, movido por `gsap.ticker`, `lenis.on('scroll', ScrollTrigger.update)`, `lagSmoothing(0)`. Em touch a rolagem é nativa. O menu móvel usa `lenis.stop()/start()`.
- Estado inicial oculto só com a classe `.js` (script no `<head>`); `reveal-failsafe` revela tudo após 5 s se algo falhar.
- `prefers-reduced-motion`: sem Lenis, sem animações, conteúdo 100% visível.
- Pin scroll: não usado (o `position: sticky` em CSS resolve onde há valor).

## Responsividade e acessibilidade
- Projetar e conferir separadamente em 390 px, 820 px e ≥1280 px. Sem overflow horizontal. Alvos de toque ≥ 44 px (`min-h-12`).
- Hero: foto em tela cheia no mobile; 62% à direita no desktop. Títulos com `clamp()`.
- Semântica: `header/nav/main/section/footer`, links de pular conteúdo, `aria-expanded`, foco visível, `inert` no menu fechado, formulário com `label` e erros em `role="alert"`.
- Contraste mínimo AA para texto (`bone` sobre `ink` ≥ 7:1).

## Qualidade (antes de entregar)
1. `npx tsc --noEmit` e `npm run build` sem erros.
2. Reserva: testar 2+ requisições simultâneas no mesmo horário (deve haver 1 sucesso e o restante 409).
3. Testar sobreposição por duração, bloqueio de dia, cancelamento liberando horário.
4. Conferir todas as âncoras, `tel:`, WhatsApp e Maps.
5. Screenshots em 3 larguras + `prefers-reduced-motion`.
6. Nunca declarar algo funcionando sem ter executado.
