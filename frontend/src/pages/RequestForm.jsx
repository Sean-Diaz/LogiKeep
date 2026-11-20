import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import Loader from '../components/Loader';
import { useToast } from '../hooks/useToast';
import { listItems, errorMessage } from '../services/inventoryApi';
import { createRequest } from '../services/requestApi';
import { todayISO, formatDate } from '../utils/dates';

const MAX_LINES = 10;
let nextKey = 1;
// value looks like "equipment:<id>" or "facility:<id>"
const newLine = (value = '') => ({ key: nextKey++, value, quantity: 1 });

export default function RequestForm() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [options, setOptions] = useState({ equipment: [], facility: [] });
  const [loading, setLoading] = useState(true);
  const [lines, setLines] = useState([]);
  const [borrowDate, setBorrowDate] = useState(todayISO());
  const [returnDate, setReturnDate] = useState(todayISO());
  const [purpose, setPurpose] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Load everything the student can still borrow.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [eq, fac] = await Promise.all([
          listItems('equipment', { available_only: 'true', limit: 100 }),
          listItems('facility', { available_only: 'true', limit: 100 }),
        ]);
        if (cancelled) return;

        // The Request link on an item card puts ?type=...&id=... in the address.
        const type = params.get('type');
        const id = params.get('id');
        let initial = '';
        if (id && (type === 'equipment' || type === 'facility')) {
          const list = type === 'facility' ? fac.data : eq.data;
          if (list.some((i) => i.id === id)) initial = `${type}:${id}`;
        }

        setOptions({ equipment: eq.data, facility: fac.data });
        setLines([newLine(initial)]);
      } catch (err) {
        if (!cancelled) toast.error(errorMessage(err, 'Could not load the items.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [params, toast]);

  const findItem = (value) => {
    const [kind, id] = value.split(':');
    const list = kind === 'facility' ? options.facility : options.equipment;
    return list.find((i) => i.id === id) || null;
  };

  const updateLine = (key, changes) =>
    setLines((all) => all.map((l) => (l.key === key ? { ...l, ...changes } : l)));

  const removeLine = (key) => setLines((all) => all.filter((l) => l.key !== key));

  const handleBorrowDate = (value) => {
    setBorrowDate(value);
    if (returnDate < value) setReturnDate(value);
  };

  function validate() {
    const found = { lines: {} };
    const today = todayISO();

    if (!borrowDate) found.borrowDate = 'Choose a borrow date.';
    else if (borrowDate < today) found.borrowDate = 'The borrow date cannot be in the past.';

    if (!returnDate) found.returnDate = 'Choose a return date.';
    else if (borrowDate && returnDate < borrowDate) found.returnDate = 'The return date cannot be before the borrow date.';

    if (purpose.length > 500) found.purpose = 'Keep the purpose under 500 characters.';

    const seen = new Set();
    lines.forEach((l) => {
      const problem = {};
      const item = l.value ? findItem(l.value) : null;
      if (!item) {
        problem.value = 'Choose an item.';
      } else {
        if (seen.has(l.value)) problem.value = 'You already chose this item above.';
        seen.add(l.value);
        const qty = Number(l.quantity);
        if (!Number.isInteger(qty) || qty < 1) problem.quantity = 'Enter a whole number, 1 or more.';
        else if (qty > item.available_quantity) problem.quantity = `Only ${item.available_quantity} available.`;
      }
      if (Object.keys(problem).length > 0) found.lines[l.key] = problem;
    });

    return found;
  }

  const hasErrors = (e) => Boolean(e.borrowDate || e.returnDate || e.purpose || Object.keys(e.lines).length > 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (hasErrors(found)) return;

    const items = lines.map((l) => {
      const [kind, id] = l.value.split(':');
      return { [kind === 'facility' ? 'facility_id' : 'equipment_id']: id, quantity: Number(l.quantity) };
    });

    setBusy(true);
    try {
      await createRequest({
        purpose: purpose.trim() || null,
        borrow_date: borrowDate,
        expected_return: returnDate,
        items,
      });
      toast.success('Request submitted. It is now pending approval.');
      navigate('/student/requests');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not submit the request.'));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Loader />;

  const lineErrors = errors.lines || {};

  return (
    <>
      <PageHeader title="Borrowing Request" subtitle="Choose what you need and when you will use it." />

      <div className="request-layout">
        <section className="card">
          <form onSubmit={handleSubmit} className="form" style={{ margin: 0, maxWidth: 'none' }} noValidate>
            {lines.map((l) => (
              <div className="line" key={l.key}>
                <div className="field grow">
                  <label htmlFor={`item-${l.key}`}>Borrow item</label>
                  <select id={`item-${l.key}`} value={l.value} onChange={(e) => updateLine(l.key, { value: e.target.value })}>
                    <option value="">Select an item...</option>
                    <optgroup label="Equipment">
                      {options.equipment.map((i) => (
                        <option key={i.id} value={`equipment:${i.id}`}>
                          {i.name} ({i.available_quantity} available)
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Facilities">
                      {options.facility.map((i) => (
                        <option key={i.id} value={`facility:${i.id}`}>
                          {i.name} ({i.available_quantity} available)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {lineErrors[l.key]?.value && <span className="field-error">{lineErrors[l.key].value}</span>}
                </div>

                <div className="field qty">
                  <label htmlFor={`qty-${l.key}`}>Quantity</label>
                  <input
                    id={`qty-${l.key}`}
                    type="number"
                    min="1"
                    step="1"
                    value={l.quantity}
                    onChange={(e) => updateLine(l.key, { quantity: e.target.value })}
                  />
                  {lineErrors[l.key]?.quantity && <span className="field-error">{lineErrors[l.key].quantity}</span>}
                </div>

                {lines.length > 1 && (
                  <button type="button" className="icon-btn" onClick={() => removeLine(l.key)} aria-label="Remove this item">
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            ))}

            {lines.length < MAX_LINES && (
              <button type="button" className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setLines((a) => [...a, newLine()])}>
                <Plus size={16} aria-hidden="true" /> Add another item
              </button>
            )}

            <div className="field-row">
              <div className="field">
                <label htmlFor="borrow">Borrowed date</label>
                <input id="borrow" type="date" min={todayISO()} value={borrowDate} onChange={(e) => handleBorrowDate(e.target.value)} />
                {errors.borrowDate && <span className="field-error">{errors.borrowDate}</span>}
              </div>
              <div className="field">
                <label htmlFor="return">Returning date</label>
                <input id="return" type="date" min={borrowDate || todayISO()} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
                {errors.returnDate && <span className="field-error">{errors.returnDate}</span>}
              </div>
            </div>

            <div className="field">
              <label htmlFor="purpose">Purpose (optional)</label>
              <textarea id="purpose" rows={3} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Department meeting" />
              {errors.purpose && <span className="field-error">{errors.purpose}</span>}
            </div>

            <div className="btn-row">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Submitting...' : 'Submit request'}
              </button>
              <Link className="btn btn-ghost" to="/student/equipment">Cancel</Link>
            </div>
          </form>
        </section>

        <aside className="card summary">
          <h3>Summary</h3>
          <ul className="list compact">
            {lines.map((l) => {
              const item = l.value ? findItem(l.value) : null;
              return (
                <li key={l.key}>
                  <span>{item ? item.name : 'No item chosen'}</span>
                  <span className="muted">x {l.quantity || 0}</span>
                </li>
              );
            })}
          </ul>
          <p className="muted" style={{ marginTop: '1rem' }}>
            {formatDate(borrowDate)} to {formatDate(returnDate)}
          </p>
          <p className="muted">
            Your request starts as <strong>Pending</strong>. Items are reserved only after an administrator approves it.
          </p>
        </aside>
      </div>
    </>
  );
}