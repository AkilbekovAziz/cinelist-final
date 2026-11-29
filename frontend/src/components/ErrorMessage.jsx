export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  const text = typeof error === "string" ? error : error.message;
  return (
    <div className="alert alert-error" role="alert">
      <span>{text}</span>
      {onRetry && (
        <button className="btn btn-small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

// Shows the error for one form field, e.g. <FieldError errors={err.fieldErrors} name="username" />
export function FieldError({ errors, name }) {
  const msg = errors?.[name];
  if (!msg) return null;
  return <small className="field-error">{Array.isArray(msg) ? msg.join(" ") : String(msg)}</small>;
}
