import api from './api';

export async function createRequest(payload) {
  const { data } = await api.post('/requests', payload);
  return data;
}

export async function listMyRequests(params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const { data } = await api.get('/requests/mine', { params: clean });
  return data; // { data, page, limit, total }
}

export async function cancelRequest(id) {
  const { data } = await api.post(`/requests/${id}/cancel`);
  return data;
}

// "Chair x 2, Basketball Court x 1"
export function describeItems(request) {
  const items = request.items || [];
  if (items.length === 0) return '-';
  return items
    .map((i) => `${i.equipment?.name || i.facility?.name || 'Item'} x ${i.quantity}`)
    .join(', ');
}