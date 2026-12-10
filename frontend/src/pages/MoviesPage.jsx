import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { moviesService } from "../api/moviesService";
import { directorsService, genresService } from "../api/catalogService";
import { useApi } from "../components/useApi";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";
import Spinner from "../components/Spinner";
import Pagination from "../components/Pagination";

const PAGE_SIZE = 12;

const SORTS = [
  { value: "-year", label: "Newest first" },
  { value: "year", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
  { value: "-title", label: "Title Z–A" },
  { value: "-avg_rating", label: "Best rated" },
  { value: "-num_reviews", label: "Most reviewed" },
  { value: "-created_at", label: "Recently added" },
];

// Every filter lives in the URL (?search=dune&genre=1&ordering=-year&page=2),
// so a page reload, the back button or a shared link shows exactly the same list.
const FILTER_KEYS = ["search", "genre", "director", "year_min", "year_max", "ordering", "mine", "page"];

// Public page: GET /api/movies/ works without a token.
export default function MoviesPage() {
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const params = Object.fromEntries(FILTER_KEYS.map((k) => [k, searchParams.get(k) ?? ""]));
  if (!isAuthenticated) params.mine = ""; // "my movies" only exists for logged-in users
  const page = Number(params.page) || 1;
  const queryKey = JSON.stringify(params);

  const { data, loading, error, reload } = useApi(
    () => moviesService.list({ ...params, page_size: PAGE_SIZE }),
    [queryKey]
  );
  const genresQ = useApi(() => genresService.list());
  const directorsQ = useApi(() => directorsService.list());

  // The search box is typed into freely and written to the URL after a short pause.
  const [searchText, setSearchText] = useState(params.search);
  useEffect(() => setSearchText(params.search), [params.search]);
  useEffect(() => {
    if (searchText === params.search) return undefined;
    const t = setTimeout(() => setParam("search", searchText), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  // Change one filter: keep the others, go back to page 1, drop empty values.
  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value === null || value === false) next.delete(key);
    else next.set(key, value);
    if (key !== "page") next.delete("page");
    setSearchParams(next);
  }

  const hasFilters = FILTER_KEYS.some((k) => k !== "page" && k !== "ordering" && params[k]);
  const movies = data?.results;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Movies</h1>
          <p className="muted">
            {isAuthenticated
              ? "Add movies, write reviews and keep your private watchlist."
              : "The catalog is public. Sign up to review movies and keep a watchlist."}
          </p>
        </div>
        {isAuthenticated ? (
          <Link to="/movies/new" className="btn btn-primary">+ Add movie</Link>
        ) : (
          <Link to="/register" className="btn">Sign up to add movies</Link>
        )}
      </div>

      <div className="card filters">
        <input
          type="search"
          placeholder="Search by title, description or director..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          aria-label="Search"
        />
        <select value={params.genre} onChange={(e) => setParam("genre", e.target.value)} aria-label="Genre">
          <option value="">All genres</option>
          {genresQ.data?.map((g) => (
            <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>
          ))}
        </select>
        <select value={params.director} onChange={(e) => setParam("director", e.target.value)} aria-label="Director">
          <option value="">All directors</option>
          {directorsQ.data?.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <input
          type="number" placeholder="Year from" value={params.year_min} min="1888" max="2100"
          onChange={(e) => setParam("year_min", e.target.value)} aria-label="Year from"
        />
        <input
          type="number" placeholder="Year to" value={params.year_max} min="1888" max="2100"
          onChange={(e) => setParam("year_max", e.target.value)} aria-label="Year to"
        />
        <select value={params.ordering || "-year"} onChange={(e) => setParam("ordering", e.target.value === "-year" ? "" : e.target.value)} aria-label="Sort">
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        {isAuthenticated && (
          <label className="check">
            <input type="checkbox" checked={params.mine === "true"} onChange={(e) => setParam("mine", e.target.checked ? "true" : "")} />
            Only movies I added
          </label>
        )}
        {hasFilters && (
          <button className="btn btn-ghost btn-small" onClick={() => setSearchParams(params.ordering ? { ordering: params.ordering } : {})}>
            Clear filters
          </button>
        )}
      </div>

      {data && <p className="muted small">{data.count} movie{data.count === 1 ? "" : "s"} found</p>}
      {loading && <Spinner text="Loading movies..." />}
      <ErrorMessage error={error} onRetry={reload} />
      {movies && movies.length === 0 && <p className="muted">No movies match these filters.</p>}

      <div className="grid">
        {movies?.map((m) => (
          <Link key={m.id} to={`/movies/${m.id}`} state={{ backTo: `/${searchParams.size ? `?${searchParams}` : ""}` }} className="card movie-card">
            <div className="movie-card-top">
              <h3>{m.title}</h3>
              <span className="badge">{m.year}</span>
            </div>
            <p className="muted small">{m.director_name || "Unknown director"}</p>
            <div className="chips">
              {m.genres.map((g) => (
                <span key={g.id} className="chip">{g.emoji} {g.name}</span>
              ))}
            </div>
            <p className="rating">
              {m.average_rating ? `★ ${m.average_rating}` : "No ratings yet"}
              <span className="muted small"> · {m.reviews_count} reviews</span>
            </p>
          </Link>
        ))}
      </div>

      {data && <Pagination page={page} count={data.count} pageSize={PAGE_SIZE} onChange={(p) => setParam("page", p === 1 ? "" : p)} />}
    </section>
  );
}
