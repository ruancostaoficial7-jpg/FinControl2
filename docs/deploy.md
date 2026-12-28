# Publicação do FinControl

## Arquitetura preparada
- Render: hospeda a aplicação Node.js e serve o frontend e a API na mesma origem.
- PostgreSQL gerenciado: armazena contas e movimentações.
- HTTPS e cookies seguros: ativados por padrão na configuração de produção.

## Pré-requisito externo
É necessário um PostgreSQL gerenciado (por exemplo, Neon). A conta do provedor de hospedagem e do banco deve ser administrada pelo responsável adulto, conforme os termos de idade de cada serviço. Não coloque URLs, senhas ou tokens no GitHub, em issues ou em mensagens públicas.

Tenha em mãos:
- URL administrativa do PostgreSQL com SSL, para executar a migração.
- Uma senha forte e exclusiva para o papel restrito `app_user`.
- URL de conexão do banco usando o usuário `app_user` e essa mesma senha, com SSL.

## Publicação no Render
1. Importe este repositório no Render como Blueprint usando o arquivo `render.yaml`.
2. O Blueprint cria o serviço web `fincontrol-ruancosta` no plano gratuito.
3. Nas variáveis do serviço, configure:
   - `ADMIN_DATABASE_URL`: URL administrativa do PostgreSQL.
   - `APP_DB_PASSWORD`: senha forte escolhida para o papel `app_user`.
   - `DATABASE_URL`: URL de conexão PostgreSQL usando o usuário `app_user` e exatamente a senha informada em `APP_DB_PASSWORD`.
4. Use URLs com SSL e codifique caracteres especiais da senha no formato URL (percent-encoding).
5. Confirme que `APP_ORIGIN` corresponde exatamente ao endereço público do serviço Render. Se o nome público tiver sido alterado, ajuste essa variável.
6. Faça o primeiro deploy. O comando de inicialização aplica o schema e cria/atualiza o papel restrito `app_user` antes de iniciar a API.
7. Verifique `https://SEU-ENDERECO/api/health`. A resposta esperada é `{"ok":true}`.
8. Teste cadastro, saída, login e isolamento de dados com contas de teste. Não use dados bancários reais.

## Importante
- O serviço gratuito do Render pode entrar em suspensão após inatividade e demorar para acordar.
- A disponibilidade e as condições dos planos gratuitos dos provedores podem mudar.
- O banco é externo ao Render; configure backup e retenção antes de guardar dados importantes.
- Nunca publique o arquivo `.env` nem credenciais de banco.
- A migração automática no início do serviço é conveniente para a primeira publicação; em produção com múltiplas instâncias, migrações devem ser executadas como etapa controlada separada.
