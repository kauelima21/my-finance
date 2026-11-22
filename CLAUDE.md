# My Finance

Painel pessoal de finanças. O back consome a API da Pluggy (conector MeuPluggy) e o front mostra os dados. Projeto pessoal, sem relação com a TOTVS: as trilhas, o Jira e as regras de CHANGELOG do CLAUDE.md global não se aplicam aqui.

## Comandos

- `npm run dev`: sobe a API (tsx watch, :3333) e o front (Vite, :5173) com concurrently
- `npm run typecheck` / `npm run build`: rodam nos dois workspaces
- `npm test`: testes do back (`node:test` via `tsx --test`, arquivos `*.test.ts` ao lado do código)
- `npm run lint -w web`: oxlint

Antes de dar algo como pronto, rodar `test`, `typecheck` e `build`.

## Skills do projeto (obrigatório)

Instaladas em `.claude/skills/` (versões travadas em `skills-lock.json`). Invocar antes de escrever código na área correspondente:

- **Back (`server/`)** → `nodejs-backend-patterns`. A skill foi escrita para Express e traz Redis, JWT, contêiner de DI, rate limit e CORS: **não** adotar isso aqui (app local, de um usuário, atrás do proxy do Vite; a prioridade é a stack enxuta). O que vale:
  - Erros esperados lançam `AppError` e subclasses (`server/src/http/errors.ts`); o `errorHandler` global responde sempre `{ error }`. Rotas não fazem `try/catch` para montar resposta.
  - Entrada validada com zod via `parseJson`/`parseQuery` (`server/src/http/handlers.ts`).
  - Camadas: rota (HTTP fino) → serviço (regra de negócio, chamadas à Pluggy) → repositório (SQL).
  - Toda rota nova ganha teste em `*.test.ts` com `app.request()` e `DATABASE_PATH=:memory:`, sem chamar a Pluggy.
- **Front (`web/`)** → `vercel-composition-patterns`. O que vale:
  - Estrutura repetida vira componente composto com `children` (ex.: `web/src/ui/List.tsx`, usado como `import * as List`). Nada de props booleanas para variar comportamento: criar variantes explícitas (ex.: `AddItemDialog` e `RenameItemDialog`).
  - Estado compartilhado mora num provider com interface `{ state, actions }` (ex.: `ConnectionsProvider` + `useConnections` em `web/src/items/connections.ts`). A UI consome a interface, não a implementação; busca de dados fica em hooks (ex.: `useSummary`, ou o genérico `useApi(key, fetcher)` em `web/src/useApi.ts`).
  - React 19: `use(Context)` em vez de `useContext`, `<Context value>` em vez de `.Provider`, `ref` como prop (sem `forwardRef`).
  - Contexto/hooks ficam em arquivo separado dos componentes, senão o fast refresh do Vite quebra (o oxlint avisa).

## Mudanças de tela (obrigatório)

Toda alteração visual em `web/` termina com este fluxo, antes de dar a tarefa como pronta:

1. Invocar a skill `impeccable:impeccable` sobre os arquivos alterados, com o comando que couber (`polish` por padrão; `layout`, `clarify`, `harden`… quando o foco for esse). O projeto não tem PRODUCT.md: tratar como ajuste do código existente, sem bloquear no `init`.
2. Validar no navegador com o MCP `chrome-devtools`, numa rodada só: desktop no tema escuro e celular (390px) no tema claro, abrindo menus e modais alterados e conferindo o console.
3. Rodar o detector do Impeccable nos arquivos alterados e corrigir o que ele apontar.

## Arquitetura

- Workspaces npm: `server/` (Hono + pluggy-sdk + SQLite) e `web/` (Vite + React + TS).
- Toda rota da API fica sob `/api`. Em dev, o Vite faz proxy de `/api` para a API.
- O `.env` fica na raiz, é carregado com `--env-file-if-exists=../.env` e validado com zod em `server/src/env.ts`. Variável nova entra no schema e no `.env.example`.
- As credenciais da Pluggy ficam só no back. O front nunca chama a Pluggy.
- Banco: `node:sqlite` (embutido no Node, sem ORM), em `server/data/` (fora do git). Migrations em `server/src/db/migrations.ts`: lista só de acréscimo, controlada por `PRAGMA user_version`. Nunca editar uma migration já aplicada; criar uma nova. O `node:sqlite` ainda é experimental, por isso os scripts usam `--disable-warning=ExperimentalWarning`.
- Conexões (items da Pluggy) ficam na tabela `items`, cadastradas pela UI/`POST /api/items`. Antes de gravar, o back confere o item na Pluggy. Remover só apaga do banco local, nunca na Pluggy.

