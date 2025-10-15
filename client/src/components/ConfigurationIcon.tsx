interface ConfigurationIconProps {
  className?: string;
}

export function ConfigurationIcon({ className }: ConfigurationIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {/* Inverted Pentagon (pointing down) */}
      <path d="M12 3 L21 10 L17.5 20 L6.5 20 L3 10 Z" />
      
      {/* Wrench icon inside */}
      <path d="M9 11 L10 12 M10 12 L11 13 M10 12 L14 16 M14.5 16.5 C15.3 17.3 15.3 17.3 14.5 16.5" strokeWidth="1.2" />
      <circle cx="9.5" cy="11.5" r="1.5" strokeWidth="1.2" />
    </svg>
  );
}
