export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="spinner-wrapper" role="status" aria-live="polite">
      <div className="spinner" />
      <p className="spinner-label">{label}</p>
    </div>
  );
}
