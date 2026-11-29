import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../components/useApi";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";
import Spinner from "../components/Spinner";

// Public page: GET /api/movies/ works without a token.
export default function MoviesPage() {
  const { isAuthenticated } = useAuth();
  const { data: movies, loading, error, reload } = useApi(() => api.get("/movies/"));

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Movies</h1>
          <p className="muted">The catalog is public. Log in to review movies and keep a watchlist.</p>
        </div>
        {isAuthenticated ? (
          <Link to="/movies/new" className="btn btn-primary">+ Add movie</Link>
        ) : (
          <Link to="/login" className="btn">Log in to add movies</Link>
        )}
      </div>

      {loading && <Spinner text="Loading movies..." />}
      <ErrorMessage error={error} onRetry={reload} />
      {movies && movies.length === 0 && <p className="muted">No movies yet.</p>}

      <div className="grid">
        {movies?.map((m) => (
          <Link key={m.id} to={`/movies/${m.id}`} className="card movie-card">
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
    </section>
  );
}
