# My Finance

Painel pessoal de finanças sobre a API da [Pluggy](https://pluggy.ai), usando o conector **MeuPluggy**. O objetivo principal é mostrar quanto será pago de fatura de cartão no mês, no total e por cartão. O app do MeuPluggy não mostra isso.

## Stack

- **Back:** Node + [Hono](https://hono.dev) + [pluggy-sdk](https://github.com/pluggyai/pluggy-node) + zod
- **Front:** Vite + React + TypeScript + [Primer](https://primer.style) (design system do GitHub)
- **Repo:** npm workspaces (`server/` e `web/`)

## Pré-requisitos

- Node 22.9 ou mais recente
- Uma aplicação no [dashboard da Pluggy](https://dashboard.pluggy.ai). A aplicação de desenvolvimento, gratuita, já acessa os seus dados reais pelo MeuPluggy.
- O ID do item MeuPluggy conectado à aplicação

## Configuração

```sh
npm install
cp .env.example .env
```

Preencha o `.env`:

| Variável | Descrição |
|---|---|
| `PLUGGY_CLIENT_ID` | Client ID da aplicação na Pluggy |
| `PLUGGY_CLIENT_SECRET` | Client Secret da aplicação na Pluggy |
| `PLUGGY_ITEM_ID` | ID do item MeuPluggy. A API não lista items, então o ID vem do dashboard ou do Pluggy Connect |
| `PORT` | Porta da API (padrão `3333`) |

## Uso

```sh
npm run dev         # API em :3333 e front em :5173 (o front faz proxy de /api)
npm run typecheck
npm run build
```

Para conferir se as credenciais e o item estão ok, abra `http://localhost:5173` ou chame `GET /api/health`.

## Segurança

As credenciais da Pluggy dão acesso aos seus dados financeiros. Elas ficam só no back, no `.env`, que não é versionado. O front nunca fala com a Pluggy diretamente.
