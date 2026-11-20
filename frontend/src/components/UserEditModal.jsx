import { useState } from 'react';
import Modal from './Modal';
import { updateUser } from '../services/userApi';
import { errorMessage } from '../services/inventoryApi';
import { useToast } from '../hooks/useToast';

export default function UserEditModal({ user, isSelf, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    full_name: user.full_name ?? '',
    student_id: user.student_id ?? '',
    program: user.program ?? '',
    year_section: user.year_section ?? '',
    position: user.position ?? 'Student',
    phone: user.phone ?? '',
    role: user.role,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!form.full_name.trim()) found.full_name = 'Full name is required.';
    if (!form.position.trim()) found.position = 'Position is required.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      full_name: form.full_name.trim(),
      student_id: form.student_id.trim() || null,
      program: form.program.trim() || null,
      year_section: form.year_section.trim() || null,
      position: form.position.trim(),
      phone: form.phone.trim() || null,
    };
    if (!isSelf) payload.role = form.role; // an admin cannot change their own role

    setBusy(true);
    try {
      await updateUser(user.id, payload);
      toast.success('User updated.');
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const input = (key, label, props = {}) => (
    <div className="field">
      <label htmlFor={`u-${key}`}>{label}</label>
      <input id={`u-${key}`} value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <span className="field-error">{errors[key]}</span>}
    </div>
  );

  return (
    <Modal wide title="Edit user" onClose={onClose}>
      <p className="muted">{user.email}</p>
      <form onSubmit={handleSubmit} className="form" noValidate>
        {input('full_name', 'Full name')}
        <div className="field-row">
          {input('student_id', 'Student ID')}
          {input('position', 'Position')}
        </div>
        <div className="field-row">
          {input('program', 'Program')}
          {input('year_section', 'Year & Section')}
        </div>
        {input('phone', 'Phone')}
        <div className="field">
          <label htmlFor="u-role">Role</label>
          <select id="u-role" value={form.role} onChange={set('role')} disabled={isSelf}>
            <option value="student">Student</option>
            <option value="admin">Administrator</option>
          </select>
          {isSelf && <span className="muted">You cannot change your own role.</span>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}