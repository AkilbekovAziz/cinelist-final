// Page buttons for a DRF paginated list ({ count, next, previous, results }).
export default function Pagination({ page, count, pageSize, onChange }) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Pages">
      <button className="btn btn-small" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Prev</button>
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <button key={p} className={`btn btn-small ${p === page ? "btn-primary" : ""}`} onClick={() => onChange(p)} aria-current={p === page ? "page" : undefined}>
          {p}
        </button>
      ))}
      <button className="btn btn-small" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next →</button>
    </nav>
  );
}
