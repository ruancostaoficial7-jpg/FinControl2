# Backups do FinControl

## Rotina implementada

O comando `npm run backup` cria um snapshot consistente do SQLite com `VACUUM INTO`, verifica o arquivo com `PRAGMA integrity_check` e remove o arquivo recém-criado se a verificação falhar. A retenção padrão é de 14 dias e pode ser ajustada com `BACKUP_RETENTION_DAYS` (1 a 365).

## Variáveis

- `DB_PATH`: caminho do banco SQLite.
- `BACKUP_DIR`: diretório de destino (padrão `./backups`).
- `BACKUP_RETENTION_DAYS`: retenção (padrão 14).

## Agendamento

Em produção, configure um Render Cron Job diário para executar `npm run backup`, usando a mesma imagem, branch e o mesmo disco persistente montado no serviço web e no job. Configure `DB_PATH` e `BACKUP_DIR` dentro do volume persistente. **Não execute em produção antes de anexar e montar o disco persistente.** Arquivos salvos no filesystem efêmero do plano Free também serão perdidos. O job Cron e o disco podem gerar custos; não foram contratados nem ativados.

## Recuperação

1. Pare o serviço web.
2. Preserve o banco atual antes de substituí-lo.
3. Escolha um backup verificado.
4. Copie-o para o caminho de `DB_PATH`.
5. Reinicie e confira login, lançamentos e totais.

O script grava no mesmo volume e não protege contra perda ou exclusão desse volume. Para isso, ainda é necessária uma segunda cópia externa criptografada e um teste de restauração periódico.
