# Publicação do FinControl

## Arquitetura
- Render: hospeda a aplicação Node.js e serve frontend e API na mesma origem.
- SQLite: armazena contas e movimentações em um arquivo local.
- HTTPS e cookies seguros: ativados na configuração de produção.

## Publicação de demonstração gratuita
1. Importe o repositório no Render como Blueprint usando `render.yaml`.
2. O serviço é criado no plano gratuito e usa `DB_PATH=./data/fincontrol.sqlite`.
3. O Render gera automaticamente o segredo `JWT_SECRET`.
4. Faça o deploy e verifique `https://SEU-ENDERECO/api/health`. A resposta esperada é `{"ok":true}`.
5. Teste cadastro, saída, login, perfil e movimentações usando somente dados fictícios.

## Atenção: persistência e custos
A configuração gratuita serve apenas para demonstração. O armazenamento de serviços gratuitos da Render é temporário: reinicializações, suspensão ou novo deploy podem apagar o arquivo SQLite e todas as contas cadastradas.

A Render informa que discos persistentes só podem ser anexados a serviços pagos; o disco é cobrado separadamente (atualmente US$ 0,25 por GB/mês) e o serviço web pago começa em US$ 7/mês. Consulte os valores atuais no painel antes de qualquer contratação. Não altere para um plano pago nem crie disco sem autorização do responsável pela conta.

Para usar o FinControl com dados que precisam ser preservados, primeiro configure armazenamento persistente em um serviço pago ou escolha outro provedor com armazenamento durável. Faça backup antes de guardar qualquer informação importante.

## Segurança
- Não use dados bancários reais durante os testes.
- Não publique o arquivo SQLite, o arquivo `.env`, senhas ou tokens.
- SQLite não oferece Row Level Security como PostgreSQL. As rotas filtram explicitamente cada consulta pelo identificador do usuário autenticado; novos endpoints devem manter esse padrão e receber testes de isolamento.
