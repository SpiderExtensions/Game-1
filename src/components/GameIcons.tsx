import React from 'react';

interface IconProps {
  className?: string;
}

export const DewIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.5C12 2.5 5.5 10.2 5.5 14.8C5.5 18.6 8.4 21.5 12 21.5C15.6 21.5 18.5 18.6 18.5 14.8C18.5 10.2 12 2.5 12 2.5Z"
      fill="#66d4f4"
      stroke="#182622"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M9.2 14.5C9.2 16.3 10.3 17.7 11.7 18.1" stroke="#e4fbff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>
);

export const ShardIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="12,2 18.5,11 12,22 5.5,11"
      fill="#ffd966"
      stroke="#1d241b"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <polygon points="12,4.5 15.5,11 12,18.5" fill="#fff3b8" opacity="0.65" />
  </svg>
);

export const SeedIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 20C16.5 20 19 16 19 11.5C19 7 15 4 12 3.5C9 4 5 7 5 11.5C5 16 7.5 20 12 20Z"
      fill="#8fe079"
      stroke="#1a261d"
      strokeWidth="1.8"
    />
    <path d="M12 6.5V17.5M12 12L15 9.5" stroke="#2c5933" strokeWidth="1.5" strokeLinecap="round" fill="none" />
  </svg>
);

export const CanIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="6" y="9" width="9" height="10" rx="2" fill="#9bc7d4" stroke="#182422" strokeWidth="1.8" />
    <path d="M15 12L20 7.5L21.5 9L15 15.5" fill="#9bc7d4" stroke="#182422" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M7.5 9C7.5 6 12.5 6 12.5 9" stroke="#182422" strokeWidth="1.8" fill="none" />
  </svg>
);

export const ShearsIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M6 18L16.5 5.5M18 18L7.5 5.5" stroke="#e4dfd0" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="7" cy="18.5" r="2.5" fill="#d9a45b" stroke="#1c241d" strokeWidth="1.5" />
    <circle cx="17" cy="18.5" r="2.5" fill="#d9a45b" stroke="#1c241d" strokeWidth="1.5" />
  </svg>
);

export const SprinklerIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 10V20M7 10H17M9 6.5L12 4L15 6.5" stroke="#e8c36b" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle cx="12" cy="10" r="2.2" fill="#7be3f5" stroke="#182422" strokeWidth="1.5" />
  </svg>
);

export const SunWeatherIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="5" fill="#ffd966" stroke="#242218" strokeWidth="1.6" />
    <path d="M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7.1 7.1M16.9 16.9L18.4 18.4M18.4 5.6L16.9 7.1M7.1 16.9L5.6 18.4" stroke="#ffd966" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const RainWeatherIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M7 15H17.5C19.4 15 21 13.4 21 11.5C21 9.7 19.6 8.2 17.8 8C17 5.6 14.8 4 12.2 4C9.2 4 6.7 6.3 6.5 9.3C4.8 9.7 3.5 11.2 3.5 13C3.5 14.1 4.4 15 5.5 15H7Z"
      fill="#b4d4e6"
      stroke="#1c272b"
      strokeWidth="1.6"
    />
    <path d="M8.5 17.5L7.5 20.5M12.5 17.5L11.5 20.5M16.5 17.5L15.5 20.5" stroke="#66d4f4" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const MoonWeatherIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M15.5 17.5C11.4 17.5 8 14.1 8 10C8 7.5 9.2 5.3 11 4C7 4.5 4 7.9 4 12C4 16.4 7.6 20 12 20C15.5 20 18.4 17.8 19.5 14.7C18.3 16.4 17 17.5 15.5 17.5Z"
      fill="#c3daff"
      stroke="#1a2234"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);
