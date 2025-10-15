interface ConfigurationIconProps {
  className?: string;
}

export function ConfigurationIcon({ className }: ConfigurationIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Inverted Pentagon (pointing down) */}
      <path d="M12 4 L4 9 L7 19 L17 19 L20 9 Z" />
      
      {/* Wrench on the right side */}
      <path d="M18 10 L19 9 M19 9 L20 8 M19 9 L21 11" strokeWidth="1.8" />
      <circle cx="20.5" cy="7.5" r="1.2" strokeWidth="1.8" />
    </svg>
  );
}