## Convenções

- Node e npm. Não usar Bun nem pnpm (escolha do usuário).
- Back em ESM com `module: NodeNext`: imports relativos levam a extensão `.js`.
- Nada de Next.js nem libs pesadas. A prioridade é um `node_modules` enxuto.
- UI com **Primer** (design system do GitHub): `@primer/react` v38+ (CSS Modules, sem styled-components), tokens de `@primer/primitives` e ícones de `@primer/octicons-react`. Usar os componentes do Primer (`Stack`, `PageLayout`, `Text`, `Label`, `Banner`…) em vez de CSS próprio. Se precisar de CSS, usar só os tokens semânticos (`var(--fgColor-muted)`, `var(--base-size-16)`…), sem hex nem px soltos.
- Tema claro/escuro automático: `ThemeProvider colorMode="auto"` e os temas `light`/`dark` importados em `web/src/main.tsx`. O `<html>` do `web/index.html` precisa dos atributos `data-color-mode`/`data-light-theme`/`data-dark-theme`, e o fundo do `body` vem de `--bgColor-default` em `web/src/index.css`. Sem isso, no modo escuro o texto sai claro sobre fundo branco, porque o `ThemeProvider` só aplica o tema na `<div>` dele.
- Filtros de lista: `web/src/ui/FilterMenu.tsx` (botão "Rótulo: valor" + menu de seleção única; a 1ª opção é o padrão "sem filtro" e valor fora do padrão fica em destaque). Opções e regras como funções puras ao lado da tela (ex.: `web/src/installments/filters.ts`), estado na query da URL, e os totais da tela recalculados sobre o que está filtrado.
- Navegação de mês: `web/src/ui/MonthHeader.tsx` (setas ‹ › + calendário `MonthPicker` com grade de meses por ano), compartilhado por Extrato e Projeção.
- Telas separadas por abas (`UnderlineNav` em `web/src/AppNav.tsx`), uma por assunto: nada de empilhar seções diferentes numa tela só (preferência do usuário). Rotas em `web/src/router/router.ts` (`paths`), com roteador próprio sobre a History API (`RouterProvider`); estado de tela que deve sobreviver a recarregar (mês, conta) vai na query (`setQuery`, ex.: `?mes=2026-11&conta=…`); nova tela = novo path + case em `CurrentPage` (`App.tsx`) + aba. No máximo 3 abas (Extrato, Projeção, Parcelamentos): uma 4ª não cabe no celular e o `UnderlineNav` a joga num menu "More" sem tradução. Configurações (Conexões) ficam no botão de ícone do cabeçalho (`ConnectionsButton` em `AppNav.tsx`), não em aba. Só trocar por uma lib de rotas se precisar de parâmetros/rotas aninhadas.
- Layout (preferência do usuário): listas e formulários nunca dividem a mesma tela. Criar/editar abre num `Dialog`, acionado por um botão no cabeçalho da seção. As ações de cada linha (renomear, remover…) ficam num `ActionMenu` (⋯), não em cliques escondidos. Status só aparece quando pede atenção; o estado saudável não mostra selo.
- CSS próprio, quando inevitável, vai em CSS Module ao lado do componente (ex.: `SummaryPanel.module.css`). Listas em caixa com borda reusam `web/src/ui/List.module.css`.
- Componentes em `@primer/react/deprecated` (ex.: `Flash`) não devem ser usados; preferir o substituto (ex.: `Banner`).
- Código em inglês; textos da UI, docs e conversa em pt-BR.

## Gotchas da Pluggy

