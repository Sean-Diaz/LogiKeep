import { useEffect, useState } from 'react';
import Modal from './Modal';
import { listCategories, createCategory, updateCategory, errorMessage } from '../services/inventoryApi';
import { useToast } from '../hooks/useToast';
import Loader from './Loader';

export default function CategoryManager({ onClose, onChanged }) {
  const toast = useToast();
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [newName, setNewName] = useState('');
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');

  // Plain async loader for the event-handler path (adding, renaming, toggling).
  const load = async () => {
    try {
      const res = await listCategories(true);
      setCats(res.data);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  // Initial load. setState only happens after an await,
  // which is the shape this lint rule allows inside an effect.
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await listCategories(true);
        if (!ignore) setCats(res.data);
      } catch (err) {
        if (!ignore) toast.error(errorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [toast]);

  // Runs an action, shows a toast, then reloads the list.
  const run = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
      await load();
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return toast.error('Enter a category name.');
    await run(() => createCategory(name), 'Category added.');
    setNewName('');
  };

  const saveRename = async (id) => {
    const name = editName.trim();
    if (!name) return toast.error('Name cannot be empty.');
    await run(() => updateCategory(id, { name }), 'Category renamed.');
    setEditId(null);
  };

  return (
    <Modal wide title="Manage categories" onClose={onClose}>
      <form onSubmit={handleAdd} className="btn-row" style={{ marginBottom: '1rem' }}>
        <input
          className="select"
          style={{ flex: 1, borderRadius: 12 }}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name"
          aria-label="New category name"
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>Add</button>
      </form>

      {loading ? (
        <Loader />
      ) : (
        <ul className="list">
          {cats.map((c) => (
            <li key={c.id}>
              {editId === c.id ? (
                <>
                  <input
                    className="select"
                    style={{ flex: 1, borderRadius: 12 }}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="Category name"
                  />
                  <span className="row-actions">
                    <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => saveRename(c.id)}>Save</button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditId(null)}>Cancel</button>
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {c.name}{' '}
                    <span className={`badge ${c.is_active ? 'badge-active' : 'badge-inactive'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </span>
                  <span className="row-actions">
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      onClick={() => { setEditId(c.id); setEditName(c.name); }}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-ghost"
                      disabled={busy}
                      onClick={() =>
                        run(
                          () => updateCategory(c.id, { is_active: !c.is_active }),
                          c.is_active ? 'Category deactivated.' : 'Category activated.'
                        )
                      }
                    >
                      {c.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="muted" style={{ marginTop: '1rem' }}>
        Deactivated categories stay on existing items but cannot be chosen for new ones.
      </p>
    </Modal>
  );
}