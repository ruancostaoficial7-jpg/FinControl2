# FinControl

Aplicação de controle financeiro com frontend responsivo, API Node.js/Express e banco SQLite.

## Recursos
- Cadastro, login e encerramento de sessão.
- Senhas armazenadas com hash bcrypt.
- Sessões assinadas com JWT em cookie HttpOnly.
- Perfil e orçamento mensal.
- Cadastro, edição, exclusão e resumo de receitas e despesas.
- Consultas isoladas por usuário e validação de entrada.
- Limitação de tentativas e cabeçalhos de segurança.

## Executar localmente
Requer Node.js 22.13 ou superior.

```bash
cd api
npm ci
cp ../.env.example ../.env
npm run migrate
npm start
```

A API usa `DB_PATH` para localizar o arquivo SQLite (padrão: `./data/fincontrol.sqlite`). Configure um `JWT_SECRET` aleatório com pelo menos 32 caracteres. Para desenvolvimento, defina `COOKIE_SECURE=false`.

## Testes
```bash
cd api
npm test
```

## Publicação
Consulte [docs/deploy.md](docs/deploy.md). Na Render, é necessário um disco persistente para preservar o arquivo SQLite. Revise eventuais custos antes de criar recursos.
