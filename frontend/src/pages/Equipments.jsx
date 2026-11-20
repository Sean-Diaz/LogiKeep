import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Package, Building2, ArrowRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { listItems, listCategories, errorMessage } from '../services/inventoryApi';

const LIMIT = 12;

export default function Equipments() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'facility' ? 'facility' : 'equipment';
  const isFacility = tab === 'facility';

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [page, setPage] = useState(1);
  // Snapshot of the last query that finished: { key, data, total }.
  // The spinner shows while the query in flight differs from this snapshot.
  const [result, setResult] = useState({ key: '', data: [], total: 0 });
  const [categories, setCategories] = useState([]);
  const debouncedSearch = useDebounce(search);

  const listKey = `${tab}|${debouncedSearch}|${categoryFilter}|${availableOnly}|${page}`;
  const loading = result.key !== listKey;

  // Categories load once. The setState happens inside a .then callback,
  // which this lint rule allows because it runs asynchronously.
  useEffect(() => {
    let ignore = false;
    listCategories(false)
      .then((res) => {
        if (!ignore) setCategories(res.data);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await listItems(tab, {
          search: debouncedSearch,
          category_id: tab === 'equipment' ? categoryFilter : '',
          available_only: availableOnly ? 'true' : '',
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
  }, [listKey, tab, debouncedSearch, categoryFilter, availableOnly, page, toast]);

  const changeTab = (next) => {
    setParams(next === 'facility' ? { tab: 'facility' } : {});
    setSearch('');
    setCategoryFilter('');
    setAvailableOnly(false);
    setPage(1);
  };

  const Icon = isFacility ? Building2 : Package;

  return (
    <>
      <PageHeader title="Equipments" subtitle="Browse what you can borrow." />

      <div className="toolbar">
        <div className="pill-toggle" role="tablist" aria-label="Browse type">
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
          placeholder={isFacility ? 'Search facilities...' : 'Search equipment...'}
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
            checked={availableOnly}
            onChange={(e) => { setAvailableOnly(e.target.checked); setPage(1); }}
          />
          Available only
        </label>
      </div>

      {loading ? (
        <Loader />
      ) : result.data.length === 0 ? (
        <div className="card">
          <EmptyState title="Nothing found" text="Try a different search or turn off a filter." />
        </div>
      ) : (
        <div className="equip-grid large">
          {result.data.map((item) => {
            const available = item.available_quantity > 0;
            return (
              <article key={item.id} className={`equip-card${available ? '' : ' unavailable'}`}>
                <div className="equip-img">
                  {item.image_url ? <img src={item.image_url} alt="" /> : <Icon size={40} aria-hidden="true" />}
                </div>
                <h3>{item.name}</h3>
                <p className="muted">{isFacility ? item.location || 'Campus' : item.category?.name || 'Uncategorized'}</p>
                <p>
                  <span className={`badge ${available ? 'badge-returned' : 'badge-rejected'}`}>
                    {available ? `${item.available_quantity} of ${item.total_quantity} available` : 'Unavailable'}
                  </span>
                </p>
                <div className="equip-actions">
                  <Link to={`/student/${tab === 'facility' ? 'facility' : 'equipment'}/${item.id}`}>Details</Link>
                  {available ? (
                    <Link className="request-link" to={`/student/request/new?type=${tab}&id=${item.id}`}>
                      Request <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="link-disabled">Not available</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Pagination page={page} limit={LIMIT} total={result.total} onChange={setPage} />
    </>
  );
}
