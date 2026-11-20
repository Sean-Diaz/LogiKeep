import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import RequestFilters from '../components/RequestFilters';
import { StudentCell, CourseCell } from '../components/RequestCells';
import { useDebounce } from '../hooks/useDebounce';
import { useRequestList } from '../hooks/useRequestList';
import { useRunner } from '../hooks/useRunner';
import { checkoutRequest, releaseRequest, txOf } from '../services/adminApi';
import { describeItems } from '../services/requestApi';
import { formatDate, daysLate } from '../utils/dates';

const LIMIT = 10;

export default function AdminBorrowed() {
  const [tab, setTab] = useState('approved'); // 'approved' = ready to check out, 'active' = currently held
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('');
  const [item, setItem] = useState('');
  const [page, setPage] = useState(1);
  const [confirm, setConfirm] = useState(null); // { type: 'checkout' | 'release', request }
  const debouncedSearch = useDebounce(search);

  const { result, loading, reload } = useRequestList({ status: tab, search: debouncedSearch, course, item, page, limit: LIMIT });
  const { busy, run } = useRunner(reload);

  const changeTab = (next) => { setTab(next); setPage(1); };
  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };

  const base = [
    { key: 'student', header: 'Student', render: (r) => <StudentCell student={r.student} /> },
    { key: 'course', header: 'Course', render: (r) => <CourseCell student={r.student} /> },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r)}</span> },
  ];

  const approvedColumns = [
    ...base,
    { key: 'borrow', header: 'Borrow date', render: (r) => formatDate(r.borrow_date) },
    { key: 'return', header: 'Return by', render: (r) => formatDate(r.expected_return) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <span className="row-actions">
          <button type="button" className="btn btn-sm btn-primary" onClick={() => setConfirm({ type: 'checkout', request: r })}>
            Check out
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirm({ type: 'release', request: r })}>
            Release
          </button>
        </span>
      ),
    },
  ];

  const activeColumns = [
    ...base,
    { key: 'out', header: 'Checked out', render: (r) => formatDate(txOf(r)?.checked_out_at) },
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
  ];

  const handleConfirm = async () => {
    const { type, request } = confirm;
    const ok =
      type === 'checkout'
        ? await run(() => checkoutRequest(request.id), 'Checked out. The items are now borrowed.')
        : await run(() => releaseRequest(request.id), 'Reservation released. Stock is back.');
    if (ok || true) setConfirm(null);
  };

  return (
    <>
      <PageHeader title="Borrowed Equipment" subtitle="Hand over approved requests and see what students hold.">
        {tab === 'active' && (
          <Link className="btn btn-sm" to="/admin/returns">Record a return</Link>
        )}
      </PageHeader>

      <div className="toolbar">
        <div className="pill-toggle" role="tablist" aria-label="Borrowed view">
          <button type="button" role="tab" aria-selected={tab === 'approved'} className={tab === 'approved' ? 'active' : ''} onClick={() => changeTab('approved')}>
            Ready to check out
          </button>
          <button type="button" role="tab" aria-selected={tab === 'active'} className={tab === 'active' ? 'active' : ''} onClick={() => changeTab('active')}>
            Currently borrowed
          </button>
        </div>
        <RequestFilters
          search={search} course={course} item={item}
          onSearch={changeFilter(setSearch)} onCourse={changeFilter(setCourse)} onItem={changeFilter(setItem)}
        />
      </div>

      <section className="card">
        <DataTable
          columns={tab === 'approved' ? approvedColumns : activeColumns}
          rows={result.data}
          loading={loading}
          emptyTitle={tab === 'approved' ? 'Nothing waiting for pickup' : 'Nothing is borrowed right now'}
          emptyText={tab === 'approved' ? 'Approved requests appear here until you hand the items over.' : 'Checked-out items appear here until they are returned.'}
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.type === 'checkout' ? 'Hand over these items?' : 'Release this reservation?'}
        message={
          confirm
            ? confirm.type === 'checkout'
              ? `${describeItems(confirm.request)} will be marked as borrowed by ${confirm.request.student?.full_name || 'the student'}.`
              : `${describeItems(confirm.request)} goes back into stock and the request is cancelled.`
            : ''
        }
        confirmLabel={confirm?.type === 'checkout' ? 'Check out' : 'Release'}
        danger={confirm?.type === 'release'}
        loading={busy}
        onCancel={() => setConfirm(null)}
        onConfirm={handleConfirm}
      />
    </>
  );
}