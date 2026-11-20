import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitPullRequest, RotateCcw, Boxes, PackageOpen, Clock } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import { StudentCell } from '../components/RequestCells';
import { useToast } from '../hooks/useToast';
import { fetchStats, fetchAdminRequests, txOf } from '../services/adminApi';
import { errorMessage } from '../services/inventoryApi';
import { describeItems } from '../services/requestApi';
import { formatDate } from '../utils/dates';

export default function AdminDashboard() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchStats(), fetchAdminRequests({ status: 'active', limit: 5 })])
      .then(([s, list]) => {
        if (cancelled) return;
        setStats(s);
        setRows(list.data);
      })
      .catch((err) => { if (!cancelled) toast.error(errorMessage(err, 'Could not load the dashboard.')); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [toast]);

  const columns = [
    { key: 'student', header: 'Student', render: (r) => <StudentCell student={r.student} /> },
    { key: 'course', header: 'Program', render: (r) => r.student?.program || '-' },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    { key: 'date', header: 'Date', render: (r) => formatDate(r.borrow_date) },
    { key: 'due', header: 'Due', render: (r) => formatDate(txOf(r)?.due_date || r.expected_return) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const s = stats || {};

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of borrowing activity." />

      <div className="stat-grid">
        <StatCard wide label="Borrowed Item" value={loading ? '...' : s.borrowedItems ?? 0} hint="items borrowed" />
        <StatCard icon={GitPullRequest} value={loading ? '...' : s.pending ?? 0} label="Pending requests" />
        <StatCard icon={RotateCcw} value={loading ? '...' : s.returned ?? 0} label="Items returned" />
        <StatCard icon={Boxes} value={loading ? '...' : s.totalEquipment ?? 0} label="Total equipment" />
        <StatCard icon={PackageOpen} value={loading ? '...' : s.availableEquipment ?? 0} label="Available" />
        <StatCard icon={Clock} value={loading ? '...' : s.overdue ?? 0} label="Overdue" />
      </div>

      <section className="card section">
        <div className="section-head">
          <h3>Currently borrowed</h3>
          <Link to="/admin/borrowed">View all</Link>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          emptyTitle="Nothing is borrowed right now"
          emptyText="Checked-out items will appear here."
        />
      </section>
    </>
  );
}