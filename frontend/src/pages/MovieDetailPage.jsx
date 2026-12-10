import { useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { moviesService } from "../api/moviesService";
import { reviewsService } from "../api/reviewsService";
import { watchlistService } from "../api/watchlistService";
import { useApi } from "../components/useApi";
import { useAuth } from "../context/AuthContext";
import ErrorMessage, { FieldError } from "../components/ErrorMessage";
import Spinner from "../components/Spinner";

export default function MovieDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  // Back to the catalog with the same filters/page the user came from
  const backTo = useLocation().state?.backTo || "/";

  const { data: movie, loading, error, reload } = useApi(() => moviesService.get(id), [id]);
  // Server-side filter: GET /api/reviews/?movie=<id>
  const reviewsQ = useApi(() => reviewsService.forMovie(id), [id]);
  const watchQ = useApi(
    async () => (isAuthenticated ? (await watchlistService.list()).find((w) => w.movie === Number(id)) || null : null),
    [id, isAuthenticated]
  );

  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const isOwner = user && (movie.created_by === user.username || movie.created_by === null);
  const myReview = user && reviewsQ.data?.find((r) => r.author === user.username);

  async function addToWatchlist() {
    setBusy(true);
    setActionError(null);
    try {
      await watchlistService.add(movie.id);
      await watchQ.reload();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function deleteMovie() {
    if (!window.confirm(`Delete "${movie.title}"?`)) return;
    setBusy(true);
    try {
      await moviesService.remove(movie.id);
      navigate(backTo);
    } catch (err) {
      setActionError(err);
      setBusy(false);
    }
  }

  async function refreshAll() {
    await Promise.all([reload(), reviewsQ.reload()]);
  }

  return (
    <section>
      <Link to={backTo} className="muted">← All movies</Link>
      <div className="card detail">
        <div className="page-head">
          <div>
            <h1>{movie.title} <span className="muted">({movie.year})</span></h1>
            <p className="muted">
              Directed by {movie.director_name || "unknown"} · added by {movie.created_by || "CineList"}
            </p>
          </div>
          <div className="big-rating">{movie.average_rating ? `★ ${movie.average_rating}` : "—"}</div>
        </div>
        <div className="chips">
          {movie.genres.map((g) => (
            <span key={g.id} className="chip">{g.emoji} {g.name}</span>
          ))}
        </div>
        <p>{movie.description || <span className="muted">No description.</span>}</p>

        <ErrorMessage error={actionError} />
        <div className="actions">
          {isAuthenticated ? (
            watchQ.loading ? null : watchQ.data ? (
              <Link to="/watchlist" className="btn">✓ In your watchlist ({watchQ.data.status})</Link>
            ) : (
              <button className="btn btn-primary" onClick={addToWatchlist} disabled={busy}>
                + Add to watchlist
              </button>
            )
          ) : (
            <Link to="/login" state={{ from: { pathname: `/movies/${id}` } }} className="btn">
              Log in to add to watchlist
            </Link>
          )}
          {isOwner && (
            <>
              <Link to={`/movies/${movie.id}/edit`} className="btn">Edit</Link>
              <button className="btn btn-danger" onClick={deleteMovie} disabled={busy}>Delete</button>
            </>
          )}
        </div>
      </div>

      <h2>Reviews ({reviewsQ.data?.length ?? 0})</h2>
      {isAuthenticated ? (
        <ReviewForm key={myReview?.id || "new"} movieId={movie.id} review={myReview} onSaved={refreshAll} />
      ) : (
        <p className="muted">
          <Link to="/login" state={{ from: { pathname: `/movies/${id}` } }}>Log in</Link> to write a review.
        </p>
      )}
      {reviewsQ.loading && <Spinner text="Loading reviews..." />}
      <ErrorMessage error={reviewsQ.error} onRetry={reviewsQ.reload} />
      <div className="list">
        {reviewsQ.data?.map((r) => (
          <div key={r.id} className="card review">
            <div className="review-head">
              <strong>{r.author}</strong>
              <span className="badge">★ {r.rating}/10</span>
            </div>
            {r.text && <p>{r.text}</p>}
            <small className="muted">{new Date(r.created_at).toLocaleDateString()}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function ReviewForm({ movieId, review, onSaved }) {
  const [form, setForm] = useState({ rating: review?.rating ?? 8, text: review?.text ?? "" });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage("");
    try {
      const body = { movie: movieId, rating: Number(form.rating), text: form.text };
      if (review) await reviewsService.update(review.id, body);
      else await reviewsService.create(body);
      setMessage("Review saved.");
      await onSaved();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete your review?")) return;
    setSaving(true);
    try {
      await reviewsService.remove(review.id);
      await onSaved();
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <form className="card form review-form" onSubmit={save}>
      <strong>{review ? "Your review" : "Write a review"}</strong>
      <ErrorMessage error={error} />
      {message && <div className="alert alert-success">{message}</div>}
      <label>
        Rating: {form.rating}/10
        <input type="range" min="1" max="10" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })} />
        <FieldError errors={error?.fieldErrors} name="rating" />
      </label>
      <label>
        Text
        <textarea rows="3" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
      </label>
      <div className="actions">
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : review ? "Update review" : "Post review"}</button>
        {review && <button type="button" className="btn btn-danger" onClick={remove} disabled={saving}>Delete</button>}
      </div>
    </form>
  );
}
