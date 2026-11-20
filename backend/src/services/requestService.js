import { supabaseAdmin } from '../config/supabase.js';
import { httpError, dbError } from '../utils/httpError.js';
import { getRange, cleanSearch } from '../utils/query.js';

// A request together with its items and their names.
const SELECT =
  '*, items:borrow_request_items(id, quantity, equipment:equipment(id, name), facility:facilities(id, name))';

export async function createRequest(studentId, input) {
  const { data, error } = await supabaseAdmin.rpc('create_borrow_request', {
    p_student_id: studentId, // always the logged-in user, never taken from the request body
    p_purpose: input.purpose ?? null,
    p_borrow_date: input.borrow_date,
    p_expected_return: input.expected_return,
    p_items: input.items,
  });
  if (error) throw dbError(error);
  return data; // the new request id
}

export async function getRequest(id) {
  const { data, error } = await supabaseAdmin.from('borrow_requests').select(SELECT).eq('id', id).single();
  if (error) throw dbError(error);
  return data;
}

export async function listMine(studentId, { status, search, from, to, page, limit }) {
  // Flip late items to 'overdue' first. Safe to run many times.
  await supabaseAdmin.rpc('mark_overdue_requests');
  const empty = { data: [], page, limit, total: 0 };

  // If the student searched an item name, find the requests that contain it.
  let requestIds = null;
  if (search) {
    const s = cleanSearch(search);
    const [eq, fac] = await Promise.all([
      supabaseAdmin.from('equipment').select('id').ilike('name', `%${s}%`).limit(100),
      supabaseAdmin.from('facilities').select('id').ilike('name', `%${s}%`).limit(100),
    ]);
    for (const r of [eq, fac]) if (r.error) throw dbError(r.error);

    const parts = [];
    if (eq.data.length) parts.push(`equipment_id.in.(${eq.data.map((r) => r.id).join(',')})`);
    if (fac.data.length) parts.push(`facility_id.in.(${fac.data.map((r) => r.id).join(',')})`);
    if (parts.length === 0) return empty;

    const { data, error } = await supabaseAdmin
      .from('borrow_request_items')
      .select('request_id')
      .or(parts.join(','));
    if (error) throw dbError(error);
    requestIds = [...new Set(data.map((r) => r.request_id))];
    if (requestIds.length === 0) return empty;
  }

  let query = supabaseAdmin
    .from('borrow_requests')
    .select(SELECT, { count: 'exact' })
    .eq('student_id', studentId); // always the logged-in student

  if (status === 'active') query = query.in('status', ['borrowed', 'overdue']);
  else if (status) query = query.eq('status', status);
  if (requestIds) query = query.in('id', requestIds);
  if (from) query = query.gte('borrow_date', from);
  if (to) query = query.lte('borrow_date', to);

  const { from: start, to: end } = getRange(page, limit);
  const { data, count, error } = await query.order('created_at', { ascending: false }).range(start, end);
  if (error) throw dbError(error);
  return { data, page, limit, total: count };
}

export async function cancelRequest(id, studentId) {
  const { error } = await supabaseAdmin.rpc('cancel_borrow_request', {
    p_request_id: id,
    p_student_id: studentId,
  });
  if (error) throw dbError(error);
  return getRequest(id);
}

// A student may only read their own request. Admins may read any.
export function assertCanView(request, user) {
  if (request.student_id !== user.id && user.role !== 'admin') {
    throw httpError(404, 'Record not found.');
  }
}