- **Não dá para listar items:** `GET /items` responde 405 e o `fetchAllItems()` do SDK falha. Os IDs vêm do usuário e ficam no SQLite.
- **O conector de toda conexão MeuPluggy se chama "MeuPluggy"**, então ele não identifica o banco. O nome exibido é o `label` do item (padrão: nome da conta corrente).
- **`balance` de conta `CREDIT` é o limite usado** (`creditLimit − availableCreditLimit`), com parcelas futuras. Não usar como valor de fatura.
- **`fetchCreditCardBills` só traz faturas fechadas**, com `payments` (dá para saber se foi paga). A fatura aberta não vem pronta.
- **Fatura do mês** (`server/src/cards/billing.ts`): fatura fechada com vencimento no mês → `totalAmount`. Senão, previsão = soma das transações com `creditCardMetadata.billForecastDate` igual ao mês (`YYYY-MM`, mês de vencimento) e sem `billId`. Parcelas futuras já vêm como transações `PENDING` com o mês certo. Validado contra faturas fechadas: a soma bate ao centavo.
- **Na previsão, ignorar o pagamento da fatura anterior**, que entra como crédito no ciclo seguinte. Cada conector marca de um jeito (`operationType: PAGAMENTO_FATURA`, categoria `Credit card payment` ou, no Itaú, "PAGAMENTO COM SALDO" como Transfers): ver `isBillPayment`. Estornos de verdade continuam abatendo.
- **`creditData.balanceDueDate` fica desatualizado** (aponta a fatura já vencida) e `balanceCloseDate` vem `null`. O vencimento futuro é estimado pelo dia da última fatura fechada.
- **O MeuPluggy omite algumas transações** (PIX no crédito, antecipações) e algumas só aparecem nas primeiras sincronizações. A previsão da fatura aberta pode ficar abaixo do real; a fatura fechada (`totalAmount`) é sempre a fonte de verdade.
- **Extrato e top recebedores** (`server/src/statement/analysis.ts`): datas de conta corrente são agrupadas no fuso de São Paulo (`localDay`), não em UTC. O recebedor é identificado pelo documento de `paymentData.receiver` (pagador, em entradas), depois CNPJ de `merchant`, depois a descrição sem prefixos empilhados ("Pagamento de Pix QR Code …"). Nomes em CAIXA ALTA são exibidos em formato de título (`displayName`).
- **Pagamento de fatura no extrato nem sempre vem marcado:** às vezes é um Pix comum para o emissor (ex.: "Mercado Pago Instituição de Pagamento", categoria "Transfer - PIX"). O top recebedores o reconhece pelo valor ao centavo + data (±3 dias) de um `payment` das faturas dos cartões cadastrados (`isCardBillPayment`). Transferência para si mesmo: categoria "Same person transfer" ou documento do recebedor igual ao CPF da identidade (`fetchIdentityByItemId`).
- **Sinal do valor:** em conta corrente, use `type` (DEBIT/CREDIT) para o sentido, não o sinal de `amount`.
- **Cache:** `server/src/cache.ts` guarda em memória (10 min) contas, transações, faturas e identidade das rotas de extrato. Reiniciar a API limpa.
- **Parcelamentos** (`server/src/cards/installments.ts`): cada parcela vem como uma transação, inclusive as futuras (`PENDING`, sem `billId`). Agrupar por data/hora da compra (`purchaseDate`) + número de parcelas, nunca por valor: a 1ª parcela costuma ter um centavo a mais. Paga = está numa fatura fechada (`billId`); parcelas mais antigas que a janela buscada são assumidas pagas pelo valor regular. O Itaú muda o `purchaseDate` a cada parcela de anuidade: grupos do mesmo cartão com mesma descrição, nº de parcelas e valor, sem números repetidos, são unidos (`mergeSplitPurchases`).
- **Projeção do mês** (`server/src/projection/`): saídas previstas = faturas do mês (`buildSummary`) + lançamentos manuais (`manual_items`: `monthly` vale do mês de início em diante, `once` só no mês). A tela abre no mês seguinte; `/faturas` continua como alias de `/projecao`.
- **Sugestões de recorrentes:** destinatários pagos em cada um dos 3 últimos meses *fechados* (`recurringPayees`), com o mesmo filtro de saídas do top recebedores (`spending`): sem pagamento de fatura nem transferência para si, senão a fatura entraria duas vezes na projeção. Valor sugerido = mediana mensal. Uma sugestão some quando vira lançamento (`payee_key`) ou é dispensada (`dismissed_suggestions`).
- **Filtro de data em transações:** `fetchAllTransactions` usa `dateFrom`/`dateTo`. Passar `from` dá 400.
- **O `tsx watch` não recarrega o `.env`.** Depois de mudar o arquivo, reiniciar o `npm run dev`.
