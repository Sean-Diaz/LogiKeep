import { ChevronLeft, ChevronRight } from 'lucide-react';

// Builds [1, '…', 4, 5, 6, '…', 20] style lists.
function buildPages(page, totalPages) {
  const wanted = new Set([1, totalPages, page - 1, page, page + 1]);
  const list = [...wanted].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push(`gap-${p}`);
    out.push(p);
  });
  return out;
}

export default function Pagination({ page, limit, total, onChange }) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null;

  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeft size={16} />
      </button>
      {buildPages(page, totalPages).map((p) =>
        typeof p === 'string' ? (
          <span key={p} className="gap">…</span>
        ) : (
          <button
            key={p}
            type="button"
            className={p === page ? 'active' : ''}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onChange(p)}
          >
            {p}
          </button>
        )
      )}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Next page">
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}