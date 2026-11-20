import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import DateRange from '../components/DateRange';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { errorMessage } from '../services/inventoryApi';
import { listMyRequests, describeItems } from '../services/requestApi';
import { formatDate } from '../utils/dates';

const LIMIT = 15;
const EMPTY = { data: [], total: 0 };
const STATUSES = [
  ['', 'All statuses'], ['pending', 'Pending'], ['approved', 'Approved'], ['borrowed', 'Borrowed'],
  ['returned', 'Returned'], ['overdue', 'Overdue'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled'],
];

export default function MyHistory() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const debouncedSearch = useDebounce(search);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    listMyRequests({ status, search: debouncedSearch, from, to, page, limit: LIMIT })
      .then((res) => { if (!cancelled) setResult(res); })
      .catch((err) => {
        if (cancelled) return;
        setResult(EMPTY);
        toast.error(errorMessage(err, 'Could not load your history.'));
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [status, debouncedSearch, from, to, page, toast]);

  const changeFilter = (setter) => (value) => { setter(value); setPage(1); };

  const columns = [
    { key: 'items', header: 'Borrowed', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    { key: 'borrow_date', header: 'Borrow date', render: (r) => formatDate(r.borrow_date) },
    { key: 'expected_return', header: 'Return by', render: (r) => formatDate(r.expected_return) },
    {
      key: 'returned',
      header: 'Returned',
      render: (r) => (r.status === 'returned' ? <span className="badge badge-returned">YES</span> : (r.status === 'borrowed' || r.status === 'overdue') ? <span className="badge badge-pending">NO</span> : '-'),
    },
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
  ];

  return (
    <>
      <PageHeader title="My History" subtitle="Everything you have requested, borrowed and returned." />

      <div className="toolbar">
        <select className="select" value={status} onChange={(e) => changeFilter(setStatus)(e.target.value)} aria-label="Filter by status">
          {STATUSES.map(([value, label]) => <option key={label} value={value}>{label}</option>)}
        </select>
        <SearchBar value={search} onChange={changeFilter(setSearch)} placeholder="Search by item name..." />
        <DateRange from={from} to={to} onFrom={changeFilter(setFrom)} onTo={changeFilter(setTo)} />
      </div>

      <section className="card">
        <DataTable
          columns={columns}
          rows={result.data}
          loading={loading}
          emptyTitle="No history yet"
          emptyText="Your requests will appear here."
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>
    </>
  );
}