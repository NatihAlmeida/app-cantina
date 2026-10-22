export default function RequiredLabel({ children, className = '' }) {
  return (
    <span className={className}>
      {children} <span className="text-red-500" aria-hidden="true">*</span>
      <span className="sr-only"> (obrigatório)</span>
    </span>
  );
}
