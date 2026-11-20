import { useState } from 'react';
import Modal from './Modal';
import { createItem, updateItem, errorMessage } from '../services/inventoryApi';
import { useToast } from '../hooks/useToast';

// kind: 'equipment' | 'facility'. item: null = create, object = edit.
export default function ItemFormModal({ kind, item, categories = [], onClose, onSaved }) {
  const toast = useToast();
  const isFacility = kind === 'facility';
  const editing = Boolean(item);
  const borrowed = editing ? item.total_quantity - item.available_quantity : 0;

  const [form, setForm] = useState({
    name: item?.name ?? '',
    description: item?.description ?? '',
    category_id: item?.category_id ?? '',
    location: item?.location ?? '',
    image_url: item?.image_url ?? '',
    total_quantity: item?.total_quantity ?? (isFacility ? 1 : 0),
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function validate() {
    const found = {};
    if (!form.name.trim()) found.name = 'Name is required.';

    const qty = Number(form.total_quantity);
    if (form.total_quantity === '' || !Number.isInteger(qty) || qty < 0) {
      found.total_quantity = 'Enter a whole number, 0 or higher.';
    } else if (editing && qty < borrowed) {
      found.total_quantity = `${borrowed} are currently out, so the total cannot be lower than ${borrowed}.`;
    }

    if (form.image_url.trim()) {
      try {
        new URL(form.image_url.trim());
      } catch {
        found.image_url = 'Enter a full link, starting with https://';
      }
    }
    return found;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      total_quantity: Number(form.total_quantity),
    };
    if (isFacility) payload.location = form.location.trim() || null;
    else payload.category_id = form.category_id || null;

    setBusy(true);
    try {
      if (editing) await updateItem(kind, item.id, payload);
      else await createItem(kind, payload);
      toast.success(editing ? 'Changes saved.' : 'Added successfully.');
      onSaved();
    } catch (err) {
      // Show backend field errors under the matching inputs when possible.
      const details = err.response?.data?.details;
      if (Array.isArray(details) && details.length > 0) {
        const mapped = {};
        details.forEach((d) => { mapped[d.field] = d.message; });
        setErrors(mapped);
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const label = isFacility ? 'facility' : 'item';

  return (
    <Modal wide title={`${editing ? 'Edit' : 'Add'} ${label}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="field">
          <label htmlFor="f-name">Name</label>
          <input id="f-name" value={form.name} onChange={set('name')} placeholder={isFacility ? 'e.g. Basketball Court' : 'e.g. Chair'} />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label htmlFor="f-desc">Description (optional)</label>
          <textarea id="f-desc" rows={3} value={form.description} onChange={set('description')} />
          {errors.description && <span className="field-error">{errors.description}</span>}
        </div>

        {isFacility ? (
          <div className="field">
            <label htmlFor="f-loc">Location (optional)</label>
            <input id="f-loc" value={form.location} onChange={set('location')} placeholder="e.g. Main building" />
            {errors.location && <span className="field-error">{errors.location}</span>}
          </div>
        ) : (
          <div className="field">
            <label htmlFor="f-cat">Category</label>
            <select id="f-cat" value={form.category_id} onChange={set('category_id')}>
              <option value="">No category</option>
              {categories.filter((c) => c.is_active).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="field">
          <label htmlFor="f-qty">Total quantity</label>
          <input id="f-qty" type="number" min="0" step="1" value={form.total_quantity} onChange={set('total_quantity')} />
          {editing && borrowed > 0 && (
            <span className="muted">{borrowed} currently borrowed or reserved. The total cannot go below that.</span>
          )}
          {errors.total_quantity && <span className="field-error">{errors.total_quantity}</span>}
        </div>

        <div className="field">
          <label htmlFor="f-img">Image link (optional)</label>
          <input id="f-img" value={form.image_url} onChange={set('image_url')} placeholder="https://..." />
          {errors.image_url && <span className="field-error">{errors.image_url}</span>}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving...' : editing ? 'Save changes' : `Add ${label}`}
          </button>
        </div>
      </form>
    </Modal>
  );
}