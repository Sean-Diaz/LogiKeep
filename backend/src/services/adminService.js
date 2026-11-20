import { supabaseAdmin } from '../config/supabase.js';
import { httpError, dbError } from '../utils/httpError.js';
import { cleanSearch, getRange } from '../utils/query.js';

// borrow_requests has 3 links to profiles, so we name the one we want.
const STUDENT =
  'student:profiles!borrow_requests_student_id_fkey(id, full_name, student_id, program, year_section, email)';
const ITEMS =
  'items:borrow_request_items(id, quantity, equipment:equipment(id, name), facility:facilities(id, name))';
const TX = 'transaction:borrow_transactions(id, checked_out_at, due_date, status)';
const SELECT = `*, ${STUDENT}, ${ITEMS}, ${TX}`;

const markOverdue = () => supabaseAdmin.rpc('mark_overdue_requests');

export async function getRequest(id) {
  const { data, error } = await supabaseAdmin.from('borrow_requests').select(SELECT).eq('id', id).single();
  if (error) throw dbError(error);
  return data;
}

export async function listRequests({ status, search, course, item, from, to, page, limit }) {
  await markOverdue();
  const empty = { data: [], page, limit, total: 0 };

  // Step 1: which students match the search and course?
  let studentIds = null;
  if (search || course) {
    let q = supabaseAdmin.from('profiles').select('id').limit(100);
    if (course) q = q.ilike('program', cleanSearch(course));
    if (search) {
      const s = cleanSearch(search);
      q = q.or(`full_name.ilike.%${s}%,student_id.ilike.%${s}%,email.ilike.%${s}%`);
    }
    const { data, error } = await q;
    if (error) throw dbError(error);
    studentIds = data.map((p) => p.id);
    if (studentIds.length === 0) return empty;
  }

  // Step 2: which requests contain the chosen item?
  let requestIds = null;
  if (item) {
    const [kind, id] = item.split(':');
    const column = kind === 'facility' ? 'facility_id' : 'equipment_id';
    const { data, error } = await supabaseAdmin.from('borrow_request_items').select('request_id').eq(column, id);
    if (error) throw dbError(error);
    requestIds = [...new Set(data.map((r) => r.request_id))];
    if (requestIds.length === 0) return empty;
  }

  let query = supabaseAdmin.from('borrow_requests').select(SELECT, { count: 'exact' });
  if (status === 'active') query = query.in('status', ['borrowed', 'overdue']);
  else if (status) query = query.eq('status', status);
  if (studentIds) query = query.in('student_id', studentIds);
  if (requestIds) query = query.in('id', requestIds); //double this if error
  if (from) query = query.gte('borrow_date', from);
  if (to) query = query.lte('borrow_date', to);

  // Loans that are due soonest come first. Everything else: newest first.
  query =
    status === 'active'
      ? query.order('expected_return', { ascending: true })
      : query.order('created_at', { ascending: false });

  const { from: start, to: end } = getRange(page, limit);
  const { data, count, error } = await query.range(start, end);
  if (error) throw dbError(error);
  return { data, page, limit, total: count };
}

// ---------- Actions (each one calls a SQL function) ----------
export async function approve(id, adminId, notes) {
  const { error } = await supabaseAdmin.rpc('approve_borrow_request', {
    p_request_id: id,
    p_admin_id: adminId,
    p_notes: notes ?? null,
  });
  if (error) throw dbError(error);
  return getRequest(id);
}

export async function reject(id, adminId, notes) {
  const { error } = await supabaseAdmin.rpc('reject_borrow_request', {
    p_request_id: id,
    p_admin_id: adminId,
    p_notes: notes,
  });
  if (error) throw dbError(error);
  return getRequest(id);
}

export async function release(id, adminId) {
  const { error } = await supabaseAdmin.rpc('release_approved_request', {
    p_request_id: id,
    p_admin_id: adminId,
  });
  if (error) throw dbError(error);
  return getRequest(id);
}

export async function checkout(id, adminId) {
  const { error } = await supabaseAdmin.rpc('checkout_borrow_request', {
    p_request_id: id,
    p_admin_id: adminId,
  });
  if (error) throw dbError(error);
  return getRequest(id);
}

export async function returnRequest(id, adminId, condition) {
  // The SQL function works on the transaction, so find it from the request.
  const { data: tx, error: txError } = await supabaseAdmin
    .from('borrow_transactions')
    .select('id')
    .eq('request_id', id)
    .maybeSingle();
  if (txError) throw dbError(txError);
  if (!tx) throw httpError(409, 'This request has not been checked out yet.');

  const { error } = await supabaseAdmin.rpc('return_borrow_request', {
    p_transaction_id: tx.id,
    p_admin_id: adminId,
    p_condition: condition ?? null,
  });
  if (error) throw dbError(error);
  return getRequest(id);
}

