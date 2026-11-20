import api from './api';

// kind is 'equipment' or 'facility'
const path = (kind) => (kind === 'facility' ? '/facilities' : '/equipment');

// Remove empty values so they are not sent as ?search=&category_id=
function clean(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== false)
  );
}

// Turn an Axios error into one readable sentence.
export function errorMessage(err, fallback = 'Something went wrong.') {
  const data = err?.response?.data;
  if (!data) {
    return err?.message === 'Network Error'
      ? 'Cannot reach the server. Is the backend running?'
      : fallback;
  }
  const detail = data.details?.map((d) => d.message).join(' ');
  return detail ? `${data.message} ${detail}` : data.message || fallback;
}

export async function listItems(kind, params) {
  const { data } = await api.get(path(kind), { params: clean(params) });
  return data; // { data, page, limit, total }
}

export async function getItem(kind, id) {
  const { data } = await api.get(`${path(kind)}/${id}`);
  return data;
}

export async function createItem(kind, payload) {
  const { data } = await api.post(path(kind), payload);
  return data;
}

export async function updateItem(kind, id, payload) {
  const { data } = await api.put(`${path(kind)}/${id}`, payload);
  return data;
}

export async function deactivateItem(kind, id) {
  const { data } = await api.delete(`${path(kind)}/${id}`);
  return data;
}

// ---------- Categories ----------
export async function listCategories(includeInactive = false) {
  const { data } = await api.get('/categories', {
    params: includeInactive ? { include_inactive: 'true' } : {},
  });
  return data; // { data: [...] }
}

export async function createCategory(name) {
  const { data } = await api.post('/categories', { name });
  return data;
}

export async function updateCategory(id, fields) {
  const { data } = await api.put(`/categories/${id}`, fields);
  return data;
}