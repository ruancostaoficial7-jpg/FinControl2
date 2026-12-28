# FinControl

<div align="center">

## 💰 ACESSE O FINCONTROL

### [👉 ABRIR O SITE — fincontrol-ruancosta-y7jq.onrender.com](https://fincontrol-ruancosta-y7jq.onrender.com/)

**Aplicação online:** https://fincontrol-ruancosta-y7jq.onrender.com/

</div>

---

Aplicação web de finanças pessoais, com foco em segurança.

## Funcionalidades
- Cadastro e login; cada pessoa vê apenas os próprios dados
- Receitas e despesas: criar, editar e apagar
- Gráficos: últimos 6 meses e despesas por categoria
- Filtro por mês e exportação em PDF (pela impressão do navegador)
- Ajustes: nome, orçamento mensal, tema claro/escuro, troca de senha, exclusão da conta

## Tecnologias
HTML, CSS e JavaScript puro no frontend (Chart.js) · API em Node.js/Express · PostgreSQL com Row Level Security

```
navegador ──> web (nginx: HTML/CSS/JS) ──/api──> api (Node) ──> db (PostgreSQL + RLS)
```

```
frontend/   páginas, estilos e scripts
api/        API REST (rotas em src/routes, testes em test/)
db/         schema.sql: tabelas, políticas de RLS e permissões
.github/    testes e scans automáticos
```

## Como rodar com Docker
Precisa de Docker e Node.js 22.

```bash
node api/scripts/setup-env.js     # cria o .env com senhas aleatórias
docker compose up --build
```
Abra http://localhost:8080

## Como rodar sem Docker
Precisa de Node.js 22 e PostgreSQL 16.

1. `node api/scripts/setup-env.js`
2. No `.env`, ajuste a senha de `ADMIN_DATABASE_URL` para a do seu PostgreSQL e crie o banco `financas`.
3. Rode:
```bash
cd api
npm install
npm run migrate
npm run dev
``
Abra http://localhost:3000

## Testes
Use um banco **separado, só para testes**, porque eles gravam dados nele.

```bash
cd api
ADMIN_DATABASE_URL=postgres://postgres:SENHA@localhost:5432/financas_teste \\
APP_DB_PASSWORD=A_MESMA_DO_SEU_ENV npm test
``
`APP_DB_PASSWORD` precisa ser a mesma do `.env`: o usuário `app_user` vale para o servidor PostgreSQL inteiro.

## Segurança
Detalhes, resultados dos scans e limitações em [SECURITY.md](SECURITY.md).

## Colocando na internet
O GitHub Pages **não** serve para este projeto, pois ele só hospeda arquivos estáticos. É preciso um
serviço que rode Node.js e um PostgreSQL. Em produção use HTTPS, `COOKIE_SECURE=true` e
`APP_ORIGIN` com o endereço real do site, e mantenha frontend e `/api` no mesmo domínio.
