import api from './api';

function clean(params = {}) {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null));
}

const post = async (url, body = {}) => (await api.post(url, body)).data;

export async function fetchAdminRequests(params) {
  const { data } = await api.get('/admin/requests', { params: clean(params) });
  return data; // { data, page, limit, total }
}

export const approveRequest = (id, notes) => post(`/admin/requests/${id}/approve`, { notes: notes || null });
export const rejectRequest = (id, notes) => post(`/admin/requests/${id}/reject`, { notes });
export const releaseRequest = (id) => post(`/admin/requests/${id}/release`);
export const checkoutRequest = (id) => post(`/admin/requests/${id}/checkout`);
export const returnRequest = (id, condition) =>
  post(`/admin/requests/${id}/return`, { condition: condition || null });

export async function fetchReturns(params) {
  const { data } = await api.get('/admin/returns', { params: clean(params) });
  return data;
}

export async function fetchStats() {
  const { data } = await api.get('/admin/stats');
  return data;
}

export async function fetchFilterOptions() {
  const { data } = await api.get('/admin/filters');
  return data;
}

// The checkout record can arrive as an object or a one-item list. Handle both.
export function txOf(request) {
  const t = request.transaction;
  return Array.isArray(t) ? t[0] : t;
}

export async function fetchReport(params) {
  const { data } = await api.get('/admin/reports', { params: clean(params) });
  return data;
}

export async function fetchReportRows(params) {
  const { data } = await api.get('/admin/reports/export', { params: clean(params) });
  return data; // { rows: [...] }
}