import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import DataTable from '../components/DataTable';
import DateRange from '../components/DateRange';
import Loader from '../components/Loader';
import StatusBadge from '../components/StatusBadge';
import { StudentCell } from '../components/RequestCells';
import { useToast } from '../hooks/useToast';
import { fetchReport, fetchReportRows } from '../services/adminApi';
import { errorMessage } from '../services/inventoryApi';
import { describeItems } from '../services/requestApi';
import { toCSV, downloadCSV } from '../utils/csv';
import { formatDate, todayISO, daysLate } from '../utils/dates';

const STATUS_ORDER = ['pending', 'approved', 'rejected', 'cancelled', 'borrowed', 'returned', 'overdue'];
const LABELS = {
  pending: 'Pending', approved: 'Approved', rejected: 'Rejected', cancelled: 'Cancelled',
  borrowed: 'Borrowed', returned: 'Returned', overdue: 'Overdue',
};
const EXPORT_COLUMNS = [
  { key: 'student', header: 'Student' },
  { key: 'student_id', header: 'Student ID' },
  { key: 'program', header: 'Program' },
  { key: 'year_section', header: 'Year & Section' },
  { key: 'items', header: 'Items' },
  { key: 'borrow_date', header: 'Borrow date' },
  { key: 'expected_return', header: 'Expected return' },
  { key: 'status', header: 'Status' },
  { key: 'purpose', header: 'Purpose' },
  { key: 'admin_notes', header: 'Admin notes' },
  { key: 'created_at', header: 'Requested at' },
];

export default function AdminReports() {
  const toast = useToast();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchReport({ from, to })
      .then((res) => { if (!cancelled) setReport(res); })
      .catch((err) => { if (!cancelled) toast.error(errorMessage(err, 'Could not load the report.')); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [from, to, toast]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { rows } = await fetchReportRows({ from, to });
      if (rows.length === 0) return toast.info('There is nothing to export for these dates.');
      downloadCSV(`logikeep-report-${todayISO()}.csv`, toCSV(EXPORT_COLUMNS, rows));
      toast.success(`Exported ${rows.length} request${rows.length === 1 ? '' : 's'}.`);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not export the report.'));
    } finally {
      setExporting(false);
    }
  };

  const itemColumns = [
    { key: 'name', header: 'Item' },
    { key: 'quantity', header: 'Total quantity borrowed' },
  ];
  const programColumns = [
    { key: 'program', header: 'Program' },
    { key: 'requests', header: 'Requests' },
  ];
  const overdueColumns = [
    { key: 'student', header: 'Student', render: (r) => <StudentCell student={r.student} /> },
    { key: 'items', header: 'Items', render: (r) => <span className="wrap">{describeItems(r)}</span> },
    {
      key: 'due',
      header: 'Was due',
      render: (r) => (
        <>
          {formatDate(r.expected_return)}
          <small className="late">{daysLate(r.expected_return)} days late</small>
        </>
      ),
    },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <>
      <PageHeader title="Reports" subtitle="Summaries of borrowing activity. Dates use the borrow date.">
        <button type="button" className="btn btn-sm" onClick={handleExport} disabled={exporting || loading}>
          <Download size={16} aria-hidden="true" /> {exporting ? 'Exporting...' : 'Export CSV'}
        </button>
      </PageHeader>

      <div className="toolbar">
        <DateRange from={from} to={to} onFrom={setFrom} onTo={setTo} />
        {(from || to) && (
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setFrom(''); setTo(''); }}>Clear dates</button>
        )}
      </div>

      {loading || !report ? (
        <Loader />
      ) : (
        <>
          <p className="muted">
            {report.total} request{report.total === 1 ? '' : 's'} in this period.
            {report.truncated && ' Only the newest 5,000 are included. Narrow the dates for a full picture.'}
          </p>

          <div className="stat-grid">
            {STATUS_ORDER.map((s) => (
              <StatCard key={s} value={report.byStatus[s] ?? 0} label={LABELS[s]} />
            ))}
          </div>

          <div className="report-grid">
            <section className="card section">
              <h3>Most borrowed items</h3>
              <p className="muted">Counts approved, borrowed, returned and overdue requests only.</p>
              <DataTable columns={itemColumns} rows={report.topItems} rowKey="name" emptyTitle="No items yet" emptyText="Nothing was borrowed in this period." />
            </section>

            <section className="card section">
              <h3>Requests by program</h3>
              <DataTable columns={programColumns} rows={report.byProgram} rowKey="program" emptyTitle="No requests" emptyText="No requests in this period." />
            </section>
          </div>

          <section className="card section">
            <h3>Overdue items</h3>
            <DataTable columns={overdueColumns} rows={report.overdue} emptyTitle="Nothing is overdue" emptyText="Great, every loan is on time." />
          </section>
        </>
      )}
    </>
  );
}