export function VenuviaLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#115E46" />
      <circle cx="6" cy="20" r="2.5" fill="#FBF9F5" />
      <circle cx="34" cy="20" r="2.5" fill="#FBF9F5" />
      <path
        d="M12 12L20 29L28 12"
        stroke="#FBF9F5"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="11" r="2.2" fill="#D97706" />
    </svg>
  );
}
