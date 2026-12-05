export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`sw-brand-mark ${className}`}>
      <i />
      <i />
      <i />
    </span>
  );
}
