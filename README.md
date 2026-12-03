# Portfólio — Gustavo Reis

Portfólio pessoal de desenvolvimento web: https://portifoliogustavo-six.vercel.app

## Stack

- [Next.js](https://nextjs.org) (App Router) + React + TypeScript
- Tailwind CSS, com as cores do tema em variáveis CSS (claro/escuro via `next-themes`)
- Framer Motion para animações
- [Resend](https://resend.com) para o envio do formulário de contato

## Rodando localmente

```bash
npm install
npm run dev
```

Para o formulário de contato funcionar, crie um arquivo `.env.local` com as seguintes variáveis:

| Variável             | Obrigatória | Descrição                                                       |
| -------------------- | ----------- | --------------------------------------------------------------- |
| `RESEND_API_KEY`     | sim         | Chave da API do Resend                                          |
| `CONTACT_TO_EMAIL`   | sim         | Email que recebe as mensagens                                   |
| `CONTACT_FROM_EMAIL` | não         | Remetente; padrão `Portfolio <onboarding@resend.dev>`           |

## Estrutura

```
app/            rotas (páginas, metadata e a API /api/contact)
components/     componentes de interface
hooks/          hooks React reutilizáveis
lib/            dados e configuração (projetos, info do site, regras do contato)
public/         imagens e ícones
```

Para adicionar um projeto, edite `lib/projects.ts` e coloque a capa em `public/projects/`.

## Scripts

- `npm run dev`: servidor de desenvolvimento
- `npm run build`: build de produção
- `npm run lint`: ESLint
