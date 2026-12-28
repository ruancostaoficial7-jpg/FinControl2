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
- `api/`: servidor Express, rotas, autenticação, validação, testes e scripts.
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
3. Para servir frontend e API na mesma origem, ajuste `APP_ORIGIN=http://localhost:3000`, `COOKIE_SECURE=false` e `SERVE_FRONTEND=true` no `.env`.
4. Na pasta `api`, execute `npm install`, depois `npm run migrate` e `npm run dev`.
5. Abra `http://localhost:3000`.

## Testes
Na pasta `api`, execute `npm test`. Os testes atuais cobrem validações de entrada; testes de integração com PostgreSQL e autenticação ainda precisam ser ampliados. Use sempre um banco separado para testes de integração.

## Implantação
O frontend isolado pode ser hospedado em serviço estático, mas o sistema completo exige uma API Node.js e PostgreSQL. O GitHub Pages, sozinho, não executa o backend nem fornece o banco. Em produção, use HTTPS, `COOKIE_SECURE=true`, `APP_ORIGIN` com a origem pública correta e um proxy que encaminhe `/api` para a API. Não publique o arquivo `.env`.

## Publicação hospedada
A configuração inicial de hospedagem está em `render.yaml` e `docs/deploy.md`. O serviço Render serve frontend e API na mesma origem. É necessário conectar um PostgreSQL gerenciado e configurar as variáveis secretas descritas no guia. O primeiro deploy não é automático apenas por enviar código ao GitHub: a criação do serviço e a vinculação do banco exigem acesso ao painel do provedor.
