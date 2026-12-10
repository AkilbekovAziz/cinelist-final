import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { moviesService } from "../api/moviesService";
import { watchlistService } from "../api/watchlistService";
import { useApi } from "../components/useApi";
import ErrorMessage from "../components/ErrorMessage";
import Spinner from "../components/Spinner";

const SORTS = [
  { value: "-added_at", label: "Recently added" },
  { value: "movie__title", label: "Title A–Z" },
  { value: "-movie__year", label: "Newest movies" },
];

const STATUSES = [
  { value: "planned", label: "📌 Planned" },
  { value: "watching", label: "▶️ Watching" },
  { value: "watched", label: "✅ Watched" },
];

// Protected page: the user's own watchlist. Every request carries the JWT token,
// and the backend only returns items that belong to request.user.
export default function WatchlistPage() {
  // Tab and sort order live in the URL (?status=watched&ordering=movie__title) and survive a reload.
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("status") || "all";
  const ordering = searchParams.get("ordering") || "";

  // The whole list (for counts and the "add" dropdown) ...
  const { data: items, setData: setItems, loading, error, reload } = useApi(() => watchlistService.list());
  // ... and the visible part, filtered and sorted by the server: GET /api/watchlist/?status=&ordering=
  const visibleQ = useApi(
    () => watchlistService.list({ status: tab === "all" ? "" : tab, ordering }),
    [tab, ordering]
  );
  const moviesQ = useApi(() => moviesService.all());
  const [actionError, setActionError] = useState(null);
  const [newMovie, setNewMovie] = useState("");
  const [adding, setAdding] = useState(false);

  const notInList = useMemo(() => {
    const ids = new Set(items?.map((i) => i.movie));
    return moviesQ.data?.filter((m) => !ids.has(m.id)) ?? [];
  }, [items, moviesQ.data]);

  const visible = visibleQ.data ?? [];

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  }

  async function add(e) {
    e.preventDefault();
    if (!newMovie) return;
    setAdding(true);
    setActionError(null);
    try {
      const item = await watchlistService.add(Number(newMovie));
      setItems([item, ...items]);
      await visibleQ.reload();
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
      const updated = await watchlistService.update(item.id, changes);
      setItems(items.map((i) => (i.id === item.id ? updated : i)));
      visibleQ.setData(visible.map((i) => (i.id === item.id ? updated : i)));
      if (changes.status && tab !== "all") await visibleQ.reload(); // the item may leave this tab
    } catch (err) {
      setActionError(err);
    }
  }

  async function remove(item) {
    setActionError(null);
    try {
      await watchlistService.remove(item.id);
      setItems(items.filter((i) => i.id !== item.id));
      visibleQ.setData(visible.filter((i) => i.id !== item.id));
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
          <button key={s.value} className={`tab ${tab === s.value ? "active" : ""}`} onClick={() => setParam("status", s.value)}>
            {s.label} <span className="muted">{count(s.value)}</span>
          </button>
        ))}
      </div>

      <div className="row-end">
        <select value={ordering || "-added_at"} onChange={(e) => setParam("ordering", e.target.value === "-added_at" ? "" : e.target.value)} aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      <ErrorMessage error={actionError} />
      {(loading || visibleQ.loading) && <Spinner text="Loading your watchlist..." />}
      <ErrorMessage error={error || visibleQ.error} onRetry={() => { reload(); visibleQ.reload(); }} />
      {visibleQ.data && visible.length === 0 && <p className="muted">Nothing here yet.</p>}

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
