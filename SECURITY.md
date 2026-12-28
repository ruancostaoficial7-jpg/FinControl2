# Segurança

## Controles implementados no código
| Risco | Controle | Local |
|---|---|---|
| Acesso entre contas | Row Level Security e conexão da API com usuário restrito | `db/schema.sql`, `api/src/db.js` |
| SQL injection | Consultas parametrizadas e validação de entrada | `api/src/routes/`, `api/src/validation.js` |
| XSS | Uso de `textContent` na renderização de lançamentos | `frontend/js/dashboard.js` |
| CSRF | Cookie SameSite, validação de Origin e exigência de JSON | `api/src/app.js`, `api/src/auth.js` |
| Roubo de sessão | Cookie HttpOnly e invalidação por versão de token | `api/src/auth.js` |
| Força bruta | Limites de tentativas nas rotas de autenticação | `api/src/routes/` |
| Exposição de erros | Respostas genéricas para erros internos | `api/src/app.js` |

## Verificação
A estrutura do repositório não inclui atualmente uma suíte de testes automatizados nem relatórios reproduzíveis de auditoria. Portanto, não considere as proteções acima como prova de que o sistema foi auditado ou está livre de vulnerabilidades. Antes de usar dados reais ou publicar em produção, execute testes de autenticação, autorização, isolamento RLS, validação, sessão e configuração HTTPS.

## Limitações conhecidas
- A segurança depende de a API usar o usuário PostgreSQL restrito `app_user`; nunca use a conta administradora na variável `DATABASE_URL`.
- Não há confirmação de e-mail, recuperação de senha nem autenticação em dois fatores.
- O limite de tentativas é mantido em memória e reinicia quando a API é reiniciada.
- O cadastro pode revelar se um e-mail já está em uso.
- Nenhum controle isolado garante ausência de falhas.

## Boas práticas de implantação
- Use HTTPS e defina `COOKIE_SECURE=true`.
- Defina `APP_ORIGIN` com a origem exata do frontend.
- Guarde `.env` fora do Git e use segredos fortes e exclusivos.
- Mantenha Node.js, PostgreSQL e dependências atualizados.
- Restrinja o acesso ao banco e faça backups protegidos.

## Relato de vulnerabilidade
Não publique detalhes de uma falha explorável em uma issue pública. Use os recursos privados de segurança do GitHub.
