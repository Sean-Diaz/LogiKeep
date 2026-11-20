import { useState } from 'react';
import Modal from './Modal';

// A pop-up with one text box. Used for the reject reason, approval note, and return condition.
export default function ReasonModal({
  title, message, label, placeholder = '', required = false,
  confirmLabel = 'Confirm', danger = false, busy = false, onSubmit, onClose,
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (required && value.length < 3) {
      setError('Please write at least a few words.');
      return;
    }
    if (value.length > 500) {
      setError('Keep it under 500 characters.');
      return;
    }
    setError('');
    onSubmit(value);
  };

  return (
    <Modal title={title} onClose={onClose}>
      {message && <p>{message}</p>}
      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="field">
          <label htmlFor="reason">{label}</label>
          <textarea id="reason" rows={3} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} />
          {error && <span className="field-error">{error}</span>}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy}>
            {busy ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}