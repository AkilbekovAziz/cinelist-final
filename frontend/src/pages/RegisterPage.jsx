import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ErrorMessage, { FieldError } from "../components/ErrorMessage";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", password2: "" });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (form.password !== form.password2) {
      setError({ message: "Passwords do not match.", fieldErrors: { password2: "Passwords do not match." } });
      return;
    }
    setSubmitting(true);
    try {
      await register(form); // backend returns tokens, so we are logged in right away
      navigate("/profile", { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const fe = error?.fieldErrors;

  return (
    <div className="auth-page card">
      <h1>Create account</h1>
      <ErrorMessage error={error} />
      <form onSubmit={handleSubmit} className="form">
        <label>
          Username
          <input value={form.username} onChange={set("username")} autoComplete="username" required />
          <FieldError errors={fe} name="username" />
        </label>
        <label>
          Email <span className="muted">(optional)</span>
          <input type="email" value={form.email} onChange={set("email")} autoComplete="email" />
          <FieldError errors={fe} name="email" />
        </label>
        <label>
          Password
          <input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" minLength={8} required />
          <small className="muted">At least 8 characters, not too common, not only digits.</small>
          <FieldError errors={fe} name="password" />
        </label>
        <label>
          Confirm password
          <input type="password" value={form.password2} onChange={set("password2")} autoComplete="new-password" required />
          <FieldError errors={fe} name="password2" />
        </label>
        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? "Creating..." : "Sign up"}
        </button>
      </form>
      <p className="muted">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </div>
  );
}
