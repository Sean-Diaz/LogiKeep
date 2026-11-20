import api from './api';

export async function listUsers(params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const { data } = await api.get('/profiles', { params: clean });
  return data; // { data, page, limit, total }
}

export async function updateUser(id, fields) {
  const { data } = await api.patch(`/profiles/${id}`, fields);
  return data;
}