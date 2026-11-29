import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../components/useApi";
import ErrorMessage from "../components/ErrorMessage";
import Spinner from "../components/Spinner";

const STATUSES = [
  { value: "planned", label: "📌 Planned" },
  { value: "watching", label: "▶️ Watching" },
  { value: "watched", label: "✅ Watched" },
];

// Protected page: the user's own watchlist. Every request carries the JWT token,
// and the backend only returns items that belong to request.user.
export default function WatchlistPage() {
  const { data: items, setData: setItems, loading, error, reload } = useApi(() => api.get("/watchlist/"));
  const moviesQ = useApi(() => api.get("/movies/"));
  const [tab, setTab] = useState("all");
  const [actionError, setActionError] = useState(null);
  const [newMovie, setNewMovie] = useState("");
  const [adding, setAdding] = useState(false);

  const notInList = useMemo(() => {
    const ids = new Set(items?.map((i) => i.movie));
    return moviesQ.data?.filter((m) => !ids.has(m.id)) ?? [];
  }, [items, moviesQ.data]);

  const visible = items?.filter((i) => tab === "all" || i.status === tab) ?? [];

  async function add(e) {
    e.preventDefault();
    if (!newMovie) return;
    setAdding(true);
    setActionError(null);
    try {
      const item = await api.post("/watchlist/", { movie: Number(newMovie), status: "planned" });
      setItems([item, ...items]);
      setNewMovie("");
    } catch (err) {
      setActionError(err);
    } finally {
      setAdding(false);
    }
  }

  async function update(item, changes) {
    setActionError(null);
    try {
      const updated = await api.patch(`/watchlist/${item.id}/`, changes);
      setItems(items.map((i) => (i.id === item.id ? updated : i)));
    } catch (err) {
      setActionError(err);
    }
  }

  async function remove(item) {
    setActionError(null);
    try {
      await api.delete(`/watchlist/${item.id}/`);
      setItems(items.filter((i) => i.id !== item.id));
    } catch (err) {
      setActionError(err);
    }
  }

  const count = (s) => items?.filter((i) => s === "all" || i.status === s).length ?? 0;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>My watchlist</h1>
          <p className="muted">Only you can see this list.</p>
        </div>
      </div>

      <form className="card add-row" onSubmit={add}>
        <select value={newMovie} onChange={(e) => setNewMovie(e.target.value)} disabled={moviesQ.loading}>
          <option value="">{moviesQ.loading ? "Loading movies..." : "Choose a movie to add..."}</option>
          {notInList.map((m) => (
            <option key={m.id} value={m.id}>{m.title} ({m.year})</option>
          ))}
        </select>
        <button className="btn btn-primary" disabled={!newMovie || adding}>{adding ? "Adding..." : "Add"}</button>
      </form>

      <div className="tabs">
        {[{ value: "all", label: "All" }, ...STATUSES].map((s) => (
          <button key={s.value} className={`tab ${tab === s.value ? "active" : ""}`} onClick={() => setTab(s.value)}>
            {s.label} <span className="muted">{count(s.value)}</span>
          </button>
        ))}
      </div>

      <ErrorMessage error={actionError} />
      {loading && <Spinner text="Loading your watchlist..." />}
      <ErrorMessage error={error} onRetry={reload} />
      {items && visible.length === 0 && <p className="muted">Nothing here yet.</p>}

      <div className="list">
        {visible.map((item) => (
          <WatchItem key={item.id} item={item} onUpdate={update} onRemove={remove} />
        ))}
      </div>
    </section>
  );
}

function WatchItem({ item, onUpdate, onRemove }) {
  const [note, setNote] = useState(item.note);
  const m = item.movie_detail;
  return (
    <div className="card watch-item">
      <div className="watch-main">
        <Link to={`/movies/${m.id}`}><strong>{m.title}</strong></Link>
        <span className="muted small"> {m.year} · {m.director_name || "unknown"}</span>
        <input
          className="note-input"
          placeholder="Add a note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => note !== item.note && onUpdate(item, { note })}
        />
      </div>
      <select value={item.status} onChange={(e) => onUpdate(item, { status: e.target.value })}>
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
      <button className="btn btn-danger btn-small" onClick={() => onRemove(item)} title="Remove">✕</button>
    </div>
  );
}
