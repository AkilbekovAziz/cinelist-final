import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // ProtectedRoute put the page the user wanted into state.from
  // pathname + search, so query parameters like ?status=watched are kept after login
  const target = location.state?.from;
  const from = target ? `${target.pathname}${target.search || ""}` : "/profile";

  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(form.username.trim(), form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.status === 401 ? "Wrong username or password." : err);
    } finally {
      setSubmitting(false);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  return (
    <div className="auth-page card">
      <h1>Log in</h1>
      {location.state?.from && <p className="muted">Please log in to open that page.</p>}
      <ErrorMessage error={error} />
      <form onSubmit={handleSubmit} className="form">
        <label>
          Username
          <input value={form.username} onChange={set("username")} autoComplete="username" required />
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={set("password")} autoComplete="current-password" required />
        </label>
        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? "Logging in..." : "Log in"}
        </button>
      </form>
      <p className="muted">
        No account? <Link to="/register">Sign up</Link>
      </p>
    </div>
  );
}
