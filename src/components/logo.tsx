type LogoProps = {
  className?: string;
};

// A tangled thread that unravels into steps. The same shape is used in app/icon.svg.
export function Logo({ className }: LogoProps) {
  return (
    <svg
      className={className}
      viewBox="3 3 26 26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path pathLength="1" d="M10 12a2 2 0 0 1 4 0a4 4 0 0 1-8 0a6 6 0 0 1 12 0v5h4v5h4v4" />
    </svg>
  );
}