// ---------- Return records ----------
export async function listReturns({ page, limit }) {
  const select = `*,
    receiver:profiles!return_records_received_by_fkey(full_name, email),
    transaction:borrow_transactions(id, checked_out_at, due_date,
      request:borrow_requests(id,
        student:profiles!borrow_requests_student_id_fkey(full_name, student_id, program, year_section),
        items:borrow_request_items(quantity, equipment:equipment(name), facility:facilities(name))))`;

  const { from, to } = getRange(page, limit);
  const { data, count, error } = await supabaseAdmin
    .from('return_records')
    .select(select, { count: 'exact' })
    .order('returned_at', { ascending: false })
    .range(from, to);
  if (error) throw dbError(error);
  return { data, page, limit, total: count };
}

// ---------- Dashboard numbers ----------
async function countStatus(statuses) {
  const { count, error } = await supabaseAdmin
    .from('borrow_requests')
    .select('id', { count: 'exact', head: true })
    .in('status', statuses);
  if (error) throw dbError(error);
  return count ?? 0;
}

const sum = (rows, key) => rows.reduce((total, r) => total + (r[key] || 0), 0);

export async function getStats() {
  await markOverdue();

  const [pending, approved, returned, overdue, borrowed] = await Promise.all([
    countStatus(['pending']),
    countStatus(['approved']),
    countStatus(['returned']),
    countStatus(['overdue']),
    countStatus(['borrowed']),
  ]);

  const equipment = await supabaseAdmin
    .from('equipment')
    .select('total_quantity, available_quantity')
    .eq('is_active', true);
  if (equipment.error) throw dbError(equipment.error);

  const held = await supabaseAdmin
    .from('borrow_request_items')
    .select('quantity, request:borrow_requests!inner(status)')
    .in('request.status', ['borrowed', 'overdue']);
  if (held.error) throw dbError(held.error);

  return {
    pending,
    approved,
    returned,
    overdue,
    borrowedRequests: borrowed + overdue,
    borrowedItems: sum(held.data, 'quantity'),
    totalEquipment: sum(equipment.data, 'total_quantity'),
    availableEquipment: sum(equipment.data, 'available_quantity'),
  };
}

// ---------- Options for the filter dropdowns ----------
export async function getFilterOptions() {
  const [profiles, equipment, facilities] = await Promise.all([
    supabaseAdmin.from('profiles').select('program').eq('role', 'student').not('program', 'is', null),
    supabaseAdmin.from('equipment').select('id, name').order('name'),
    supabaseAdmin.from('facilities').select('id, name').order('name'),
  ]);
  for (const r of [profiles, equipment, facilities]) if (r.error) throw dbError(r.error);

  const programs = [...new Set(profiles.data.map((p) => p.program.trim()).filter(Boolean))].sort();
  return { programs, equipment: equipment.data, facilities: facilities.data };
}

// ---------- Reports ----------
const REPORT_LIMIT = 5000;
const REPORT_SELECT = `id, status, borrow_date, expected_return, created_at, purpose, admin_notes,
  student:profiles!borrow_requests_student_id_fkey(full_name, student_id, program, year_section),
  items:borrow_request_items(quantity, equipment:equipment(name), facility:facilities(name))`;

async function loadReportRows({ from, to }) {
  await markOverdue();
  let query = supabaseAdmin.from('borrow_requests').select(REPORT_SELECT);
  if (from) query = query.gte('borrow_date', from);
  if (to) query = query.lte('borrow_date', to);

  const { data, error } = await query.order('borrow_date', { ascending: false }).range(0, REPORT_LIMIT - 1);
  if (error) throw dbError(error);
  return data;
}

const itemName = (i) => i.equipment?.name || i.facility?.name || 'Item';

export async function getReport(filters) {
  const rows = await loadReportRows(filters);
  const byStatus = {};
  const byProgram = {};
  const itemTotals = new Map();
  const NEVER_LEFT = ['pending', 'rejected', 'cancelled'];

  for (const r of rows) {
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    const program = r.student?.program || 'Unknown';
    byProgram[program] = (byProgram[program] || 0) + 1;

    // "Most borrowed" only counts requests that were really approved or handed over.
    if (!NEVER_LEFT.includes(r.status)) {
      for (const i of r.items || []) {
        const name = itemName(i);
        itemTotals.set(name, (itemTotals.get(name) || 0) + i.quantity);
      }
    }
  }

  return {
    total: rows.length,
    truncated: rows.length >= REPORT_LIMIT,
    byStatus,
    byProgram: Object.entries(byProgram)
      .map(([program, requests]) => ({ program, requests }))
      .sort((a, b) => b.requests - a.requests),
    topItems: [...itemTotals.entries()]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10),
    overdue: rows.filter((r) => r.status === 'overdue').slice(0, 50),
  };
}

export async function getExportRows(filters) {
  const rows = await loadReportRows(filters);
  return {
    rows: rows.map((r) => ({
      student: r.student?.full_name || '',
      student_id: r.student?.student_id || '',
      program: r.student?.program || '',
      year_section: r.student?.year_section || '',
      items: (r.items || []).map((i) => `${itemName(i)} x ${i.quantity}`).join('; '),
      borrow_date: r.borrow_date,
      expected_return: r.expected_return,
      status: r.status,
      purpose: r.purpose || '',
      admin_notes: r.admin_notes || '',
      created_at: r.created_at,
    })),
  };
}