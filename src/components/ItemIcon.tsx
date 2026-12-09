import React from 'react';

interface ItemIconProps {
  id: string;
  size?: number;
  className?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ id, size = 24, className = '' }) => {
  const stroke = '#181e19';

  switch (id) {
    case 'madera':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="4" y="6" width="16" height="12" rx="3" fill="#a9713f" stroke={stroke} strokeWidth="1.8" />
          <ellipse cx="7" cy="12" rx="2.5" ry="5" fill="#d4a06a" stroke={stroke} strokeWidth="1.4" />
          <line x1="11" y1="9" x2="17" y2="9" stroke="#754922" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="12" y1="14" x2="18" y2="14" stroke="#754922" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'piedra':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M5 17L4 11L9 6L17 7L20 13L16 18H5Z" fill="#8b939c" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 6L15 8L12 12L6 11Z" fill="#b4bcc4" />
        </svg>
      );
    case 'fibra':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M7 19C7 12 10 8 15 5" stroke="#c9d26a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M11 19C12 13 15 10 19 8" stroke="#a8b84c" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M6 15C9 14 14 14 17 15" stroke="#6f7a32" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'mineral':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M5 17L6 9L12 5L19 9L18 17L12 19L5 17Z" fill="#6b7a8a" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="8" y="9" width="4" height="3.5" rx="0.8" fill="#d9a157" />
          <rect x="13" y="12" width="3.5" height="3" rx="0.8" fill="#f0c47a" />
        </svg>
      );
    case 'lingote':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M4 16L7 8H17L20 16H4Z" fill="#e0a94a" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M7 8H17L15.5 11.5H8.5L7 8Z" fill="#fae09b" />
        </svg>
      );
    case 'cristal':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <polygon points="12,3 17,9 15,20 9,20 7,9" fill="#8fe3e8" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="12,3 14.5,9 12,18 9.5,9" fill="#d2fafc" />
        </svg>
      );
    case 'hongo':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="9.5" y="12" width="5" height="7" rx="1.5" fill="#eadfcd" stroke={stroke} strokeWidth="1.6" />
          <path d="M4 13C4 7.5 8 5 12 5C16 5 20 7.5 20 13H4Z" fill="#c9556a" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="9.5" cy="9" r="1.4" fill="#fff3e2" />
          <circle cx="14.5" cy="10" r="1.2" fill="#fff3e2" />
        </svg>
      );
    case 'nucleo':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" fill="#c95a8a" stroke={stroke} strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3.6" fill="#ffd2e4" />
        </svg>
      );
    case 'petalos':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="12" cy="8" r="3.5" fill="#f2a7c3" stroke={stroke} strokeWidth="1.3" />
          <circle cx="8.5" cy="13.5" r="3.5" fill="#f7bdd4" stroke={stroke} strokeWidth="1.3" />
          <circle cx="15.5" cy="13.5" r="3.5" fill="#f2a7c3" stroke={stroke} strokeWidth="1.3" />
          <circle cx="12" cy="12" r="2" fill="#fae291" />
        </svg>
      );
    case 'hacha_piedra':
    case 'hacha_lingote': {
      const head = id === 'hacha_lingote' ? '#e8b34c' : '#b8bcc4';
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M6 19L16 9" stroke="#7a512a" strokeWidth="3" strokeLinecap="round" />
          <path d="M11 6L18 5L19 12L13 13L11 6Z" fill={head} stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
    }
    case 'pico_piedra':
    case 'pico_lingote': {
      const head = id === 'pico_lingote' ? '#e8b34c' : '#b8bcc4';
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M6 19L15 10" stroke="#7a512a" strokeWidth="3" strokeLinecap="round" />
          <path d="M7 6C11 5 16 7 19 12L16 14C14 10.5 11 9 8 9.5L7 6Z" fill={head} stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    }
    case 'espada_piedra':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M18 5L10 13L11 14L19 6L18 5Z" fill="#d0dae2" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M8 11L13 16" stroke="#8b6236" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M6 18L10 14" stroke="#5d3f22" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'pala_piedra':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M7 18L14 11" stroke="#7a512a" strokeWidth="3" strokeLinecap="round" />
          <path d="M13 7L19 5L17 11L13 11V7Z" fill="#b8bcc4" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'antorcha':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="10.5" y="10" width="3" height="10" rx="1" fill="#7a512a" stroke={stroke} strokeWidth="1.4" />
          <path d="M12 3C14.5 6 15.5 8 14 10.5C12.8 11.5 11.2 11.5 10 10.5C8.5 8 9.5 6 12 3Z" fill="#f5b84b" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'linterna':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="7" y="7" width="10" height="12" rx="2" fill="#8fe3e8" stroke={stroke} strokeWidth="1.8" />
          <path d="M9 7V5.5C9 4.5 15 4.5 15 5.5V7" stroke="#d4aa5a" strokeWidth="1.8" fill="none" />
          <circle cx="12" cy="13" r="2.8" fill="#ffffff" />
        </svg>
      );
    case 'taladro':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="5" y="5" width="14" height="3" fill="#8a633d" stroke={stroke} strokeWidth="1.4" />
          <rect x="6" y="8" width="2.5" height="11" fill="#734f2d" />
          <rect x="15.5" y="8" width="2.5" height="11" fill="#734f2d" />
          <polygon points="9.5,8 14.5,8 12,19" fill="#c4cdd6" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
    case 'horno':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="14" y="4" width="3.5" height="6" fill="#63696e" stroke={stroke} strokeWidth="1.3" />
          <path d="M5 19V12C5 8 8 6 12 6C16 6 19 8 19 12V19H5Z" fill="#7b8187" stroke={stroke} strokeWidth="1.7" />
          <rect x="9" y="13" width="6" height="6" rx="1" fill="#ff9436" />
          <rect x="10.5" y="15" width="3" height="4" fill="#ffe178" />
        </svg>
      );
    case 'cofre':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <rect x="4" y="7" width="16" height="12" rx="2" fill="#9c6b36" stroke={stroke} strokeWidth="1.8" />
          <line x1="4" y1="12" x2="20" y2="12" stroke={stroke} strokeWidth="1.6" />
          <rect x="10.2" y="10.2" width="3.6" height="4.2" rx="0.8" fill="#f0c55b" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'backpack':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <path d="M8 7V5.5C8 4.4 9.5 3.5 12 3.5C14.5 3.5 16 4.4 16 5.5V7" stroke="#c8a26a" strokeWidth="2" fill="none" />
          <rect x="5" y="7" width="14" height="13" rx="3" fill="#9b6a3b" stroke={stroke} strokeWidth="1.8" />
          <path d="M5 11H19" stroke="#5d3c1e" strokeWidth="1.6" />
          <rect x="10.2" y="10" width="3.6" height="3.6" rx="0.8" fill="#f0c55b" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'duck':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="11" cy="14" r="6" fill="#f2c94c" stroke={stroke} strokeWidth="1.6" />
          <circle cx="11" cy="8.5" r="4.5" fill="#f8da6b" stroke={stroke} strokeWidth="1.6" />
          <ellipse cx="16.5" cy="9.5" rx="3" ry="1.8" fill="#e87928" stroke={stroke} strokeWidth="1.3" />
          <circle cx="12.5" cy="7.8" r="1.1" fill={stroke} />
        </svg>
      );
    case 'michi':
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <polygon points="6,10 7.5,4.5 10.5,8" fill="#d9852f" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="18,10 16.5,4.5 13.5,8" fill="#d9852f" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="12" cy="13" r="6.5" fill="#f2ab4e" stroke={stroke} strokeWidth="1.6" />
          <circle cx="9.6" cy="12.5" r="1.1" fill={stroke} />
          <circle cx="14.4" cy="12.5" r="1.1" fill={stroke} />
          <polygon points="11.2,14.5 12.8,14.5 12,15.6" fill="#e67d82" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="7" fill="#c7b998" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
  }
};
