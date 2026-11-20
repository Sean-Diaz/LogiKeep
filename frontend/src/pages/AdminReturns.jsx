import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import ReasonModal from '../components/ReasonModal';
import RequestFilters from '../components/RequestFilters';
import { StudentCell, CourseCell } from '../components/RequestCells';
import { useDebounce } from '../hooks/useDebounce';
import { useRequestList } from '../hooks/useRequestList';
import { useRunner } from '../hooks/useRunner';
import { useToast } from '../hooks/useToast';
import { returnRequest, fetchReturns, txOf } from '../services/adminApi';
import { errorMessage } from '../services/inventoryApi';
import { describeItems } from '../services/requestApi';
import { formatDate, daysLate } from '../utils/dates';

const LIMIT = 10;

// ---------- Tab 1: loans that still need to come back ----------
function ToReturn() {
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('');
  const [item, setItem] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const debouncedSearch = useDebounce(search);

  const { result, loading, reload } = useRequestList({ status: 'active', search: debouncedSearch, course, item, page, limit: LIMIT });
  const { busy, run } = useRunner(reload);
  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };

  const columns = [
    { key: 'student', header: 'Student', render: (r) => <StudentCell student={r.student} /> },
    { key: 'course', header: 'Course', render: (r) => <CourseCell student={r.student} /> },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    {
      key: 'due',
      header: 'Due',
      render: (r) => {
        const due = txOf(r)?.due_date || r.expected_return;
        const late = daysLate(due);
        return (
          <>
            {formatDate(due)}
            {r.status === 'overdue' && late > 0 && <small className="late">{late} day{late === 1 ? '' : 's'} late</small>}
          </>
        );
      },
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <button type="button" className="btn btn-sm btn-primary" onClick={() => setTarget(r)}>
          Record return
        </button>
      ),
    },
  ];

  return (
    <>
      <div className="toolbar">
        <RequestFilters
          search={search} course={course} item={item}
          onSearch={changeFilter(setSearch)} onCourse={changeFilter(setCourse)} onItem={changeFilter(setItem)}
        />
      </div>

      <section className="card">
        <DataTable
          columns={columns}
          rows={result.data}
          loading={loading}
          emptyTitle="Nothing to return"
          emptyText="Everything that was borrowed has come back."
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>

      {target && (
        <ReasonModal
          title="Record this return?"
          message={`${describeItems(target)} from ${target.student?.full_name || 'the student'} goes back into stock.`}
          label="Condition notes (optional)"
          placeholder="e.g. One chair has a loose leg"
          confirmLabel="Record return"
          busy={busy}
          onClose={() => setTarget(null)}
          onSubmit={async (text) => {
            const ok = await run(() => returnRequest(target.id, text), 'Return recorded. Stock is back.');
            if (ok) setTarget(null);
          }}
        />
      )}
    </>
  );
}

// ---------- Tab 2: past returns ----------
function ReturnedList() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ data: [], total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchReturns({ page, limit: LIMIT })
      .then((res) => { if (!cancelled) setResult(res); })
      .catch((err) => { if (!cancelled) toast.error(errorMessage(err, 'Could not load the returns.')); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [page, toast]);

  const columns = [
    { key: 'returned', header: 'Returned', render: (r) => formatDate(r.returned_at) },
    { key: 'student', header: 'Student', render: (r) => <StudentCell student={r.transaction?.request?.student} /> },
    { key: 'course', header: 'Course', render: (r) => <CourseCell student={r.transaction?.request?.student} /> },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r.transaction?.request || {})}</span> },
    { key: 'due', header: 'Was due', render: (r) => formatDate(r.transaction?.due_date) },
    {
      key: 'late',
      header: 'On time?',
      render: (r) => (
        <span className={`badge ${r.was_late ? 'badge-overdue' : 'badge-returned'}`}>{r.was_late ? 'Late' : 'On time'}</span>
      ),
    },
    { key: 'condition', header: 'Condition', render: (r) => <span className="wrap">{r.condition_notes || '-'}</span> },
    { key: 'by', header: 'Received by', render: (r) => r.receiver?.full_name || r.receiver?.email || '-' },
  ];

  return (
    <section className="card">
      <DataTable
        columns={columns}
        rows={result.data}
        loading={loading}
        emptyTitle="No returns yet"
        emptyText="Recorded returns appear here."
      />
      <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
    </section>
  );
}

export default function AdminReturns() {
  const [tab, setTab] = useState('active');

  return (
    <>
      <PageHeader title="Equipment Returns" subtitle="Record what came back, and review past returns." />

      <div className="toolbar">
        <div className="pill-toggle" role="tablist" aria-label="Returns view">
          <button type="button" role="tab" aria-selected={tab === 'active'} className={tab === 'active' ? 'active' : ''} onClick={() => setTab('active')}>
            To return
          </button>
          <button type="button" role="tab" aria-selected={tab === 'done'} className={tab === 'done' ? 'active' : ''} onClick={() => setTab('done')}>
            Returned
          </button>
        </div>
      </div>

      {tab === 'active' ? <ToReturn /> : <ReturnedList />}
    </>
  );
}