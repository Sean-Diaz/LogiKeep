import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, User, Pencil } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import StatusBadge from '../components/StatusBadge';
import Calendar from '../components/Calendar';
import Loader from '../components/Loader';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { listItems, errorMessage } from '../services/inventoryApi';
import { listMyRequests, describeItems } from '../services/requestApi';
import { formatDate } from '../utils/dates';

export default function StudentDashboard() {
  const { profile } = useAuth();
  const toast = useToast();
  const [equipment, setEquipment] = useState([]);
  const [recent, setRecent] = useState([]);
  const [holding, setHolding] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      listItems('equipment', { available_only: 'true', limit: 3 }),
      listMyRequests({ limit: 3 }),
      listMyRequests({ status: 'active', limit: 5 }),
    ])
      .then(([eq, req, active]) => {
        if (cancelled) return;
        setEquipment(eq.data);
        setRecent(req.data);
        setHolding(active.data);
      })
      .catch((err) => { if (!cancelled) toast.error(errorMessage(err, 'Could not load your dashboard.')); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [toast]);

  const name = profile?.full_name || profile?.username || profile?.email || 'Student';

  if (loading) return <Loader />;

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your equipment requests at a glance." />

      <div className="dash-grid">
        <div>
          <section className="card section">
            <div className="section-head">
              <h2>Equipments</h2>
              <Link to="/student/equipment">Browse all</Link>
            </div>
            {equipment.length === 0 ? (
              <p className="muted">Nothing is available right now.</p>
            ) : (
              <div className="equip-grid">
                {equipment.map((item) => (
                  <article key={item.id} className="equip-card">
                    <div className="equip-img"><Package size={40} aria-hidden="true" /></div>
                    <h3>{item.name}</h3>
                    <p className="muted">{item.available_quantity} available</p>
                    <Link className="request-link" to={`/student/request/new?type=equipment&id=${item.id}`}>
                      Request <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="card section">
            <div className="section-head">
              <h2>My Request</h2>
              <Link to="/student/requests">See All</Link>
            </div>
            {recent.length === 0 ? (
              <p className="muted">You have not made any requests yet.</p>
            ) : (
              <ul className="list">
                {recent.map((r) => (
                  <li key={r.id}>
                    <span>{describeItems(r)}</span>
                    <span className="muted">{formatDate(r.created_at)}</span>
                    <StatusBadge status={r.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="dash-aside">
          <section className="card">
            <div className="section-head">
              <h3>Profile</h3>
              <Link to="/student/profile" aria-label="Edit profile"><Pencil size={18} /></Link>
            </div>
            <div className="profile-box">
              <span className="avatar big"><User size={36} aria-hidden="true" /></span>
              <strong>{name}</strong>
            </div>
          </section>

          <section className="card">
            <Calendar />
          </section>

          <section className="card">
            <div className="section-head">
              <h3>Borrowed Items</h3>
              <Link to="/student/requests">View All</Link>
            </div>
            {holding.length === 0 ? (
              <p className="muted">Nothing borrowed right now.</p>
            ) : (
              <ul className="list compact">
                {holding.map((r) => (
                  <li key={r.id}>
                    <span>{describeItems(r)}</span>
                    <span className="muted">
                      {r.status === 'overdue' ? 'Overdue, was due ' : 'Due '}
                      {formatDate(r.expected_return)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}