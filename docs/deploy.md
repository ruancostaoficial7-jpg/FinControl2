# Publicação do FinControl

## Arquitetura preparada
- Render: hospeda a aplicação Node.js e serve o frontend e a API na mesma origem.
- PostgreSQL gerenciado: armazena contas e movimentações.
- HTTPS e cookies seguros: ativados por padrão na configuração de produção.

## Pré-requisito externo
O deploy depende de uma instância PostgreSQL gerenciada. Crie um banco PostgreSQL no provedor escolhido (por exemplo, Neon) e obtenha:
- URL administrativa (proprietário/owner), para executar a migração.
- URL de conexão do banco com SSL, que será usada pela aplicação após a migração.

Não coloque URLs, senhas ou tokens no GitHub, em issues ou em mensagens públicas.

## Publicação no Render
1. Importe este repositório no Render como Blueprint usando o arquivo `render.yaml`.
2. O Blueprint cria o serviço web `fincontrol-ruancosta` no plano gratuito.
3. Nas variáveis do serviço, informe `ADMIN_DATABASE_URL` com a URL administrativa do PostgreSQL e `DATABASE_URL` com a URL de conexão da aplicação. Ambas devem usar SSL.
4. Confirme que `APP_ORIGIN` corresponde exatamente ao endereço público do serviço Render. Se o nome público tiver sido alterado por indisponibilidade, ajuste essa variável.
5. Faça o primeiro deploy. O comando de inicialização aplica o schema e cria/atualiza o papel restrito `app_user` antes de iniciar a API.
6. Verifique `https://SEU-ENDERECO/api/health`. A resposta esperada é `{"ok":true}`.
7. Teste cadastro, saída, login e isolamento de dados com contas de teste. Não use dados bancários reais.

## Importante
- O serviço gratuito do Render pode entrar em suspensão após inatividade e demorar para acordar.
- A disponibilidade e as condições dos planos gratuitos dos provedores podem mudar.
- O banco é externo ao Render; configure backup e retenção antes de guardar dados importantes.
- Nunca publique o arquivo `.env` nem credenciais de banco.
- A migração automática no início do serviço é conveniente para a primeira publicação; em produção com múltiplas instâncias, migrações devem ser executadas como etapa controlada separada.
