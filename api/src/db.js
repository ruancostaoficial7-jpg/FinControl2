import pg from 'pg';

export function createDb(connectionString) {
  const pool = new pg.Pool({ connectionString, max: 10, statement_timeout: 5000 });
  pool.on('error', (error) => console.error('Erro no pool:', error.message));

  return {
    query: (text, params) => pool.query(text, params),

    // Toda consulta de dados passa por aqui: o RLS só libera as linhas de userId.
    // set_config(..., true) vale apenas até o fim da transação, então o id
    // não "vaza" para a próxima requisição que reutilizar a conexão do pool.
    async withUser(userId, work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT set_config('app.user_id', $1, true)", [userId]);
        const result = await work(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    // Se alguém configurar a API com um usuário que ignora o RLS, ela nem sobe.
    async assertSafeRole() {
      const { rows } = await pool.query(`
        SELECT r.rolsuper OR r.rolbypassrls
               OR EXISTS (SELECT 1 FROM pg_tables t
                          WHERE t.schemaname = 'app'
                            AND pg_has_role(current_user, t.tableowner, 'MEMBER')) AS unsafe
        FROM pg_roles r WHERE r.rolname = current_user`);
      if (rows[0].unsafe) {
        throw new Error('DATABASE_URL usa um usuário que ignora o RLS. Use o app_user.');
      }
    },

    close: () => pool.end(),
  };
}
