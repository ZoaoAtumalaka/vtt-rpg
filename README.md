# VTTetas

Mesa virtual em Next.js, React e TypeScript. Usa Prisma com PostgreSQL e Supabase para autenticação, arquivos e eventos em tempo real.

## Ambiente local

Use Node.js 24 e npm. A partir da raiz do projeto, configure as variáveis do seu ambiente de desenvolvimento. Não versione arquivos de ambiente.

| Arquivo | Variáveis |
| --- | --- |
| `.env` | `DATABASE_URL` para o PostgreSQL do projeto. A configuração do Prisma carrega este arquivo. |
| `.env.local` | `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` |
| `.env.local` | Credenciais do servidor `SUPABASE_SECRET_KEY` ou `SUPABASE_SERVICE_ROLE_KEY`, além de `VTT_FICHA_SIGNING_KEY` para as fichas |

Use o mesmo projeto Supabase no banco e na aplicação. Para subir o ambiente com uma base existente, rode

```sh
npm ci
npx prisma migrate status --config prisma7.config.ts
npm run dev
```

Abra [localhost:3000](http://localhost:3000). A instalação e o build geram o cliente do Prisma automaticamente. Depois de editar o schema, use `npm run generate`. Isso não altera o banco.

## Validação e publicação

- `npm test` executa os testes, incluindo simulações de PostgreSQL local com PGlite.
- `npm run lint` verifica o código com ESLint.
- `npm run check` gera o cliente, roda lint, testes, TypeScript e build de produção.
- `npm run start` serve o build de produção localmente.

Antes do deploy, confira a base apontada por `DATABASE_URL`. Se houver migrations pendentes, revise o SQL e aplique as aprovadas com `npx prisma migrate deploy --config prisma7.config.ts`. Em caso de falha, investigue a primeira mensagem de erro antes de repetir. O build não executa migrations.

## Teste manual da mesa

1. Em uma base de testes, abra a mesma cena como mestre e com dois jogadores em perfis separados.
2. Mova peças diferentes ao mesmo tempo. Confira as duas posições depois de atualizar. Em duas abas do mesmo jogador, tente mover a mesma peça a partir da mesma posição. A segunda alteração deve sinalizar conflito.
3. Abra a ficha lateral, ajuste um recurso e confira na ficha completa. Alterne personagens e confira se os favoritos estão separados.
4. Teste os modos de dano de uma arma, o histórico e uma rolagem secreta do mestre. Confira a visibilidade em cada perfil.
5. Simule uma queda de rede e reconexão. Confira a cena e o histórico antes de repetir qualquer ação.
6. Confira a disposição do painel no celular, no desktop e em tela cheia.
