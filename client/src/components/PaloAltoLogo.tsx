interface PaloAltoLogoProps {
  className?: string;
}

export function PaloAltoLogo({ className = "h-6 w-6" }: PaloAltoLogoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M50 5 L85 27.5 L85 72.5 L50 95 L15 72.5 L15 27.5 Z" />
      <path
        d="M50 25 L65 35 L65 65 L50 75 L35 65 L35 35 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
    </svg>
  );
}
