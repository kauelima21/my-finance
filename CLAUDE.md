# My Finance

Painel pessoal de finanças. O back consome a API da Pluggy (conector MeuPluggy) e o front mostra os dados. Projeto pessoal, sem relação com a TOTVS: as trilhas, o Jira e as regras de CHANGELOG do CLAUDE.md global não se aplicam aqui.

## Comandos

- `npm run dev`: sobe a API (tsx watch, :3333) e o front (Vite, :5173) com concurrently
- `npm run typecheck` / `npm run build`: rodam nos dois workspaces
- `npm run lint -w web`: oxlint

Antes de dar algo como pronto, rodar `typecheck` e `build`.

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
- Layout (preferência do usuário): listas e formulários nunca dividem a mesma tela. Criar/editar abre num `Dialog`, acionado por um botão no cabeçalho da seção. As ações de cada linha (renomear, remover…) ficam num `ActionMenu` (⋯), não em cliques escondidos. Status só aparece quando pede atenção; o estado saudável não mostra selo.
- CSS próprio, quando inevitável, vai em CSS Module ao lado do componente (ex.: `ConnectionList.module.css`).
- Componentes em `@primer/react/deprecated` (ex.: `Flash`) não devem ser usados; preferir o substituto (ex.: `Banner`).
- Código em inglês; textos da UI, docs e conversa em pt-BR.

## Gotchas da Pluggy

- **Não dá para listar items:** `GET /items` responde 405 e o `fetchAllItems()` do SDK falha. Os IDs vêm do usuário e ficam no SQLite.
- **O conector de toda conexão MeuPluggy se chama "MeuPluggy"**, então ele não identifica o banco. O nome exibido é o `label` do item (padrão: nome da conta corrente).
- **`balance` de conta `CREDIT`:** pela documentação, é o saldo da fatura aberta, não a fatura a pagar no mês. Depois do fechamento, o valor certo é o `totalAmount` da fatura mais recente em `fetchCreditCardBills`. Em conectores Open Finance, `balance` é o limite usado e pode incluir parcelas futuras.
- **`creditData.balanceDueDate` pode vir desatualizado** (vencimento já passado). `balanceCloseDate` vem `null` em Open Finance. Tratar todo campo de `creditData` como opcional.
- **O MeuPluggy omite algumas transações de cartão** (PIX no crédito, antecipações) e algumas só aparecem nas primeiras sincronizações. Não reconstruir o total da fatura somando transações.
- **O `tsx watch` não recarrega o `.env`.** Depois de mudar o arquivo, reiniciar o `npm run dev`.
