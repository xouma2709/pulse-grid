'use client';

interface IconProps {
  name: string;
  className?: string;
  size?: number;
  filled?: boolean;
}

export function Icon({ name, className = '', size = 20, filled = false }: IconProps) {
  return (
    <span
      className={`material-symbols-outlined select-none leading-none inline-flex items-center justify-center ${className}`}
      style={{
        fontSize: `${size}px`,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 500, 'GRAD' 0, 'opsz' 24`,
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
