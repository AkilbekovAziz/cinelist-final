import { useEffect, useState } from "react";
import { genresService } from "../api/catalogService";
import { decodeJwt, tokens } from "../api/tokens";
import { useAuth } from "../context/AuthContext";
import ErrorMessage, { FieldError } from "../components/ErrorMessage";

// Protected page: current user info, update username/profile, change password.
export default function ProfilePage() {
  const { user } = useAuth();
  return (
    <section>
      <h1>Profile</h1>
      <div className="profile-grid">
        <UserInfo user={user} />
        <div className="stack">
          <EditProfileForm user={user} />
          <ChangePasswordForm />
        </div>
      </div>
    </section>
  );
}

function UserInfo({ user }) {
  // Re-read the token on every render of this card so the countdown stays correct after a refresh.
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const payload = decodeJwt(tokens.getAccess() || "");
  const secondsLeft = payload ? Math.max(0, payload.exp - Math.floor(Date.now() / 1000)) : 0;

  return (
    <div className="card">
      <div className="avatar">{user.username.slice(0, 1).toUpperCase()}</div>
      <h2>{user.first_name || user.last_name ? `${user.first_name} ${user.last_name}`.trim() : user.username}</h2>
      <dl className="info">
        <dt>User ID</dt><dd>{user.id}</dd>
        <dt>Username</dt><dd>{user.username}</dd>
        <dt>Email</dt><dd>{user.email || "—"}</dd>
        <dt>City</dt><dd>{user.profile?.city || "—"}</dd>
        <dt>Favorite genre</dt><dd>{user.profile?.favorite_genre_name || "—"}</dd>
        <dt>Bio</dt><dd>{user.profile?.bio || "—"}</dd>
        <dt>Joined</dt><dd>{new Date(user.date_joined).toLocaleDateString()}</dd>
        <dt>Last login</dt><dd>{user.last_login ? new Date(user.last_login).toLocaleString() : "—"}</dd>
        <dt>Reviews</dt><dd>{user.reviews_count}</dd>
        <dt>Watchlist</dt><dd>{user.watchlist_count} movies</dd>
      </dl>
      <details className="jwt">
        <summary>JWT access token (expires in {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")})</summary>
        <pre>{JSON.stringify(payload, null, 2)}</pre>
        <small className="muted">The payload is base64-encoded, not encrypted. The signature is checked by Django.</small>
      </details>
    </div>
  );
}

function EditProfileForm({ user }) {
  const { updateProfile } = useAuth();
  const [genres, setGenres] = useState([]);
  const [form, setForm] = useState({
    username: user.username,
    email: user.email,
    first_name: user.first_name,
    last_name: user.last_name,
    bio: user.profile?.bio ?? "",
    city: user.profile?.city ?? "",
    favorite_genre: user.profile?.favorite_genre ?? "",
  });
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    genresService.list().then(setGenres).catch(() => setGenres([]));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage("");
    try {
      const { bio, city, favorite_genre, ...userFields } = form;
      await updateProfile({
        ...userFields,
        username: userFields.username.trim(),
        profile: { bio, city, favorite_genre: favorite_genre === "" ? null : Number(favorite_genre) },
      });
      setMessage("Profile updated.");
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const fe = error?.fieldErrors;

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Edit profile</h2>
      <ErrorMessage error={error} />
      {message && <div className="alert alert-success">{message}</div>}
      <label>
        Username
        <input value={form.username} onChange={set("username")} required />
        <FieldError errors={fe} name="username" />
      </label>
      <div className="row">
        <label>
          First name
          <input value={form.first_name} onChange={set("first_name")} />
        </label>
        <label>
          Last name
          <input value={form.last_name} onChange={set("last_name")} />
        </label>
      </div>
      <label>
        Email
        <input type="email" value={form.email} onChange={set("email")} />
        <FieldError errors={fe} name="email" />
      </label>
      <div className="row">
        <label>
          City
          <input value={form.city} onChange={set("city")} />
        </label>
        <label>
          Favorite genre
          <select value={form.favorite_genre} onChange={set("favorite_genre")}>
            <option value="">— none —</option>
            {genres.map((g) => (
              <option key={g.id} value={g.id}>{g.emoji} {g.name}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Bio
        <textarea rows="2" value={form.bio} onChange={set("bio")} />
      </label>
      <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
    </form>
  );
}

function ChangePasswordForm() {
  const { changePassword } = useAuth();
  const empty = { old_password: "", new_password: "", new_password2: "" };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage("");
    try {
      await changePassword(form);
      setForm(empty);
      setMessage("Password changed. Use the new password next time you log in.");
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const fe = error?.fieldErrors;

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>Change password</h2>
      <ErrorMessage error={error} />
      {message && <div className="alert alert-success">{message}</div>}
      <label>
        Current password
        <input type="password" value={form.old_password} onChange={set("old_password")} autoComplete="current-password" required />
        <FieldError errors={fe} name="old_password" />
      </label>
      <label>
        New password
        <input type="password" value={form.new_password} onChange={set("new_password")} autoComplete="new-password" minLength={8} required />
        <FieldError errors={fe} name="new_password" />
      </label>
      <label>
        Confirm new password
        <input type="password" value={form.new_password2} onChange={set("new_password2")} autoComplete="new-password" required />
        <FieldError errors={fe} name="new_password2" />
      </label>
      <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Change password"}</button>
    </form>
  );
}
