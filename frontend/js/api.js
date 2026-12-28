// Única parte do frontend que conversa com a API.
const API_BASE_URL = 'https://fincontrol-ruancosta-y7jq.onrender.com/api';

export async function api(path, method = 'GET', body) {
  const options = { method, credentials: 'include', headers: {} };
  if (method !== 'GET') {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body ?? {});
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new Error(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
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
