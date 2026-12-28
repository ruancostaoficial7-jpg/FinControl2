// Única parte do frontend que conversa com a API.
export async function api(path, method = 'GET', body) {
  const options = { method, credentials: 'same-origin', headers: {} };
  if (method !== 'GET') {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body ?? {});
  }

  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. O cadastro e o login precisam de uma API ativa no mesmo domínio do site. O GitHub Pages, sozinho, não executa esse serviço.',
    );
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'Não foi possível completar a ação. Tente novamente.');
    error.status = response.status;
    throw error;
  }
  return data;
}
