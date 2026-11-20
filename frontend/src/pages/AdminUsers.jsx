import { useEffect, useState } from 'react';
import { Pencil } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import UserEditModal from '../components/UserEditModal';
import { StudentCell } from '../components/RequestCells';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { errorMessage } from '../services/inventoryApi';
import { listUsers, updateUser } from '../services/userApi';

const LIMIT = 10;
const EMPTY = { data: [], total: 0 };

export default function AdminUsers() {
  const toast = useToast();
  const { profile } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [toDeactivate, setToDeactivate] = useState(null);
  const [busy, setBusy] = useState(false);
  const debouncedSearch = useDebounce(search);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    listUsers({ search: debouncedSearch, role, page, limit: LIMIT })
      .then((res) => { if (!cancelled) setResult(res); })
      .catch((err) => {
        if (cancelled) return;
        setResult(EMPTY);
        toast.error(errorMessage(err, 'Could not load the users.'));
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [debouncedSearch, role, page, reloadKey, toast]);

  const setActive = async (user, active) => {
    setBusy(true);
    try {
      await updateUser(user.id, { is_active: active });
      toast.success(`${user.full_name || user.email} ${active ? 'activated' : 'deactivated'}.`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
      setToDeactivate(null);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (r) => (
        <>
          <StudentCell student={r} />
          <small className="cell-sub">{r.email}</small>
        </>
      ),
    },
    { key: 'program', header: 'Course', render: (r) => [r.program, r.year_section].filter(Boolean).join(' ') || '-' },
    { key: 'position', header: 'Position', render: (r) => r.position || '-' },
    {
      key: 'role',
      header: 'Role',
      render: (r) => <span className={`badge ${r.role === 'admin' ? 'badge-approved' : 'badge-cancelled'}`}>{r.role === 'admin' ? 'Admin' : 'Student'}</span>,
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (r) => <span className={`badge ${r.is_active ? 'badge-active' : 'badge-inactive'}`}>{r.is_active ? 'Active' : 'Inactive'}</span>,
    },
    {
      key: 'actions',
      header: '',
      render: (r) => {
        const isSelf = r.id === profile?.id;
        return (
          <span className="row-actions">
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing(r)}>
              <Pencil size={14} aria-hidden="true" /> Edit
            </button>
            {r.is_active ? (
              <button type="button" className="btn btn-sm btn-ghost" disabled={isSelf} title={isSelf ? 'You cannot deactivate yourself' : ''} onClick={() => setToDeactivate(r)}>
                Deactivate
              </button>
            ) : (
              <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => setActive(r, true)}>
                Activate
              </button>
            )}
          </span>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title="Users" subtitle="Manage student and administrator accounts." />

      <div className="toolbar">
        <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, student ID, email or program..." />
        <select className="select" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="student">Students</option>
          <option value="admin">Administrators</option>
        </select>
      </div>

      <section className="card">
        <DataTable columns={columns} rows={result.data} loading={loading} emptyTitle="No users found" emptyText="Try a different search." />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>

      {editing && (
        <UserEditModal
          key={editing.id}
          user={editing}
          isSelf={editing.id === profile?.id}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); reload(); }}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDeactivate)}
        title={`Deactivate ${toDeactivate?.full_name || toDeactivate?.email || 'this user'}?`}
        message="They will be blocked from using LogiKeep right away. Their history is kept, and you can activate them again. Make sure they have no borrowed items first."
        confirmLabel="Deactivate"
        danger
        loading={busy}
        onCancel={() => setToDeactivate(null)}
        onConfirm={() => setActive(toDeactivate, false)}
      />
    </>
  );
}