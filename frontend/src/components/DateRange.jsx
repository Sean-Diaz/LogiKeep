// Two date boxes: "From" and "To". Values are YYYY-MM-DD or ''.
export default function DateRange({ from, to, onFrom, onTo }) {
  return (
    <>
      <label className="date-filter">
        From
        <input type="date" value={from} max={to || undefined} onChange={(e) => onFrom(e.target.value)} />
      </label>
      <label className="date-filter">
        To
        <input type="date" value={to} min={from || undefined} onChange={(e) => onTo(e.target.value)} />
      </label>
    </>
  );
}