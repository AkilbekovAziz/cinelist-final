import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="card narrow center">
      <h1>404</h1>
      <p className="muted">This page does not exist.</p>
      <Link to="/" className="btn">Back to movies</Link>
    </div>
  );
}
