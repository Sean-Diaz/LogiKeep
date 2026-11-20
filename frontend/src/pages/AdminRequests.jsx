import { useState } from 'react';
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
import { approveRequest, rejectRequest } from '../services/adminApi';
import { describeItems } from '../services/requestApi';
import { formatDate } from '../utils/dates';

const LIMIT = 10;
const STATUS_OPTIONS = [
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['cancelled', 'Cancelled'],
  ['', 'All statuses'],
];

export default function AdminRequests() {
  const [status, setStatus] = useState('pending');
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('');
  const [item, setItem] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null); // { type: 'approve' | 'reject', request }
  const debouncedSearch = useDebounce(search);

  const { result, loading, reload } = useRequestList({ status, search: debouncedSearch, course, item, page, limit: LIMIT });
  const { busy, run } = useRunner(reload);

  const columns = [
    { key: 'student', header: 'Student', render: (r) => <StudentCell student={r.student} /> },
    { key: 'course', header: 'Course', render: (r) => <CourseCell student={r.student} /> },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    {
      key: 'dates',
      header: 'Dates',
      render: (r) => `${formatDate(r.borrow_date)} to ${formatDate(r.expected_return)}`,
    },
    { key: 'purpose', header: 'Purpose', render: (r) => <span className="wrap">{r.purpose || '-'}</span> },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <>
          <StatusBadge status={r.status} />
          {r.admin_notes && <small className="note">{r.admin_notes}</small>}
        </>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (r) =>
        r.status === 'pending' ? (
          <span className="row-actions">
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setDialog({ type: 'approve', request: r })}>
              Approve
            </button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setDialog({ type: 'reject', request: r })}>
              Reject
            </button>
          </span>
        ) : null,
    },
  ];

  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };

  return (
    <>
      <PageHeader title="Requests" subtitle="Approve or reject what students asked to borrow." />

      <div className="toolbar">
        <select className="select" value={status} onChange={(e) => changeFilter(setStatus)(e.target.value)} aria-label="Filter by status">
          {STATUS_OPTIONS.map(([value, label]) => (
            <option key={label} value={value}>{label}</option>
          ))}
        </select>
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
          emptyTitle="No requests found"
          emptyText="Try a different status or filter."
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>

      {dialog?.type === 'approve' && (
        <ReasonModal
          title="Approve this request?"
          message={`${describeItems(dialog.request)} will be reserved for ${dialog.request.student?.full_name || 'the student'}. Stock goes down now.`}
          label="Note for the student (optional)"
          placeholder="e.g. Pick up at the property office"
          confirmLabel="Approve"
          busy={busy}
          onClose={() => setDialog(null)}
          onSubmit={async (text) => {
            const ok = await run(() => approveRequest(dialog.request.id, text), 'Request approved. Stock is reserved.');
            if (ok) setDialog(null);
          }}
        />
      )}

      {dialog?.type === 'reject' && (
        <ReasonModal
          title="Reject this request?"
          message="The student will see your reason."
          label="Reason"
          placeholder="e.g. The court is booked for an event"
          required
          danger
          confirmLabel="Reject"
          busy={busy}
          onClose={() => setDialog(null)}
          onSubmit={async (text) => {
            const ok = await run(() => rejectRequest(dialog.request.id, text), 'Request rejected.');
            if (ok) setDialog(null);
          }}
        />
      )}
    </>
  );
}