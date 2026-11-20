import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../hooks/useToast';
import { errorMessage } from '../services/inventoryApi';
import { listMyRequests, cancelRequest, describeItems } from '../services/requestApi';
import { formatDate } from '../utils/dates';

const LIMIT = 10;
const EMPTY = { data: [], total: 0 };
const STATUSES = [
  ['', 'All statuses'],
  ['pending', 'Pending'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['borrowed', 'Borrowed'],
  ['returned', 'Returned'],
  ['overdue', 'Overdue'],
  ['cancelled', 'Cancelled'],
];

export default function MyRequests() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    listMyRequests({ status, page, limit: LIMIT })
      .then((res) => { if (!cancelled) setResult(res); })
      .catch((err) => {
        if (cancelled) return;
        setResult(EMPTY);
        toast.error(errorMessage(err, 'Could not load your requests.'));
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [status, page, reloadKey, toast]);

  const handleCancel = async () => {
    setBusy(true);
    try {
      await cancelRequest(toCancel.id);
      toast.success('Request cancelled.');
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
      setToCancel(null);
    }
  };

  const columns = [
    { key: 'created_at', header: 'Requested', render: (r) => formatDate(r.created_at) },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    { key: 'borrow_date', header: 'Borrow date', render: (r) => formatDate(r.borrow_date) },
    { key: 'expected_return', header: 'Return by', render: (r) => formatDate(r.expected_return) },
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
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => setToCancel(r)}>Cancel</button>
        ) : null,
    },
  ];

  return (
    <>
      <PageHeader title="My Requests" subtitle="Track the status of everything you asked to borrow.">
        <Link className="btn btn-sm" to="/student/equipment">
          <Plus size={16} aria-hidden="true" /> New request
        </Link>
      </PageHeader>

      <div className="toolbar">
        <select
          className="select"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          aria-label="Filter by status"
        >
          {STATUSES.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      <section className="card">
        <DataTable
          columns={columns}
          rows={result.data}
          loading={loading}
          emptyTitle="No requests found"
          emptyText="When you request equipment, it will appear here."
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>

      <ConfirmDialog
        open={Boolean(toCancel)}
        title="Cancel this request?"
        message={toCancel ? `Your request for ${describeItems(toCancel)} will be cancelled.` : ''}
        confirmLabel="Cancel request"
        danger
        loading={busy}
        onCancel={() => setToCancel(null)}
        onConfirm={handleCancel}
      />
    </>
  );
}