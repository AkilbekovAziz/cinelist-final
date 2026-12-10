import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { moviesService } from "../api/moviesService";
import { directorsService, genresService } from "../api/catalogService";
import ErrorMessage, { FieldError } from "../components/ErrorMessage";
import Spinner from "../components/Spinner";

// Protected page: create (POST) or edit (PUT) a movie.
export default function MovieFormPage() {
  const { id } = useParams(); // undefined on /movies/new
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({ title: "", year: new Date().getFullYear(), description: "", director: "", genre_ids: [] });
  const [directors, setDirectors] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [d, g, movie] = await Promise.all([
          directorsService.list(),
          genresService.list(),
          isEdit ? moviesService.get(id) : null,
        ]);
        setDirectors(d);
        setGenres(g);
        if (movie) {
          setForm({
            title: movie.title,
            year: movie.year,
            description: movie.description,
            director: movie.director ?? "",
            genre_ids: movie.genres.map((x) => x.id),
          });
        }
      } catch (err) {
        setLoadError(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, isEdit]);

  function toggleGenre(gid) {
    setForm((f) => ({
      ...f,
      genre_ids: f.genre_ids.includes(gid) ? f.genre_ids.filter((x) => x !== gid) : [...f.genre_ids, gid],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = { ...form, year: Number(form.year), director: form.director === "" ? null : Number(form.director) };
    try {
      const movie = isEdit ? await moviesService.update(id, body) : await moviesService.create(body);
      navigate(`/movies/${movie.id}`);
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  if (loading) return <Spinner />;
  if (loadError) return <ErrorMessage error={loadError} />;

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const fe = error?.fieldErrors;

  return (
    <section className="narrow">
      <Link to={isEdit ? `/movies/${id}` : "/"} className="muted">← Back</Link>
      <h1>{isEdit ? "Edit movie" : "Add a movie"}</h1>
      <form className="card form" onSubmit={handleSubmit}>
        <ErrorMessage error={error} />
        <label>
          Title
          <input value={form.title} onChange={set("title")} required />
          <FieldError errors={fe} name="title" />
        </label>
        <label>
          Year
          <input type="number" value={form.year} onChange={set("year")} min="1888" max="2100" required />
          <FieldError errors={fe} name="year" />
        </label>
        <label>
          Director
          <select value={form.director} onChange={set("director")}>
            <option value="">— none —</option>
            {directors.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <FieldError errors={fe} name="director" />
        </label>
        <fieldset>
          <legend>Genres</legend>
          <div className="chips">
            {genres.map((g) => (
              <label key={g.id} className={`chip chip-toggle ${form.genre_ids.includes(g.id) ? "on" : ""}`}>
                <input type="checkbox" checked={form.genre_ids.includes(g.id)} onChange={() => toggleGenre(g.id)} />
                {g.emoji} {g.name}
              </label>
            ))}
          </div>
          <FieldError errors={fe} name="genre_ids" />
        </fieldset>
        <label>
          Description
          <textarea rows="4" value={form.description} onChange={set("description")} />
        </label>
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : isEdit ? "Save changes" : "Create movie"}</button>
      </form>
    </section>
  );
}
