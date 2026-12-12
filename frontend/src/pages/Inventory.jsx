import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Tags } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import ItemFormModal from '../components/ItemFormModal';
import CategoryManager from '../components/CategoryManager';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import {
  listItems, updateItem, deactivateItem, listCategories, errorMessage,
} from '../services/inventoryApi';

const LIMIT = 10;

// initialTab: 'equipment' (Items) or 'facility'
export default function Inventory({ initialTab = 'equipment' }) {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'facility' ? 'facility' : initialTab;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(1);
  // Snapshot of the last finished query. The table shows its spinner while
  // the in-flight query differs from this snapshot.
  const [result, setResult] = useState({ key: '', data: [], total: 0 });
  const [reloadKey, setReloadKey] = useState(0);
  const [categories, setCategories] = useState([]);
  const [catVersion, setCatVersion] = useState(0); // bumped after category edits
  const [form, setForm] = useState(null);          // null = closed, { item } = open
  const [toDeactivate, setToDeactivate] = useState(null);
  const [catOpen, setCatOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search);
  const isFacility = tab === 'facility';
  const reload = () => setReloadKey((k) => k + 1);

  const listKey = `${tab}|${debouncedSearch}|${categoryFilter}|${showInactive}|${page}|${reloadKey}`;
  const loading = result.key !== listKey;

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await listItems(tab, {
          search: debouncedSearch,
          category_id: tab === 'equipment' ? categoryFilter : '',
          include_inactive: showInactive ? 'true' : '',
          page,
          limit: LIMIT,
        });
        if (!ignore) setResult({ key: listKey, data: res.data, total: res.total });
      } catch (err) {
        if (!ignore) {
          setResult({ key: listKey, data: [], total: 0 });
          toast.error(errorMessage(err, 'Could not load the list.'));
        }
      }
    })();
    return () => {
      ignore = true;
    };
  }, [listKey, tab, debouncedSearch, categoryFilter, showInactive, page, reloadKey, toast]);

  // Categories reload when the manager modal changes something.
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await listCategories(true);
        if (!ignore) setCategories(res.data);
      } catch (err) {
        if (!ignore) toast.error(errorMessage(err));
      }
    })();
    return () => {
      ignore = true;
    };
  }, [catVersion, toast]);

    // If a page becomes empty after a change, go back to the last page that exists.
  useEffect(() => {
    if (!loading && page > 1 && result.data.length === 0) {
      setPage(Math.max(1, Math.ceil(result.total / LIMIT)));
    }
  }, [loading, page, result]);

  

    const changeTab = (next) => {
    setParams(next === 'facility' ? { tab: 'facility' } : {});
    setSearch('');
    setCategoryFilter('');
    setPage(1);
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      await deactivateItem(tab, toDeactivate.id);
      toast.success(`${toDeactivate.name} deactivated.`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
      setToDeactivate(null);
    }
  };

  const handleActivate = async (item) => {
    try {
      await updateItem(tab, item.id, { is_active: true });
      toast.success(`${item.name} activated.`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const detailsPath = (r) => (isFacility ? `/admin/facilities/${r.id}` : `/admin/inventory/${r.id}`);

  const statusCell = (r) => (
    <span className={`badge ${r.is_active ? 'badge-active' : 'badge-inactive'}`}>
      {r.is_active ? 'Active' : 'Inactive'}
    </span>
  );

  const actionsCell = (r) => (
    <span className="row-actions">
      <button type="button" className="btn btn-sm btn-ghost" onClick={() => setForm({ item: r })}>
        <Pencil size={14} aria-hidden="true" /> Edit
      </button>
      {r.is_active ? (
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setToDeactivate(r)}>
          Deactivate
        </button>
      ) : (
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => handleActivate(r)}>
          Activate
        </button>
      )}
    </span>
  );

  const nameCell = (r) => <Link to={detailsPath(r)}>{r.name}</Link>;

  // Columns follow your mockup: Items = name, total, borrowed. Facilities = name, quantity, available.
  const itemColumns = [
    { key: 'name', header: 'Item name', render: nameCell },
    { key: 'category', header: 'Category', render: (r) => r.category?.name || '-' },
    { key: 'total_quantity', header: 'Total' },
    { key: 'borrowed', header: 'Borrowed', render: (r) => r.total_quantity - r.available_quantity },
    { key: 'available_quantity', header: 'Available' },
    { key: 'is_active', header: 'Status', render: statusCell },
    { key: 'actions', header: '', render: actionsCell },
  ];

  const facilityColumns = [
    { key: 'name', header: 'Name', render: nameCell },
    { key: 'location', header: 'Location', render: (r) => r.location || '-' },
    { key: 'total_quantity', header: 'Quantity' },
    { key: 'available_quantity', header: 'Available' },
    { key: 'is_active', header: 'Status', render: statusCell },
    { key: 'actions', header: '', render: actionsCell },
  ];

  return (
    <>
      <PageHeader title="Inventory" subtitle="Manage equipment and facilities.">
        {!isFacility && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCatOpen(true)}>
            <Tags size={16} aria-hidden="true" /> Categories
          </button>
        )}
        <button type="button" className="btn btn-sm" onClick={() => setForm({ item: null })}>
          <Plus size={16} aria-hidden="true" /> {isFacility ? 'Add facility' : 'Add item'}
        </button>
      </PageHeader>

      <div className="toolbar">
        <div className="pill-toggle" role="tablist" aria-label="Inventory type">
          <button type="button" role="tab" aria-selected={!isFacility} className={!isFacility ? 'active' : ''} onClick={() => changeTab('equipment')}>
            Items
          </button>
          <button type="button" role="tab" aria-selected={isFacility} className={isFacility ? 'active' : ''} onClick={() => changeTab('facility')}>
            Facilities
          </button>
        </div>

        <SearchBar
          value={search}
          onChange={(v) => { setSearch(v); setPage(1); }}
          placeholder={isFacility ? 'Search facilities...' : 'Search items...'}
        />

        {!isFacility && (
          <select
            className="select"
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        )}

        <label className="check">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => { setShowInactive(e.target.checked); setPage(1); }}
          />
          Show inactive
        </label>
      </div>

      <section className="card">
        <DataTable
          columns={isFacility ? facilityColumns : itemColumns}
          rows={result.data}
          loading={loading}
          emptyTitle={isFacility ? 'No facilities found' : 'No items found'}
          emptyText="Try a different search, or add a new one."
        />
        <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
      </section>

      {form && (
        <ItemFormModal
          key={form.item?.id ?? 'new'}
          kind={tab}
          item={form.item}
          categories={categories}
          onClose={() => setForm(null)}
          onSaved={() => { setForm(null); reload(); }}
        />
      )}

      {catOpen && (
        <CategoryManager
          onClose={() => setCatOpen(false)}
          onChanged={() => { setCatVersion((v) => v + 1); reload(); }}
        />
      )}

      <ConfirmDialog
        open={Boolean(toDeactivate)}
        title={`Deactivate ${toDeactivate?.name ?? ''}?`}
        message="Students will no longer see it or be able to request it. Past records are kept. You can activate it again later."
        confirmLabel="Deactivate"
        danger
        loading={busy}
        onCancel={() => setToDeactivate(null)}
        onConfirm={handleDeactivate}
      />
    </>
  );
}
