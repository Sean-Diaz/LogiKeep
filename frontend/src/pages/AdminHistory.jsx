import { useState } from 'react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import RequestFilters from '../components/RequestFilters';
import DateRange from '../components/DateRange';
import { StudentCell, CourseCell } from '../components/RequestCells';
import { useDebounce } from '../hooks/useDebounce';
import { useRequestList } from '../hooks/useRequestList';
import { describeItems } from '../services/requestApi';
import { formatDate } from '../utils/dates';

const LIMIT = 15;
const STATUSES = [
  ['', 'All statuses'], ['pending', 'Pending'], ['approved', 'Approved'], ['borrowed', 'Borrowed'],
  ['returned', 'Returned'], ['overdue', 'Overdue'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled'],
];

// YES = came back, NO = still out, - = it never left (pending, rejected, cancelled).
function ReturnedCell({ status }) {
  if (status === 'returned') return <span className="badge badge-returned">YES</span>;
  if (status === 'borrowed' || status === 'overdue') return <span className="badge badge-pending">NO</span>;
  return <span className="muted">-</span>;
}

export default function AdminHistory() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [course, setCourse] = useState('');
  const [item, setItem] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { result, loading } = useRequestList({ status, search: debouncedSearch, course, item, from, to, page, limit: LIMIT });
  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };

  const columns = [
    { key: 'student', header: 'Name', render: (r) => <StudentCell student={r.student} /> },
    { key: 'course', header: 'Year level & section', render: (r) => <CourseCell student={r.student} /> },
    { key: 'items', header: 'Borrowed', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.borrow_date) },
    { key: 'returned', header: 'Returned', render: (r) => <ReturnedCell status={r.status} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const clearDates = from || to;

  return (
    <>
      <PageHeader title="Borrowing History" subtitle="Every request ever made. Filter by name, ID, course, item, date or status." />

      <div className="toolbar">
        <select className="select" value={status} onChange={(e) => changeFilter(setStatus)(e.target.value)} aria-label="Filter by status">
          {STATUSES.map(([value, label]) => <option key={label} value={value}>{label}</option>)}
        </select>
        <RequestFilters
          search={search} course={course} item={item}
          onSearch={changeFilter(setSearch)} onCourse={changeFilter(setCourse)} onItem={changeFilter(setItem)}
        />
        <DateRange from={from} to={to} onFrom={changeFilter(setFrom)} onTo={changeFilter(setTo)} />
        {clearDates && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setFrom(''); setTo(''); setPage(1); }}>
            Clear dates
          </button>
        )}
      </div>

      <section className="card">
        <DataTable
          columns={columns}
          rows={result.data}
          loading={loading}
          emptyTitle="No records found"
          emptyText="Try a different search or widen the dates."
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>
    </>
  );
}