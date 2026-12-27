# Segurança

## Proteções

| Risco | Proteção | Onde |
|---|---|---|
| Um usuário ver dados de outro | Row Level Security; a API conecta com um usuário sem poder de ignorá-lo | `db/schema.sql`, `api/src/db.js` |
| SQL injection | Consultas parametrizadas e validação (zod) | `api/src/routes`, `api/src/validation.js` |
| XSS | `textContent` (nunca `innerHTML`) e Content Security Policy | `frontend/js`, `frontend/nginx.conf` |
| CSRF | Cookie `SameSite=Strict`, conferência de `Origin` e exigência de JSON | `api/src/app.js`, `api/src/auth.js` |
| Roubo de sessão | Cookie `HttpOnly`, expira em 2h, invalidado ao sair ou trocar a senha | `api/src/auth.js` |
| Força bruta | Limite de tentativas e senha com bcrypt | `api/src/routes` |
| Vazamento de erros | Erros internos viram mensagem genérica | `api/src/app.js` |

## Resultados dos scans (27/12/2026, ambiente local)

- **Testes automatizados:** 18 de 18 passaram. Com o RLS desligado de propósito, os testes de isolamento falham, como deveriam.
- **npm audit:** 0 vulnerabilidades conhecidas.
- **sqlmap:** nenhum parâmetro testado foi considerado injetável (login, filtros de mês e novo lançamento).
- **Semgrep** (regras do repositório semgrep-rules): 8 avisos, nenhum uma falha explorável: senhas de exemplo
  no `openapi.yaml`, uso de `confirm()`, um seletor confundido com jQuery, imagens Docker sem hash fixo e
  repasse do cabeçalho `Host` no nginx (este foi removido).
- **OWASP ZAP** (varredura ativa autenticada):

| Alerta | Avaliação |
|---|---|
| "SQL Injection - SQLite" no login (alto) | Falso positivo: o banco é PostgreSQL, a senha não entra em SQL e o tempo de resposta não muda com o ataque (~0,3 s) |
| Falta de token anti-CSRF | A proteção é feita por `SameSite=Strict` + `Origin` + JSON |
| CSP incompleta na página 404 | Corrigido depois da varredura |
| XSS em resposta JSON | A resposta é JSON com `nosniff` e a tela usa `textContent` |

## Limitações conhecidas
- O RLS protege contra erros na API (como esquecer um filtro). Quem roubar a senha do `app_user` ou
  executar código na API consegue se passar por qualquer usuário.
- O cadastro revela que um e-mail já está em uso. Evitar isso exige confirmação por e-mail.
- Não há confirmação de e-mail, recuperação de senha nem segundo fator (2FA).
- O limite de tentativas fica na memória: zera ao reiniciar a API.
- Nenhum scan garante que não existam falhas. Não guarde dados reais sem revisar o deploy.

## Encontrou uma falha?
Abra um "Security advisory" privado na aba Security do repositório.
