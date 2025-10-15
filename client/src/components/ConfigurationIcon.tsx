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
      {/* Hand/Cursor pointer */}
      <path d="M13 7 L13 4 C13 3.4 13.4 3 14 3 C14.6 3 15 3.4 15 4 L15 7" />
      <path d="M15 7 L15 3.5 C15 2.9 15.4 2.5 16 2.5 C16.6 2.5 17 2.9 17 3.5 L17 7" />
      <path d="M17 7 L17 4 C17 3.4 17.4 3 18 3 C18.6 3 19 3.4 19 4 L19 9" />
      <path d="M11 9 L11 12 C11 12 11 16 14 18 C17 20 20 19 20 15 L20 9" />
      <path d="M11 9 L11 6 C11 5.4 11.4 5 12 5 C12.6 5 13 5.4 13 6 L13 9" />
      
      {/* Wrench */}
      <path d="M6 11 L7.5 9.5 M7.5 9.5 L9 8 M7.5 9.5 C8.3 10.3 8.3 10.3 7.5 9.5" strokeWidth="1.5" />
      <circle cx="9" cy="8" r="1.2" strokeWidth="1.5" />
    </svg>
  );
}
