# Publicação do FinControl

## Arquitetura
- Render: hospeda a aplicação Node.js e serve frontend e API na mesma origem.
- SQLite: armazena contas e movimentações em um arquivo local.
- Disco persistente: mantém o arquivo do banco após reinicializações e novos deploys.
- HTTPS e cookies seguros: ativados na configuração de produção.

## Publicação no Render
1. Importe o repositório no Render como Blueprint usando `render.yaml`.
2. Revise o serviço e o disco persistente apresentados pelo Blueprint antes de confirmar.
3. O serviço usa `DB_PATH=/var/data/fincontrol.sqlite`; o disco é montado em `/var/data`.
4. O Render gera automaticamente o segredo `JWT_SECRET`.
5. Faça o deploy e verifique `https://SEU-ENDERECO/api/health`. A resposta esperada é `{"ok":true}`.
6. Teste cadastro, saída, login, perfil e movimentações com contas fictícias.

## Custos e persistência
O arquivo SQLite só é persistente se estiver dentro de um disco persistente montado no serviço. Discos persistentes e os planos necessários podem gerar cobrança; confira o preço exibido no painel antes de confirmar a criação. Não aprove recursos pagos sem autorização do responsável pela conta.

## Segurança
- Não use dados bancários reais durante os testes.
- Não publique o arquivo SQLite, o arquivo `.env`, senhas ou tokens.
- SQLite não oferece Row Level Security como PostgreSQL. Por isso, as rotas filtram explicitamente cada consulta pelo identificador do usuário autenticado. Essa separação precisa ser coberta por testes sempre que novas rotas forem adicionadas.
- Configure cópias de segurança do arquivo do banco antes de guardar dados importantes.
