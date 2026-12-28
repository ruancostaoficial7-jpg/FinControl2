# FinControl

Aplicação web de gestão financeira pessoal, com frontend em HTML, CSS e JavaScript, API Node.js/Express e PostgreSQL com Row Level Security (RLS).

## Funcionalidades
- Cadastro, login e encerramento de sessão.
- Registro, edição e exclusão de receitas e despesas.
- Resumo mensal, orçamento e gráficos dos últimos seis meses.
- Filtro por mês e impressão/exportação em PDF pelo navegador.
- Perfil, tema, troca de senha e exclusão de conta.

## Estrutura
- `frontend/`: páginas, estilos, scripts e Chart.js.
- `api/`: servidor Express, rotas, autenticação, validação e scripts.
- `db/`: schema PostgreSQL e políticas RLS.
- `docker-compose.yml`: serviços web, API, migração e banco.

## Requisitos
- Docker e Docker Compose (recomendado); ou Node.js 22+ e PostgreSQL 16+.

## Execução com Docker
1. Gere o arquivo de ambiente: `node api/scripts/setup-env.js`.
2. Confira o arquivo `.env` criado e mantenha seus segredos privados.
3. Inicie os serviços: `docker compose up --build`.
4. Acesse `http://localhost:8080`.

Para parar: `docker compose down`. Para preservar os dados, não remova o volume `dbdata`.

## Execução local sem Docker
1. Gere o ambiente com `node api/scripts/setup-env.js`.
2. Configure no `.env` as credenciais do PostgreSQL e crie o banco `financas`.
3. Na pasta `api`, execute `npm install`, depois `npm run migrate` e `npm run dev`.
4. Para servir o frontend, use um servidor estático apontando para `frontend/` e configure o proxy `/api` para `http://localhost:3000`. Alternativamente, defina `SERVE_FRONTEND=true` e abra `http://localhost:3000`.

## Implantação
O frontend isolado pode ser hospedado em serviço estático, mas o sistema completo exige uma API Node.js e PostgreSQL. Em produção, use HTTPS, `COOKIE_SECURE=true`, `APP_ORIGIN` com a origem pública correta e um proxy que encaminhe `/api` para a API. Não publique o arquivo `.env`.

## Testes
O comando `npm test` está configurado, mas uma suíte automatizada ainda precisa ser adicionada ao projeto. Use somente um banco separado para testes de integração.
