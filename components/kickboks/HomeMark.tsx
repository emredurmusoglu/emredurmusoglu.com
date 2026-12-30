/** Evde yapılan antrenmanın işareti: küçük, dolu bir ev */
export function HomeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="currentColor" aria-hidden="true">
      <path d="M6 .8 11.4 5.6 10.6 6.5 10 6v4.6a.6.6 0 0 1-.6.6H7.3V8H4.7v3.2H2.6a.6.6 0 0 1-.6-.6V6l-.6.5-.8-.9z" />
    </svg>
  );
}
