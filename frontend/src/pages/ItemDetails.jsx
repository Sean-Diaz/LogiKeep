import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Package, Building2 } from 'lucide-react';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { useAuth } from '../hooks/useAuth';
import { getItem } from '../services/inventoryApi';

// kind: 'equipment' | 'facility'
export default function ItemDetails({ kind = 'equipment' }) {
  const { id } = useParams();
  const { profile } = useAuth();
  const role = profile?.role;
  const [item, setItem] = useState(null);
  const [failed, setFailed] = useState(false);
  // Snapshot key of the last finished fetch; spinner shows until it matches
  // the item currently on screen.
  const [loadedKey, setLoadedKey] = useState('');
  const detailKey = `${kind}|${id}`;
  const isFacility = kind === 'facility';
  const loading = loadedKey !== detailKey;

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const data = await getItem(kind, id);
        if (!ignore) {
          setItem(data);
          setFailed(false);
        }
      } catch {
        if (!ignore) {
          setItem(null);
          setFailed(true);
        }
      } finally {
        if (!ignore) setLoadedKey(detailKey);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [detailKey, kind, id]);

  const backTo =
    role === 'admin'
      ? isFacility ? '/admin/facilities' : '/admin/inventory'
      : `/student/equipment${isFacility ? '?tab=facility' : ''}`;

  if (loading) return <Loader />;

  const back = (
    <Link className="back-link" to={backTo}>
      <ArrowLeft size={16} aria-hidden="true" /> Back
    </Link>
  );

  if (failed || !item) {
    return (
      <>
        {back}
        <div className="card">
          <EmptyState title="Not found" text="This item does not exist or is no longer available." />
        </div>
      </>
    );
  }

  const Icon = isFacility ? Building2 : Package;
  const borrowed = item.total_quantity - item.available_quantity;
  const available = item.available_quantity > 0;

  return (
    <>
      {back}
      <section className="card detail">
        <div className="detail-img">
          {item.image_url ? <img src={item.image_url} alt={item.name} /> : <Icon size={72} aria-hidden="true" />}
        </div>

        <div>
          <h1>{item.name}</h1>
          <p className="muted">
            {isFacility ? item.location || 'Campus' : item.category?.name || 'Uncategorized'}
            {!item.is_active && ' · Inactive'}
          </p>

          <p>
            <span className={`badge ${available ? 'badge-returned' : 'badge-rejected'}`}>
              {available ? 'Available' : 'Unavailable'}
            </span>
          </p>

          <p>{item.description || 'No description yet.'}</p>

          <div className="detail-stats">
            <div><strong>{item.total_quantity}</strong>Total</div>
            <div><strong>{item.available_quantity}</strong>Available</div>
            <div><strong>{borrowed}</strong>Borrowed</div>
          </div>

          {role === 'student' &&
            (available ? (
              <Link className="btn" to={`/student/request/new?type=${kind}&id=${item.id}`}>
                Request to borrow
              </Link>
            ) : (
              <button type="button" className="btn" disabled>Currently unavailable</button>
            ))}
        </div>
      </section>
    </>
  );
}