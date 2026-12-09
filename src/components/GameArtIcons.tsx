import React from 'react';
import { getItemDef } from '../game/gameData';
import { StructureKind } from '../game/michiData';

interface ItemIconProps {
  itemId: string;
  size?: number;
  className?: string;
}

interface StructureIconProps {
  kind: StructureKind;
  size?: number;
  className?: string;
}

export interface ItemTierStyle {
  border: string;
  bg: string;
  corner: string;
  label: string;
}

export function getItemTierStyle(itemId: string): ItemTierStyle {
  if (!itemId) {
    return { border: '#4a3a27', bg: '#221a13', corner: '#8a7457', label: 'Mano' };
  }
  if (itemId.includes('obsidiana')) {
    return { border: '#8e5ad6', bg: '#22172e', corner: '#cfa8ff', label: 'Obsidiana' };
  }
  if (
    itemId.includes('cristal') ||
    itemId === 'nucleo' ||
    itemId === 'linterna' ||
    itemId === 'vidrio'
  ) {
    return { border: '#4da8c4', bg: '#16252c', corner: '#7ce8ff', label: 'Cristal' };
  }
  if (itemId.includes('oro') || itemId === 'armadura_blindada' || itemId === 'casco_banana') {
    return { border: '#d9aa38', bg: '#2a2112', corner: '#ffe066', label: 'Real' };
  }
  if (
    itemId === 'engranaje' ||
    itemId === 'placa_acero' ||
    itemId === 'mosquete_chispa' ||
    itemId === 'canon_mano' ||
    itemId === 'llave_inglesa' ||
    itemId === 'polvora' ||
    itemId === 'municion_tanque' ||
    itemId === 'orugas' ||
    itemId === 'chasis_tanque' ||
    itemId === 'motor_vapor' ||
    itemId === 'torreta_canon'
  ) {
    return { border: '#c48341', bg: '#261d17', corner: '#ffae52', label: 'Ingeniería' };
  }
  if (
    itemId === 'pocion_vida' ||
    itemId === 'elixir_velocidad' ||
    itemId === 'tonico_fuerza' ||
    itemId === 'esencia_floral'
  ) {
    return { border: '#a35ec9', bg: '#24172b', corner: '#e3a8ff', label: 'Alquimia' };
  }
  if (itemId.includes('bronce') || itemId.includes('cobre') || itemId === 'ballesta') {
    return { border: '#b87a3b', bg: '#291e14', corner: '#f2b866', label: 'Bronce' };
  }
  if (itemId.includes('lingote') || itemId.includes('hierro') || itemId === 'mineral') {
    return { border: '#879cb0', bg: '#1d232a', corner: '#d4e2ee', label: 'Hierro' };
  }
  if (
    itemId === 'pan' ||
    itemId === 'pastel_miel' ||
    itemId === 'sopa_hongos' ||
    itemId === 'queso' ||
    itemId === 'jugo_bayas' ||
    itemId === 'miel' ||
    itemId === 'pescado' ||
    itemId === 'bayas' ||
    itemId === 'leche' ||
    itemId === 'trigo' ||
    itemId === 'harina'
  ) {
    return { border: '#9c6e3b', bg: '#261d14', corner: '#f0c46c', label: 'Cocina' };
  }
  if (
    itemId.includes('piedra') ||
    itemId === 'ladrillo' ||
    itemId === 'arcilla' ||
    itemId === 'martillo_constructor'
  ) {
    return { border: '#757d87', bg: '#20201f', corner: '#b8c0c8', label: 'Piedra' };
  }
  return { border: '#664a2f', bg: '#231b14', corner: '#cfa065', label: 'Básico' };
}

function getTierPalette(itemId: string): { main: string; light: string; dark: string; glow?: string } {
  if (itemId.includes('obsidiana')) {
    return { main: '#8e5ad6', light: '#d6b3ff', dark: '#3e1e6b', glow: '#b482ff' };
  }
  if (itemId.includes('cristal')) {
    return { main: '#6ce4ff', light: '#d6fbff', dark: '#2788a8', glow: '#8cf0ff' };
  }
  if (itemId.includes('oro')) {
    return { main: '#ffd647', light: '#fff6b0', dark: '#ad7a12' };
  }
  if (itemId.includes('bronce')) {
    return { main: '#d49246', light: '#f8ce8a', dark: '#7c4c17' };
  }
  if (itemId.includes('lingote') || itemId.includes('hierro')) {
    return { main: '#e2ae52', light: '#ffe49e', dark: '#8d5d1d' };
  }
  if (itemId.includes('piedra')) {
    return { main: '#aeb5be', light: '#dfe5ec', dark: '#5e656f' };
  }
  return { main: '#c98e4b', light: '#ebb97a', dark: '#75491c' };
}

export const ItemIcon: React.FC<ItemIconProps> = ({ itemId, size = 32, className = '' }) => {
  const def = getItemDef(itemId);
  const stroke = '#21170e';

  // Empty hand -> cute Michi paw!
  if (!itemId) {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <circle cx="16" cy="19.5" r="6.5" fill="#f3dfc1" stroke={stroke} strokeWidth="1.8" />
        <ellipse cx="16" cy="20.2" rx="3.4" ry="2.6" fill="#e8949e" />
        <circle cx="9.2" cy="12.6" r="2.7" fill="#f3dfc1" stroke={stroke} strokeWidth="1.6" />
        <circle cx="13.8" cy="9.4" r="2.7" fill="#f3dfc1" stroke={stroke} strokeWidth="1.6" />
        <circle cx="18.6" cy="9.4" r="2.7" fill="#f3dfc1" stroke={stroke} strokeWidth="1.6" />
        <circle cx="22.8" cy="12.6" r="2.7" fill="#f3dfc1" stroke={stroke} strokeWidth="1.6" />
        <circle cx="9.2" cy="12.6" r="1.1" fill="#e8949e" />
        <circle cx="13.8" cy="9.4" r="1.1" fill="#e8949e" />
        <circle cx="18.6" cy="9.4" r="1.1" fill="#e8949e" />
        <circle cx="22.8" cy="12.6" r="1.1" fill="#e8949e" />
      </svg>
    );
  }

  // Axes
  if (itemId.startsWith('hacha_')) {
    const p = getTierPalette(itemId);
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M7 25 L22 10" stroke="#784b24" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M7 25 L22 10" stroke="#b57a43" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M7 25 L22 10" stroke={stroke} strokeWidth="5.6" strokeLinecap="round" opacity="0.25" />
        <path
          d="M15 8 C19 5, 25 6, 27 11 C25 14, 21 17, 17 16 L14 12 Z"
          fill={p.main}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M21 8 C23.5 8.5, 25 10, 25.5 11.5 C23.5 13.5, 21 14.5, 19 14.5" stroke={p.light} strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <rect x="13.5" y="13.5" width="4.5" height="3" rx="1" transform="rotate(-45 15.7 15)" fill="#593518" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  // Pickaxes
  if (itemId.startsWith('pico_')) {
    const p = getTierPalette(itemId);
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M7 25 L22 10" stroke={stroke} strokeWidth="5.4" strokeLinecap="round" />
        <path d="M7 25 L22 10" stroke="#a66c36" strokeWidth="3.2" strokeLinecap="round" />
        <path
          d="M10 6 C17 5, 24 9, 26 22 C23 16, 20 13, 18 11 C15 10, 12 9, 10 6 Z"
          fill={p.main}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M13 7.4 C18 7.5, 22.5 10.5, 24.5 17" stroke={p.light} strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <circle cx="20.5" cy="11.5" r="2.2" fill={p.dark} stroke={stroke} strokeWidth="1.2" />
      </svg>
    );
  }

  // Hoes
  if (itemId.startsWith('azada_')) {
    const p = getTierPalette(itemId);
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M7 25 L22 10" stroke={stroke} strokeWidth="5.2" strokeLinecap="round" />
        <path d="M7 25 L22 10" stroke="#a66c36" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M18 7 L26 11 L24 17 L19 13 Z"
          fill={p.main}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M24 12 L23 15.5" stroke={p.light} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  // Shovels
  if (itemId.startsWith('pala_')) {
    const p = getTierPalette(itemId);
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M7 25 L19 13" stroke={stroke} strokeWidth="5.2" strokeLinecap="round" />
        <path d="M7 25 L19 13" stroke="#a66c36" strokeWidth="3" strokeLinecap="round" />
        <path
          d="M17 11 L23 5 C26 6, 27 9, 25 12 L21 15 Z"
          fill={p.main}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M21 8.5 L24 7.5" stroke={p.light} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }

  // Swords
  if (itemId.startsWith('espada_')) {
    const p = getTierPalette(itemId);
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M12 18 L24 6 L27 5 L26 8 L14 20 Z"
          fill={p.main}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M14.5 17.5 L24.5 7.5" stroke={p.light} strokeWidth="1.4" strokeLinecap="round" />
        <path d="M9 15 L17 23" stroke="#e0b052" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M9 15 L17 23" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
        <path d="M7 25 L12.5 19.5" stroke="#6c4220" strokeWidth="3.8" strokeLinecap="round" />
        <circle cx="6.5" cy="25.5" r="2.2" fill="#ffd166" stroke={stroke} strokeWidth="1.4" />
      </svg>
    );
  }

  // Hand Cannon
  if (itemId === 'canon_mano') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M6 21 L12 16 L15 20 L10 25 Z" fill="#8b5528" stroke={stroke} strokeWidth="1.6" />
        <path d="M10 15 L24 9 L27 15 L13 21 Z" fill="#4f5a67" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M22 9 L25 8 L28 14 L25 15 Z" fill="#d9a14a" stroke={stroke} strokeWidth="1.4" />
        <path d="M14 14 L18 12.2" stroke="#98a7b8" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="27.5" cy="9.5" r="2.6" fill="#ff9f43" />
        <circle cx="27.5" cy="9.5" r="1.2" fill="#fff3b0" />
      </svg>
    );
  }

  // Martillo Constructor
  if (itemId === 'martillo_constructor') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M7 25 L20 12" stroke={stroke} strokeWidth="5.4" strokeLinecap="round" />
        <path d="M7 25 L20 12" stroke="#b3773c" strokeWidth="3.1" strokeLinecap="round" />
        <path
          d="M13 8 L20 4 L27 11 L23 16 L18 11 L15 13 Z"
          fill="#aeb6c0"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M19 6.5 L24.5 11.5" stroke="#e8eff5" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="13.5" y="13" width="4.5" height="3.2" rx="1" transform="rotate(-45 15.7 14.6)" fill="#d6a45c" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  // Llave Inglesa
  if (itemId === 'llave_inglesa') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M8 24 L21 11" stroke={stroke} strokeWidth="6.2" strokeLinecap="round" />
        <path d="M8 24 L21 11" stroke="#9db4c8" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M9 23 L19 13" stroke="#dceaf5" strokeWidth="1.1" strokeLinecap="round" />
        <path
          d="M17 7 C20 4.5, 25 5, 26.5 8 L23 11.5 L20.5 9 L24 5.5 C21 4.5, 18.5 6, 17 7 Z"
          fill="#c4d6e6"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M18 14 C21.5 16.5, 26 14.5, 27 10.5 L23 11.5 L20.5 9 L21.5 5.5 C17.5 6.5, 15.5 10.5, 18 14 Z"
          fill="#9db4c8"
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="24" r="3.4" fill="#9db4c8" stroke={stroke} strokeWidth="1.5" />
        <circle cx="8" cy="24" r="1.3" fill="#2a221c" />
      </svg>
    );
  }

  // Ballesta Michi
  if (itemId === 'ballesta') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M8 24 L23 9" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
        <path d="M8 24 L23 9" stroke="#a86d38" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M9 9 C14 7, 23 16, 23 23" fill="none" stroke={stroke} strokeWidth="4.4" strokeLinecap="round" />
        <path d="M9 9 C14 7, 23 16, 23 23" fill="none" stroke="#d49246" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M9.5 9.5 L14 18 L22.5 22.5" fill="none" stroke="#f0e4c8" strokeWidth="1.3" />
        <path d="M14 18 L26 6" stroke="#f5d27a" strokeWidth="2" strokeLinecap="round" />
        <polygon points="27,5 22.5,6.2 25.8,9.5" fill="#d4e2ee" stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  // Mosquete de Chispa
  if (itemId === 'mosquete_chispa') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M5 24 L12 18 L15 21 L9 27 Z" fill="#8f5729" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M11 18 L26 6 L28 9 L14 21 Z" fill="#5e6a78" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M13 17 L24 8" stroke="#b8c9d9" strokeWidth="1.3" strokeLinecap="round" />
        <rect x="13.5" y="14.5" width="4.5" height="3" rx="0.8" transform="rotate(-38 15.7 16)" fill="#e2ae52" stroke={stroke} strokeWidth="1" />
        <circle cx="27.5" cy="6.5" r="2.4" fill="#ffae42" />
        <circle cx="27.5" cy="6.5" r="1.1" fill="#fff5b8" />
      </svg>
    );
  }

  // Pólvora
  if (itemId === 'polvora') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path d="M8 25 C8 16, 11 11, 16 11 C21 11, 24 16, 24 25 Z" fill="#464d56" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
        <rect x="13" y="8" width="6" height="4" rx="1" fill="#b8763a" stroke={stroke} strokeWidth="1.4" />
        <path d="M16 8 C17 5, 20 5, 22 6" stroke="#f0d9a7" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <circle cx="23.5" cy="6.2" r="2.6" fill="#ff8533" />
        <circle cx="23.5" cy="6.2" r="1.2" fill="#fff3a8" />
        <circle cx="13.5" cy="19" r="1.4" fill="#8b96a3" />
        <circle cx="18" cy="17.5" r="1.2" fill="#8b96a3" />
        <circle cx="16.5" cy="21.5" r="1.5" fill="#2d333a" />
      </svg>
    );
  }

  // Proyectil de Tanque
  if (itemId === 'municion_tanque') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="10.5" y="16" width="11" height="11" rx="1.2" fill="#d9a53b" stroke={stroke} strokeWidth="1.6" />
        <path d="M11 16 L11 11 C11 7, 13.5 4.5, 16 4.5 C18.5 4.5, 21 7, 21 11 L21 16 Z" fill="#5e6b78" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="11" y="13.5" width="10" height="2.4" fill="#e85842" />
        <line x1="14" y1="7.5" x2="14" y2="24" stroke="#fff3c4" strokeWidth="1.2" opacity="0.65" />
      </svg>
    );
  }

  // Orugas de Acero
  if (itemId === 'orugas') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="4" y="10" width="24" height="12" rx="6" fill="#3a414a" stroke={stroke} strokeWidth="1.8" />
        <rect x="7" y="12.5" width="18" height="7" rx="3.5" fill="#1e2228" />
        <circle cx="10" cy="16" r="2.7" fill="#90a0b0" stroke={stroke} strokeWidth="1.2" />
        <circle cx="16" cy="16" r="2.7" fill="#90a0b0" stroke={stroke} strokeWidth="1.2" />
        <circle cx="22" cy="16" r="2.7" fill="#90a0b0" stroke={stroke} strokeWidth="1.2" />
        <path d="M8 9.5 H10 M13 9.5 H15 M18 9.5 H20 M23 9.5 H24 M8 22.5 H10 M13 22.5 H15 M18 22.5 H20 M23 22.5 H24" stroke="#cfd8e3" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Chasis Blindado
  if (itemId === 'chasis_tanque') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <polygon points="5,21 9,11 23,11 27,21 24,25 8,25" fill="#68788a" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
        <polygon points="9,12.5 23,12.5 25,18.5 7,18.5" fill="#91a4b8" />
        <rect x="11" y="19.5" width="10" height="3.2" rx="1" fill="#e5bc5b" stroke={stroke} strokeWidth="1" />
        <circle cx="10" cy="15.5" r="1.1" fill="#273038" />
        <circle cx="22" cy="15.5" r="1.1" fill="#273038" />
      </svg>
    );
  }

  // Motor de Vapor
  if (itemId === 'motor_vapor') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="6" y="12" width="18" height="13" rx="3" fill="#c9793a" stroke={stroke} strokeWidth="1.7" />
        <rect x="10" y="7" width="4" height="6" fill="#4f5a66" stroke={stroke} strokeWidth="1.3" />
        <rect x="16" y="8" width="4" height="5" fill="#4f5a66" stroke={stroke} strokeWidth="1.3" />
        <circle cx="13" cy="18.5" r="4" fill="#f5ecd6" stroke={stroke} strokeWidth="1.4" />
        <line x1="13" y1="18.5" x2="15.2" y2="16.4" stroke="#d94238" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="24" cy="18.5" r="3.6" fill="#e6b952" stroke={stroke} strokeWidth="1.4" />
        <circle cx="24" cy="18.5" r="1.2" fill="#3a2f1d" />
      </svg>
    );
  }

  // Torreta de Cañón
  if (itemId === 'torreta_canon') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <rect x="15" y="11" width="13" height="5" rx="1.4" fill="#4c5866" stroke={stroke} strokeWidth="1.5" />
        <rect x="25.5" y="10" width="3.5" height="7" rx="1" fill="#e5bc5b" stroke={stroke} strokeWidth="1.3" />
        <path d="M5 23 L7 12 C8 9.5, 16 9.5, 18 12 L20 23 Z" fill="#6f8094" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
        <rect x="8" y="8" width="7" height="3" rx="1.2" fill="#394450" stroke={stroke} strokeWidth="1.2" />
        <line x1="8.5" y1="14.5" x2="16.5" y2="14.5" stroke="#c7d6e6" strokeWidth="1.3" />
      </svg>
    );
  }

  // Banana Helmet / Armor
  if (itemId === 'casco_banana') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M7 21 C7 11, 11 7, 16 7 C21 7, 25 11, 25 21 L22 25 L10 25 Z"
          fill="#f6d54a"
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M8 12 L6 5 L12 9 Z" fill="#f6d54a" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M24 12 L26 5 L20 9 Z" fill="#f6d54a" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="10.5" y="15" width="11" height="5" rx="2" fill="#3b2c1a" stroke={stroke} strokeWidth="1.2" />
        <path d="M12 10.5 C15 9.5, 18 9.5, 20 10.5" stroke="#fff7bf" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    );
  }

  // Chestplate Armors
  if (itemId.startsWith('armadura_')) {
    const isBlind = itemId === 'armadura_blindada';
    const isCristal = itemId === 'armadura_cristal';
    const isOro = itemId === 'armadura_oro';
    const isHierro = itemId === 'armadura_hierro';
    const isBronce = itemId === 'armadura_bronce';
    const fill = isBlind
      ? '#f2c14e'
      : isCristal
        ? '#6ee3ff'
        : isOro
          ? '#ffd647'
          : isHierro
            ? '#b8c4cf'
            : isBronce
              ? '#d49246'
              : '#a86a42';
    const trim = isBlind
      ? '#4b5563'
      : isCristal
        ? '#e0fbff'
        : isOro
          ? '#fff6b0'
          : isHierro
            ? '#e8eff5'
            : isBronce
              ? '#fad28e'
              : '#6c4123';
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M7 10 L11 7 L14 9 L18 9 L21 7 L25 10 L27 16 L23 17 L22 26 L10 26 L9 17 L5 16 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M10 19 L22 19" stroke={trim} strokeWidth="2.4" />
        <rect x="14.2" y="17.3" width="3.6" height="3.4" rx="0.6" fill="#ffd166" stroke={stroke} strokeWidth="1" />
        <path d="M12 12 L16 14 L20 12" stroke={trim} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }

  // Specific materials & foods
  switch (itemId) {
    case 'madera':
    case 'madera_sakura':
    case 'madera_ebano': {
      const bark = itemId === 'madera_sakura' ? '#b86c8a' : itemId === 'madera_ebano' ? '#433342' : '#8f592c';
      const ring = itemId === 'madera_sakura' ? '#f5c6d8' : itemId === 'madera_ebano' ? '#7a6378' : '#e6be8a';
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M5 18 L18 8 C21 7, 26 10, 26 14 L13 24 C10 25, 5 22, 5 18 Z"
            fill={bark}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <ellipse cx="9.2" cy="20.6" rx="4.2" ry="3.3" transform="rotate(-24 9.2 20.6)" fill={ring} stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="9.2" cy="20.6" rx="1.8" ry="1.3" transform="rotate(-24 9.2 20.6)" fill="none" stroke={bark} strokeWidth="1" />
          <path d="M14 13 L21 9.5 M16 17 L23 13" stroke={stroke} strokeWidth="1.1" opacity="0.45" strokeLinecap="round" />
        </svg>
      );
    }

    case 'tablones':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="4" y="7" width="24" height="6.2" rx="1.5" fill="#d99e57" stroke={stroke} strokeWidth="1.6" />
          <rect x="4" y="13.2" width="24" height="6.2" rx="1.5" fill="#c78842" stroke={stroke} strokeWidth="1.6" />
          <rect x="4" y="19.4" width="24" height="6.2" rx="1.5" fill="#d99e57" stroke={stroke} strokeWidth="1.6" />
          <circle cx="7.5" cy="10.1" r="0.9" fill="#4f3318" />
          <circle cx="24.5" cy="10.1" r="0.9" fill="#4f3318" />
          <circle cx="7.5" cy="22.5" r="0.9" fill="#4f3318" />
          <circle cx="24.5" cy="22.5" r="0.9" fill="#4f3318" />
          <path d="M11 10.1 L20 10.1 M9 16.3 L18 16.3 M13 22.5 L21 22.5" stroke="#8a5724" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );

    case 'palos':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 24 L24 7" stroke={stroke} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M7 24 L24 7" stroke="#b97f45" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 8 L25 25" stroke={stroke} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M8 8 L25 25" stroke="#9c6532" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2.2" fill="#d9c67e" stroke={stroke} strokeWidth="1.1" />
        </svg>
      );

    case 'bambu':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="10" y="6" width="5" height="20" rx="2" fill="#72b34c" stroke={stroke} strokeWidth="1.6" />
          <rect x="17" y="9" width="5" height="17" rx="2" fill="#5e9c3c" stroke={stroke} strokeWidth="1.6" />
          <path d="M10 13 L15 13 M10 20 L15 20 M17 16 L22 16" stroke={stroke} strokeWidth="1.3" />
          <path d="M22 10 C26 7, 28 9, 24 13 Z" fill="#8fd462" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );

    case 'piedra':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M6 21 L9 11 L17 7 L25 12 L26 21 L18 25 L9 24 Z"
            fill="#959da6"
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M9 11 L17 7 L21 14 L12 15 Z" fill="#c3cad2" />
          <path d="M21 14 L25 12 L26 21 L18 25 L16 19 Z" fill="#707882" />
        </svg>
      );

    case 'mineral':
    case 'cobre':
    case 'oro':
    case 'obsidiana': {
      const vein =
        itemId === 'cobre'
          ? '#eb8a44'
          : itemId === 'oro'
            ? '#ffd747'
            : itemId === 'obsidiana'
              ? '#9a65d4'
              : '#7ab2d6';
      const rock = itemId === 'obsidiana' ? '#3a2b4a' : '#7c858f';
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M6 21 L8 11 L17 7 L25 11 L26 21 L17 25 Z" fill={rock} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="11,13 15,11 16,15 12,16" fill={vein} stroke={stroke} strokeWidth="1" />
          <polygon points="18,16 23,14 23,19 19,20" fill={vein} stroke={stroke} strokeWidth="1" />
          <polygon points="12,19 16,18 15,22 11,22" fill={vein} stroke={stroke} strokeWidth="1" />
        </svg>
      );
    }

    case 'lingote':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 20 L10 11 L22 11 L27 20 L23 24 L9 24 Z" fill="#e0a94a" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="10,11 22,11 20,16 12,16" fill="#ffe18a" />
          <polygon points="22,11 27,20 23,24 20,16" fill="#b87e28" />
          <path d="M12 13 L18 13" stroke="#fff8d6" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'placa_acero':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="7" width="20" height="18" rx="3" fill="#89a2b8" stroke={stroke} strokeWidth="1.8" />
          <path d="M8 10 L21 10 L12 22 L8 22 Z" fill="#b7cde0" opacity="0.5" />
          <circle cx="9.5" cy="10.5" r="1.2" fill="#3a4856" />
          <circle cx="22.5" cy="10.5" r="1.2" fill="#3a4856" />
          <circle cx="9.5" cy="21.5" r="1.2" fill="#3a4856" />
          <circle cx="22.5" cy="21.5" r="1.2" fill="#3a4856" />
        </svg>
      );

    case 'cristal':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <polygon points="16,4 22,12 19,26 13,26 10,12" fill="#7be8f2" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="8,14 12,12 13,26 9,25" fill="#4fc7d9" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="24,14 20,12 19,26 23,25" fill="#4fc7d9" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="16,6 19,12 16,22 13,12" fill="#d4fbff" opacity="0.7" />
        </svg>
      );

    case 'nucleo':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="9.5" fill="#b9487a" stroke={stroke} strokeWidth="1.8" />
          <circle cx="16" cy="16" r="5.5" fill="#ff9bc4" />
          <circle cx="14" cy="14" r="2" fill="#fff0f7" />
          <ellipse cx="16" cy="16" rx="12" ry="4.5" transform="rotate(-25 16 16)" fill="none" stroke="#ffd166" strokeWidth="1.7" />
        </svg>
      );

    case 'engranaje':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <g fill="#d8a24a" stroke={stroke} strokeWidth="1.5">
            <rect x="13.5" y="4" width="5" height="24" rx="1.2" />
            <rect x="4" y="13.5" width="24" height="5" rx="1.2" />
            <rect x="13.5" y="4" width="5" height="24" rx="1.2" transform="rotate(45 16 16)" />
            <rect x="13.5" y="4" width="5" height="24" rx="1.2" transform="rotate(-45 16 16)" />
          </g>
          <circle cx="16" cy="16" r="7.5" fill="#e8ba68" stroke={stroke} strokeWidth="1.6" />
          <circle cx="16" cy="16" r="3.2" fill="#3a2e22" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );

    case 'combustible':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M7 22 L9 12 L17 9 L25 14 L24 23 L14 25 Z" fill="#3f4652" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 13 L17 10 L19 15 L12 16 Z" fill="#636d7d" />
          <circle cx="19" cy="19" r="2" fill="#ff8438" />
          <circle cx="13" cy="21" r="1.4" fill="#ffd166" />
        </svg>
      );

    case 'fibra':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M10 25 C8 17, 11 10, 14 6 C14 12, 14 18, 15 25" fill="#9bc952" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M16 25 C16 17, 19 10, 22 7 C22 13, 21 19, 19 25" fill="#c7d85e" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7 22 C11 15, 16 11, 25 13" fill="none" stroke="#8ab846" strokeWidth="1.5" />
          <rect x="9" y="18" width="13" height="3.2" rx="1.2" fill="#c98e4b" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );

    case 'cuerda':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="8.5" fill="none" stroke={stroke} strokeWidth="6.4" />
          <circle cx="16" cy="16" r="8.5" fill="none" stroke="#d8c97e" strokeWidth="3.8" />
          <circle cx="16" cy="16" r="8.5" fill="none" stroke="#9e8a48" strokeWidth="1.4" strokeDasharray="3 3" />
        </svg>
      );

    case 'cuero':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M8 7 C12 9, 20 9, 24 7 L26 12 C23 15, 23 18, 25 23 L20 25 C17 23, 15 23, 12 25 L7 23 C9 18, 9 15, 6 12 Z"
            fill="#a36038"
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M11 12 L21 12 M11 20 L21 20" stroke="#d18d5e" strokeWidth="1.3" strokeDasharray="2 2" strokeLinecap="round" />
        </svg>
      );

    case 'semilla_trigo':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="11" cy="19" rx="3.2" ry="5" transform="rotate(-20 11 19)" fill="#a8df65" stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="20.5" cy="19.5" rx="3.2" ry="5" transform="rotate(20 20.5 19.5)" fill="#8ac94e" stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="16" cy="13" rx="3.4" ry="5.2" fill="#d9e874" stroke={stroke} strokeWidth="1.5" />
          <path d="M16 10 L16 16" stroke="#5d8c2c" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );

    case 'brote':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="24.5" rx="7" ry="2.6" fill="#734b28" stroke={stroke} strokeWidth="1.3" />
          <path d="M16 24 L16 12" stroke="#6c4524" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16 15 C10 15, 7 11, 9 8 C13 8, 16 11, 16 15 Z" fill="#76cf52" stroke={stroke} strokeWidth="1.5" />
          <path d="M16 13 C22 13, 25 9, 23 6 C19 6, 16 9, 16 13 Z" fill="#95e368" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );

    case 'trigo':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M11 26 L16 7 M16 26 L16 6 M21 26 L16 7" stroke="#c99528" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="13" cy="11" rx="2.5" ry="4.5" transform="rotate(-18 13 11)" fill="#f5d155" stroke={stroke} strokeWidth="1.3" />
          <ellipse cx="19" cy="11" rx="2.5" ry="4.5" transform="rotate(18 19 11)" fill="#f5d155" stroke={stroke} strokeWidth="1.3" />
          <ellipse cx="16" cy="9.5" rx="2.6" ry="5" fill="#ffe47a" stroke={stroke} strokeWidth="1.3" />
          <rect x="11" y="18.5" width="10" height="3.2" rx="1.2" fill="#d94a4a" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );

    case 'harina':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M11 8 L21 8 L19 11 L24 18 C25 23, 22 26, 16 26 C10 26, 7 23, 8 18 L13 11 Z" fill="#f3ead4" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="12" y="10.2" width="8" height="2.6" rx="1" fill="#c98e4b" stroke={stroke} strokeWidth="1.1" />
          <circle cx="16" cy="19" r="3" fill="#e5c063" opacity="0.85" />
        </svg>
      );

    case 'pan':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 19 C5 11, 10 8, 16 8 C22 8, 27 11, 27 19 C27 23, 23 24, 16 24 C9 24, 5 23, 5 19 Z" fill="#d98e3b" stroke={stroke} strokeWidth="1.8" />
          <path d="M7 18 C7 12.5, 11 10, 16 10 C21 10, 25 12.5, 25 18" fill="#f2b55c" />
          <path d="M11 12 L13 16 M16 11 L18 16 M21 12 L22.5 16" stroke="#8a4c17" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'bayas':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 11 C11 7, 7 8, 8 12 C11 13, 14 13, 16 11 Z" fill="#59b84f" stroke={stroke} strokeWidth="1.3" />
          <path d="M16 11 C21 7, 25 8, 24 12 C21 13, 18 13, 16 11 Z" fill="#72cc5e" stroke={stroke} strokeWidth="1.3" />
          <circle cx="12" cy="18" r="4.5" fill="#e04362" stroke={stroke} strokeWidth="1.6" />
          <circle cx="20" cy="18" r="4.5" fill="#c93250" stroke={stroke} strokeWidth="1.6" />
          <circle cx="16" cy="22" r="4.5" fill="#f05473" stroke={stroke} strokeWidth="1.6" />
          <circle cx="10.8" cy="16.8" r="1.2" fill="#ffc2cf" />
          <circle cx="14.8" cy="20.6" r="1.2" fill="#ffc2cf" />
        </svg>
      );

    case 'hongo':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="12.5" y="16" width="7" height="9" rx="2.5" fill="#f0e4cc" stroke={stroke} strokeWidth="1.6" />
          <path d="M6 17 C6 10, 10.5 7, 16 7 C21.5 7, 26 10, 26 17 Z" fill="#d94c62" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1.8" fill="#fff4e6" />
          <circle cx="19" cy="11" r="1.5" fill="#fff4e6" />
          <circle cx="16.5" cy="15" r="1.2" fill="#fff4e6" />
        </svg>
      );

    case 'petalos':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="12" cy="13" rx="4.5" ry="6" transform="rotate(-30 12 13)" fill="#f7b2cc" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="20" cy="14" rx="4.5" ry="6" transform="rotate(28 20 14)" fill="#f299ba" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="16" cy="20" rx="4.5" ry="6" fill="#ffd1e2" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );

    case 'hierba_gatera':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 25 L16 9" stroke="#2d7a47" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 20 C10 19, 8 15, 10 12 C13 13, 15 16, 16 20 Z" fill="#52d68a" stroke={stroke} strokeWidth="1.4" />
          <path d="M16 19 C22 18, 24 14, 22 11 C19 12, 17 15, 16 19 Z" fill="#6be89e" stroke={stroke} strokeWidth="1.4" />
          <path d="M16 12 C13 9, 13 6, 16 5 C19 6, 19 9, 16 12 Z" fill="#8ff7b8" stroke={stroke} strokeWidth="1.4" />
          <circle cx="24" cy="8" r="1.5" fill="#fff29e" />
        </svg>
      );

    case 'antorcha':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M14 26 L16 13 L18 26 Z" fill="#8f5a2b" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M16 4 C20 8, 22 12, 19 15 C17 16, 15 16, 13 15 C10 12, 12 8, 16 4 Z" fill="#ff9838" stroke={stroke} strokeWidth="1.5" />
          <path d="M16 7.5 C18 10, 18.5 12.5, 16 14 C13.5 12.5, 14 10, 16 7.5 Z" fill="#fff099" />
        </svg>
      );

    case 'linterna':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M13 8 C13 5.5, 19 5.5, 19 8" fill="none" stroke="#d9a84e" strokeWidth="1.8" />
          <rect x="10" y="8" width="12" height="3" rx="1" fill="#5b6673" stroke={stroke} strokeWidth="1.4" />
          <rect x="11" y="11" width="10" height="11" rx="1.5" fill="#7be8f2" stroke={stroke} strokeWidth="1.6" />
          <rect x="13.5" y="13" width="5" height="7" rx="1" fill="#e2fdff" />
          <rect x="9.5" y="22" width="13" height="3.2" rx="1" fill="#5b6673" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );

    case 'arcilla':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="21" rx="10.5" ry="5.5" fill="#b36548" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="13" cy="17" rx="6.5" ry="4.5" fill="#c97a5b" stroke={stroke} strokeWidth="1.6" />
          <ellipse cx="20" cy="18" rx="5.5" ry="4" fill="#bd6d4e" stroke={stroke} strokeWidth="1.5" />
          <path d="M10.5 15.5 C12 14, 14 14, 15.5 15" stroke="#e5a48a" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'ladrillo':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <polygon points="5,18 14,12 27,16 18,22" fill="#d96748" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="5,18 18,22 18,26 5,22" fill="#b3492e" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="18,22 27,16 27,20 18,26" fill="#8f3620" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="8,12 16,7 26,10 18,15" fill="#e87c5d" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11 11 L16 9" stroke="#ffb399" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );

    case 'vidrio':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="6" width="20" height="20" rx="2.5" fill="#a8e8f8" stroke={stroke} strokeWidth="1.7" />
          <rect x="8.5" y="8.5" width="15" height="15" rx="1.5" fill="#d2f6ff" opacity="0.65" />
          <path d="M10 15 L15 10 M13 21 L21 13" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="21" cy="21" r="1.2" fill="#ffffff" />
        </svg>
      );

    case 'tela':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="10" width="20" height="14" rx="3" fill="#efe3c8" stroke={stroke} strokeWidth="1.7" />
          <path d="M6 15 H26 M6 19.5 H26" stroke="#c9b48c" strokeWidth="1.2" strokeDasharray="2 2" />
          <rect x="13.5" y="9" width="5" height="16" rx="1.2" fill="#d67a54" stroke={stroke} strokeWidth="1.3" />
          <path d="M13.5 14 H18.5 M13.5 20 H18.5" stroke="#ffd166" strokeWidth="1.2" />
        </svg>
      );

    case 'lingote_cobre':
    case 'lingote_bronce':
    case 'lingote_oro': {
      const top =
        itemId === 'lingote_oro' ? '#fff4a3' : itemId === 'lingote_bronce' ? '#f7cf86' : '#ffb98a';
      const mid =
        itemId === 'lingote_oro' ? '#ffd43b' : itemId === 'lingote_bronce' ? '#d49246' : '#df7c47';
      const side =
        itemId === 'lingote_oro' ? '#bd8711' : itemId === 'lingote_bronce' ? '#8c5519' : '#96441d';
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 20 L10 11 L22 11 L27 20 L23 24 L9 24 Z" fill={mid} stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="10,11 22,11 20,16 12,16" fill={top} />
          <polygon points="22,11 27,20 23,24 20,16" fill={side} />
          <path d="M12 13 L18 13" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
        </svg>
      );
    }

    case 'esencia_floral':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 6 C16 6, 24 14, 24 20 A8 8 0 0 1 8 20 C8 14, 16 6, 16 6 Z" fill="#e580c2" stroke={stroke} strokeWidth="1.7" />
          <path d="M16 10 C16 10, 20.5 15.5, 20.5 19.5 A4.5 4.5 0 0 1 11.5 19.5 C11.5 15.5, 16 10, 16 10 Z" fill="#ffb8e6" />
          <circle cx="13.5" cy="18" r="1.6" fill="#ffffff" />
          <circle cx="24" cy="9" r="1.8" fill="#ffe680" />
        </svg>
      );

    case 'polvo_cristal':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 23 L12 13 L18 11 L27 23 Z" fill="#68def2" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M11 22 L16 14 L21 22 Z" fill="#c7fbff" />
          <circle cx="11" cy="10" r="1.5" fill="#9bf2ff" />
          <circle cx="22" cy="11" r="1.8" fill="#d9fdff" />
          <circle cx="16" cy="7.5" r="1.3" fill="#ffffff" />
        </svg>
      );

    case 'miel':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="9" y="10" width="14" height="16" rx="5" fill="#f5b83d" stroke={stroke} strokeWidth="1.7" />
          <rect x="10" y="7" width="12" height="4" rx="1.5" fill="#d98c2b" stroke={stroke} strokeWidth="1.5" />
          <path d="M10 11 C12 15, 14 14, 15 17 C16 13, 19 14, 21 11" fill="#ffe07d" stroke="#c97b1c" strokeWidth="1" />
          <path d="M12.5 19.5 H19.5" stroke="#8a4c12" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12.5" cy="15.5" r="1.3" fill="#fff4c2" />
        </svg>
      );

    case 'leche':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M12 7 H20 L19 12 L23 17 V25 C23 26, 22 27, 20 27 H12 C10 27, 9 26, 9 25 V17 L13 12 Z" fill="#f7f5ed" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="11.5" y="6" width="9" height="3" rx="1" fill="#6eb4db" stroke={stroke} strokeWidth="1.3" />
          <rect x="10.5" y="18.5" width="11" height="4.5" fill="#7fc3e8" opacity="0.7" />
        </svg>
      );

    case 'pescado':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M23 16 L28 11 V21 Z" fill="#5da6c9" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M5 16 C8 10, 18 9, 24 16 C18 23, 8 22, 5 16 Z" fill="#78c4e6" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M10 13 C13 12, 16 12, 19 14" stroke="#d4f4ff" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <circle cx="10.5" cy="15" r="1.5" fill="#1e242b" />
          <path d="M14 14 C15.5 16, 15.5 18, 14 19" stroke="#3c7794" strokeWidth="1.2" fill="none" />
        </svg>
      );

    case 'queso':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <polygon points="5,18 23,9 27,15 8,24" fill="#ffe175" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="8,24 27,15 27,23 8,26" fill="#f0b93b" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="14" cy="21" r="2.2" fill="#c78a1e" />
          <circle cx="21.5" cy="19.5" r="1.6" fill="#c78a1e" />
          <circle cx="17" cy="15.5" r="1.5" fill="#e5ab2c" />
        </svg>
      );

    case 'jugo_bayas':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M9 10 H23 L21 25 C20.8 26.2, 19.8 27, 18.5 27 H13.5 C12.2 27, 11.2 26.2, 11 25 Z" fill="#e04362" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M10 12 H22" stroke="#ffb3c4" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 10 L23 5" stroke="#f3ead2" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="11" cy="9.5" r="2.6" fill="#c93250" stroke={stroke} strokeWidth="1.2" />
        </svg>
      );

    case 'sopa_hongos':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M5 16 H27 C27 23, 22 26, 16 26 C10 26, 5 23, 5 16 Z" fill="#8f5b30" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="16" cy="16" rx="10.5" ry="3.5" fill="#e8ba78" stroke={stroke} strokeWidth="1.4" />
          <circle cx="13" cy="15.5" r="1.8" fill="#d94c62" />
          <circle cx="19" cy="16.2" r="1.5" fill="#59b84f" />
          <path d="M12 10 C11 8, 13 7, 12 5 M17 10 C16 8, 18 7, 17 5 M21 11 C20 9, 22 8, 21 6" stroke="#f5eedc" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'pastel_miel':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="14" width="20" height="11" rx="3" fill="#e8b25a" stroke={stroke} strokeWidth="1.7" />
          <path d="M6 16 C8 19, 11 17, 13 20 C15 17, 18 19, 20 17 C22 19, 24 18, 26 16 V14 C26 12, 22 11, 16 11 C10 11, 6 12, 6 14 Z" fill="#ffda66" stroke={stroke} strokeWidth="1.4" />
          <circle cx="16" cy="10.5" r="2.7" fill="#e04362" stroke={stroke} strokeWidth="1.3" />
          <circle cx="15" cy="9.6" r="0.8" fill="#ffd6df" />
        </svg>
      );

    case 'pocion_vida':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="13" y="6" width="6" height="4" rx="1" fill="#a86f3e" stroke={stroke} strokeWidth="1.4" />
          <rect x="12" y="9.5" width="8" height="3" rx="1" fill="#d4f4ff" stroke={stroke} strokeWidth="1.4" />
          <circle cx="16" cy="20" r="8.2" fill="#f04a78" stroke={stroke} strokeWidth="1.7" />
          <path d="M11 19 A5 5 0 0 1 15 14.5" stroke="#ffc2d4" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="19" cy="22" r="1.4" fill="#ff9ebb" />
        </svg>
      );

    case 'elixir_velocidad':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="13" y="5.5" width="6" height="3.8" rx="1" fill="#a86f3e" stroke={stroke} strokeWidth="1.4" />
          <polygon points="16,10 24,18 16,27 8,18" fill="#47d7f5" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="16,12 20,18 16,24 12,18" fill="#b8f6ff" opacity="0.7" />
          <path d="M16 14 L14 18.5 H17 L15.5 22.5" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );

    case 'tonico_fuerza':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="13" y="6" width="6" height="3.8" rx="1" fill="#a86f3e" stroke={stroke} strokeWidth="1.4" />
          <path d="M12 10 H20 L23 16 V24 C23 26, 21.5 27, 19.5 27 H12.5 C10.5 27, 9 26, 9 24 V16 Z" fill="#f58a2c" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 18 H20 V24 H12 Z" fill="#ffd166" opacity="0.55" />
          <path d="M16 14 C18 16.5, 18.5 19, 16 21 C13.5 19, 14 16.5, 16 14 Z" fill="#fff2a6" />
        </svg>
      );

    default:
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect
            x="6"
            y="6"
            width="20"
            height="20"
            rx="4"
            fill={def?.color ?? '#c8b896'}
            stroke={stroke}
            strokeWidth="1.8"
          />
          <rect x="9" y="9" width="14" height="4" rx="1.5" fill="#ffffff" opacity="0.3" />
        </svg>
      );
  }
};

export const StructureIcon: React.FC<StructureIconProps> = ({ kind, size = 40, className = '' }) => {
  const stroke = '#20160d';

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={className} aria-hidden="true">
      {/* Soft diorama ground shadow */}
      <ellipse cx="20" cy="33" rx="14" ry="4" fill="rgba(0,0,0,0.38)" />

      {kind === 'cabana' && (
        <>
          <rect x="9" y="19" width="22" height="13" fill="#ccb48c" stroke={stroke} strokeWidth="1.6" />
          <rect x="17" y="24" width="6" height="8" fill="#5e3c21" />
          <rect x="24" y="22" width="4.5" height="4.5" fill="#ffcf66" stroke={stroke} strokeWidth="1" />
          <polygon points="5,20 20,7 35,20" fill="#b38c4e" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="15,10 13,5 18,8" fill="#7d5c2f" stroke={stroke} strokeWidth="1.2" />
          <polygon points="25,10 27,5 22,8" fill="#7d5c2f" stroke={stroke} strokeWidth="1.2" />
        </>
      )}

      {kind === 'cofre' && (
        <>
          <rect x="9" y="17" width="22" height="14" rx="2" fill="#a86b32" stroke={stroke} strokeWidth="1.6" />
          <rect x="8" y="13" width="24" height="6" rx="1.5" fill="#cf8d46" stroke={stroke} strokeWidth="1.6" />
          <rect x="17.5" y="18" width="5" height="4.5" rx="1" fill="#ffd166" stroke={stroke} strokeWidth="1.2" />
        </>
      )}

      {kind === 'mesa_crafteo' && (
        <>
          <rect x="9" y="18" width="22" height="13" fill="#9c6635" stroke={stroke} strokeWidth="1.6" />
          <rect x="7" y="11" width="26" height="9" rx="1" fill="#d9a15d" stroke={stroke} strokeWidth="1.6" />
          <path d="M15.5 11.5 V19.5 M24.5 11.5 V19.5 M8 15.5 H32" stroke="#6c421e" strokeWidth="1.1" />
        </>
      )}

      {kind === 'almacen' && (
        <>
          <rect x="7" y="18" width="26" height="14" fill="#a87643" stroke={stroke} strokeWidth="1.6" />
          <rect x="15" y="22" width="10" height="10" fill="#5e3c1f" stroke={stroke} strokeWidth="1.2" />
          <polygon points="4,19 20,8 36,19" fill="#6f4a2b" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="16" y="13" width="8" height="5" fill="#ffd166" stroke={stroke} strokeWidth="1.1" />
        </>
      )}

      {kind === 'granero' && (
        <>
          <rect x="25" y="13" width="8" height="19" fill="#dcd0ae" stroke={stroke} strokeWidth="1.4" />
          <path d="M25 13 A4 4 0 0 1 33 13" fill="#8b939c" stroke={stroke} strokeWidth="1.4" />
          <rect x="7" y="18" width="20" height="14" fill="#bf4335" stroke={stroke} strokeWidth="1.6" />
          <rect x="12" y="23" width="9" height="9" fill="#73271e" stroke="#f5eedc" strokeWidth="1.2" />
          <polygon points="5,19 17,9 29,19" fill="#5e3824" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )}

      {kind === 'armeria' && (
        <>
          <rect x="8" y="18" width="24" height="14" fill="#7c8896" stroke={stroke} strokeWidth="1.6" />
          <polygon points="5,19 20,9 35,19" fill="#465466" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="16" y="24" width="8" height="8" fill="#ff9838" stroke={stroke} strokeWidth="1.2" />
          <polygon points="20,12 24,14 23,19 20,21 17,19 16,14" fill="#ffd166" stroke={stroke} strokeWidth="1.1" />
        </>
      )}

      {kind === 'parcela' && (
        <>
          <rect x="6" y="15" width="28" height="17" rx="3" fill="#5e4027" stroke={stroke} strokeWidth="1.6" />
          <path d="M10 28 V18 M15 28 V17 M20 28 V16 M25 28 V17 M30 28 V18" stroke="#e8c547" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15" cy="16" r="2" fill="#ffe27a" />
          <circle cx="20" cy="15" r="2" fill="#ffe27a" />
          <circle cx="25" cy="16" r="2" fill="#ffe27a" />
        </>
      )}

      {kind === 'huerto' && (
        <>
          <rect x="6" y="18" width="28" height="14" rx="3" fill="#7d522d" stroke={stroke} strokeWidth="1.6" />
          <circle cx="13" cy="21" r="5" fill="#499848" stroke={stroke} strokeWidth="1.3" />
          <circle cx="20" cy="19" r="5.5" fill="#59ad4f" stroke={stroke} strokeWidth="1.3" />
          <circle cx="27" cy="21" r="5" fill="#499848" stroke={stroke} strokeWidth="1.3" />
          <circle cx="12" cy="21" r="1.4" fill="#ff5470" />
          <circle cx="20" cy="18" r="1.5" fill="#ff5470" />
          <circle cx="27" cy="21" r="1.4" fill="#ff5470" />
        </>
      )}

      {kind === 'pozo' && (
        <>
          <rect x="11" y="21" width="18" height="10" fill="#8b9094" stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="20" cy="21" rx="9.5" ry="4" fill="#a8adb2" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="20" cy="21" rx="6.5" ry="2.4" fill="#4da8d6" />
          <rect x="12" y="12" width="2.5" height="9" fill="#6c4829" />
          <rect x="25.5" y="12" width="2.5" height="9" fill="#6c4829" />
          <polygon points="8,14 20,6 32,14" fill="#9c6a3c" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}

      {kind === 'comedor' && (
        <>
          <rect x="7" y="24" width="26" height="8" fill="#9a9387" stroke={stroke} strokeWidth="1.4" />
          <rect x="11" y="25" width="18" height="4.5" fill="#8b5a2e" stroke={stroke} strokeWidth="1.1" />
          <rect x="9" y="16" width="2.5" height="10" fill="#613d1e" />
          <rect x="28.5" y="16" width="2.5" height="10" fill="#613d1e" />
          <polygon points="5,18 20,7 35,18" fill="#bf6936" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="20" cy="19" r="2.2" fill="#ffd966" />
        </>
      )}

      {kind === 'aserradero' && (
        <>
          <rect x="7" y="22" width="26" height="9" fill="#848a91" stroke={stroke} strokeWidth="1.5" />
          <rect x="6" y="18" width="28" height="5" fill="#a87442" stroke={stroke} strokeWidth="1.5" />
          <circle cx="20" cy="17" r="5.5" fill="#cfd8e3" stroke={stroke} strokeWidth="1.4" />
          <circle cx="20" cy="17" r="1.8" fill="#475569" />
          <rect x="24" y="13" width="8" height="3.5" fill="#e5b874" stroke={stroke} strokeWidth="1.1" />
        </>
      )}

      {kind === 'farol' && (
        <>
          <circle cx="23" cy="17" r="8" fill="rgba(255,214,102,0.28)" />
          <rect x="15" y="11" width="3.5" height="21" fill="#6c4727" stroke={stroke} strokeWidth="1.3" />
          <rect x="15" y="11" width="10" height="2.8" fill="#6c4727" stroke={stroke} strokeWidth="1.1" />
          <rect x="20.5" y="14" width="5.5" height="7" rx="1" fill="#ffe17a" stroke={stroke} strokeWidth="1.3" />
        </>
      )}

      {kind === 'cerca' && (
        <>
          <rect x="6" y="17" width="28" height="3.5" fill="#9c6c3c" stroke={stroke} strokeWidth="1.3" />
          <rect x="6" y="23" width="28" height="3.5" fill="#9c6c3c" stroke={stroke} strokeWidth="1.3" />
          <rect x="8" y="13" width="4.5" height="18" fill="#ba834a" stroke={stroke} strokeWidth="1.3" />
          <rect x="17.8" y="13" width="4.5" height="18" fill="#ba834a" stroke={stroke} strokeWidth="1.3" />
          <rect x="27.5" y="13" width="4.5" height="18" fill="#ba834a" stroke={stroke} strokeWidth="1.3" />
        </>
      )}

      {kind === 'camino' && (
        <>
          <rect x="6" y="15" width="28" height="16" rx="4" fill="#9a9387" stroke={stroke} strokeWidth="1.5" />
          <rect x="9" y="17.5" width="9" height="5" rx="1.5" fill="#b8b2a5" stroke={stroke} strokeWidth="1" />
          <rect x="20" y="17.5" width="10" height="5" rx="1.5" fill="#c7c1b4" stroke={stroke} strokeWidth="1" />
          <rect x="11" y="24" width="10" height="4.5" rx="1.5" fill="#c7c1b4" stroke={stroke} strokeWidth="1" />
          <rect x="23" y="24" width="8" height="4.5" rx="1.5" fill="#b8b2a5" stroke={stroke} strokeWidth="1" />
        </>
      )}

      {kind === 'molino' && (
        <>
          <polygon points="12,32 15,13 25,13 28,32" fill="#d9cdb3" stroke={stroke} strokeWidth="1.5" />
          <polygon points="12,14 20,6 28,14" fill="#ad4c34" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20 15 L8 9 M20 15 L32 21 M20 15 L26 3 M20 15 L14 27" stroke="#f5ebd1" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M20 15 L8 9 M20 15 L32 21 M20 15 L26 3 M20 15 L14 27" stroke="#6c4524" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="20" cy="15" r="2.5" fill="#5e3c21" />
        </>
      )}

      {kind === 'panaderia' && (
        <>
          <rect x="25" y="7" width="4.5" height="11" fill="#8b4e38" stroke={stroke} strokeWidth="1.3" />
          <circle cx="27.5" cy="5" r="2.2" fill="#efe7d8" opacity="0.7" />
          <rect x="8" y="18" width="24" height="14" fill="#e3cfa9" stroke={stroke} strokeWidth="1.6" />
          <path d="M12 32 V26 A4 4 0 0 1 20 26 V32 Z" fill="#ff9d3b" stroke={stroke} strokeWidth="1.3" />
          <polygon points="5,19 20,9 35,19" fill="#bf5c34" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
        </>
      )}

      {kind === 'fogata' && (
        <>
          <path d="M10 29 L30 23 M10 23 L30 29" stroke="#784b24" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M20 9 C26 15, 27 22, 20 26 C13 22, 14 15, 20 9 Z" fill="#ff8438" stroke={stroke} strokeWidth="1.5" />
          <path d="M20 14 C23 18, 23 22, 20 24 C17 22, 17 18, 20 14 Z" fill="#ffe875" />
        </>
      )}

      {kind === 'horno' && (
        <>
          <path d="M10 31 V19 A10 10 0 0 1 30 19 V31 Z" fill="#94604c" stroke={stroke} strokeWidth="1.6" />
          <path d="M15 31 V26 A5 5 0 0 1 25 26 V31 Z" fill="#ff9838" stroke={stroke} strokeWidth="1.3" />
        </>
      )}

      {kind === 'taladro' && (
        <>
          <rect x="11" y="12" width="18" height="19" rx="2" fill="#6f7a88" stroke={stroke} strokeWidth="1.6" />
          <circle cx="20" cy="21" r="5" fill="#ffd166" stroke={stroke} strokeWidth="1.4" />
          <circle cx="20" cy="21" r="2" fill="#3a404a" />
        </>
      )}

      {kind === 'torre' && (
        <>
          <rect x="12" y="11" width="16" height="21" fill="#888c80" stroke={stroke} strokeWidth="1.6" />
          <rect x="10" y="8" width="5" height="4" fill="#a5a99b" stroke={stroke} strokeWidth="1.2" />
          <rect x="17.5" y="8" width="5" height="4" fill="#a5a99b" stroke={stroke} strokeWidth="1.2" />
          <rect x="25" y="8" width="5" height="4" fill="#a5a99b" stroke={stroke} strokeWidth="1.2" />
          <rect x="18" y="16" width="4" height="6" fill="#ffbe55" />
        </>
      )}

      {kind === 'puente' && (
        <>
          <rect x="5" y="17" width="30" height="12" rx="2" fill="#b8844c" stroke={stroke} strokeWidth="1.6" />
          <path d="M11 17 V29 M17 17 V29 M23 17 V29 M29 17 V29" stroke="#6c4520" strokeWidth="1.4" />
          <rect x="5" y="14" width="30" height="3" fill="#8c5a2c" stroke={stroke} strokeWidth="1.2" />
        </>
      )}

      {kind === 'cuartel' && (
        <>
          <rect x="8" y="18" width="24" height="14" fill="#a37442" stroke={stroke} strokeWidth="1.6" />
          <polygon points="5,19 20,8 35,19" fill="#dea22d" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="16" y="24" width="8" height="8" fill="#3b2413" />
          <path d="M16 14 A4.5 4.5 0 0 0 24 14" fill="none" stroke="#fff06b" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}

      {kind === 'muro_piedra' && (
        <>
          <rect x="6" y="16" width="28" height="15" fill="#8e969e" stroke={stroke} strokeWidth="1.6" />
          <rect x="6" y="12" width="7" height="4.5" fill="#b0b8c0" stroke={stroke} strokeWidth="1.2" />
          <rect x="16.5" y="12" width="7" height="4.5" fill="#b0b8c0" stroke={stroke} strokeWidth="1.2" />
          <rect x="27" y="12" width="7" height="4.5" fill="#b0b8c0" stroke={stroke} strokeWidth="1.2" />
        </>
      )}

      {kind === 'fundicion' && (
        <>
          <rect x="24" y="7" width="6" height="14" fill="#3f444c" stroke={stroke} strokeWidth="1.4" />
          <rect x="7" y="16" width="26" height="16" fill="#705d54" stroke={stroke} strokeWidth="1.6" />
          <rect x="11" y="22" width="8" height="7" fill="#ff8438" stroke={stroke} strokeWidth="1.2" />
          <circle cx="25" cy="24" r="4" fill="#e8b85a" stroke={stroke} strokeWidth="1.3" />
        </>
      )}

      {kind === 'torre_canon' && (
        <>
          <rect x="11" y="14" width="18" height="18" fill="#6f7680" stroke={stroke} strokeWidth="1.6" />
          <rect x="9" y="11" width="22" height="4.5" fill="#4b525c" stroke={stroke} strokeWidth="1.4" />
          <rect x="17" y="7" width="15" height="5" rx="1.5" fill="#252a30" stroke={stroke} strokeWidth="1.3" />
        </>
      )}

      {kind === 'fabrica_tanques' && (
        <>
          <rect x="5" y="13" width="30" height="19" fill="#4f5b6b" stroke={stroke} strokeWidth="1.6" />
          <rect x="10" y="19" width="20" height="13" fill="#1e242b" />
          <rect x="13" y="25" width="14" height="5" fill="#738c56" />
          <rect x="16" y="22" width="8" height="3.5" fill="#52663c" />
          <rect x="10" y="17" width="20" height="2" fill="#f6d54a" />
        </>
      )}

      {(kind === 'castillo' || kind === 'santuario') && (
        <>
          <rect x="8" y="16" width="24" height="16" fill="#9299a1" stroke={stroke} strokeWidth="1.6" />
          <rect x="6" y="11" width="7" height="21" fill="#a8afb7" stroke={stroke} strokeWidth="1.5" />
          <rect x="27" y="11" width="7" height="21" fill="#a8afb7" stroke={stroke} strokeWidth="1.5" />
          <path d="M16 32 V25 A4 4 0 0 1 24 25 V32 Z" fill="#4a311a" />
          <polygon points="20,6 28,9 20,12" fill="#d94242" />
          <path d="M20 6 V16" stroke="#ffd166" strokeWidth="1.5" />
        </>
      )}

      {kind === 'colmena' && (
        <>
          <rect x="9" y="26" width="22" height="4" fill="#784b24" stroke={stroke} strokeWidth="1.2" />
          <rect x="10" y="15" width="9" height="12" rx="2" fill="#f0b940" stroke={stroke} strokeWidth="1.4" />
          <rect x="21" y="17" width="9" height="10" rx="2" fill="#e5a632" stroke={stroke} strokeWidth="1.4" />
          <polygon points="8,16 14.5,10 21,16" fill="#9c6a38" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="19,18 25.5,12 32,18" fill="#9c6a38" stroke={stroke} strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="14.5" cy="21" r="1.5" fill="#3d2410" />
          <circle cx="25.5" cy="22" r="1.4" fill="#3d2410" />
          <circle cx="27" cy="9" r="1.6" fill="#ffe266" stroke={stroke} strokeWidth="0.8" />
        </>
      )}

      {kind === 'estanque' && (
        <>
          <ellipse cx="20" cy="24" rx="14" ry="8" fill="#8b949c" stroke={stroke} strokeWidth="1.5" />
          <ellipse cx="20" cy="24" rx="11" ry="5.5" fill="#4ea8d4" />
          <ellipse cx="16" cy="23" rx="3.2" ry="1.8" fill="#5db852" stroke={stroke} strokeWidth="0.9" />
          <path d="M21 24 C23 22.5, 25.5 22.5, 27 24 C25.5 25.5, 23 25.5, 21 24 Z" fill="#ff8f4a" />
          <path d="M13 26.5 C16 27.5, 20 27.5, 23 26.5" stroke="#bdeeff" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </>
      )}

      {kind === 'telar' && (
        <>
          <rect x="9" y="10" width="3" height="22" fill="#8c5a2c" stroke={stroke} strokeWidth="1.3" />
          <rect x="28" y="10" width="3" height="22" fill="#8c5a2c" stroke={stroke} strokeWidth="1.3" />
          <rect x="8" y="10" width="24" height="3.2" fill="#a8703b" stroke={stroke} strokeWidth="1.3" />
          <rect x="12" y="14" width="16" height="14" fill="#efe2c4" stroke={stroke} strokeWidth="1.3" />
          <path d="M12 18 H28 M12 22 H28" stroke="#d96b48" strokeWidth="1.6" />
          <rect x="10" y="20" width="20" height="2.4" fill="#5e3a1c" />
        </>
      )}

      {kind === 'alfareria' && (
        <>
          <rect x="24" y="8" width="4.5" height="12" fill="#9c4a32" stroke={stroke} strokeWidth="1.3" />
          <path d="M8 31 V19 A11 11 0 0 1 30 19 V31 Z" fill="#c76646" stroke={stroke} strokeWidth="1.6" />
          <path d="M14 31 V25 A5 5 0 0 1 24 25 V31 Z" fill="#ff9838" stroke={stroke} strokeWidth="1.3" />
          <rect x="6" y="26" width="6" height="4" fill="#d96748" stroke={stroke} strokeWidth="1.1" />
          <rect x="28" y="25" width="4.5" height="5.5" rx="1" fill="#a8e8f8" stroke={stroke} strokeWidth="1.1" />
        </>
      )}

      {kind === 'cocina' && (
        <>
          <rect x="24" y="7" width="4.5" height="10" fill="#8f4c36" stroke={stroke} strokeWidth="1.3" />
          <rect x="7" y="18" width="26" height="14" fill="#d9c09c" stroke={stroke} strokeWidth="1.6" />
          <polygon points="4,19 20,8 36,19" fill="#c95b36" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="11" y="23" width="8" height="9" fill="#5c3a20" stroke={stroke} strokeWidth="1.2" />
          <rect x="22" y="22" width="7" height="5.5" fill="#ffd46b" stroke={stroke} strokeWidth="1.1" />
          <circle cx="26.2" cy="5" r="2.2" fill="#f5eedc" opacity="0.75" />
        </>
      )}

      {kind === 'herreria' && (
        <>
          <rect x="8" y="17" width="24" height="15" fill="#706964" stroke={stroke} strokeWidth="1.6" />
          <polygon points="5,18 20,9 35,18" fill="#8f422b" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="11" y="23" width="9" height="9" fill="#ff8438" stroke={stroke} strokeWidth="1.2" />
          <path d="M23 29 H31 L29.5 25.5 H31.5 L30 23.5 H24 L25 26 Z" fill="#3a404a" stroke={stroke} strokeWidth="1.1" />
        </>
      )}

      {kind === 'mercado' && (
        <>
          <rect x="8" y="21" width="24" height="11" fill="#b37c46" stroke={stroke} strokeWidth="1.5" />
          <rect x="9" y="13" width="2.5" height="9" fill="#6b4422" />
          <rect x="28.5" y="13" width="2.5" height="9" fill="#6b4422" />
          <polygon points="5,16 8,9 32,9 35,16" fill="#d94c4c" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="12" y="9" width="5" height="7" fill="#f7f0dc" />
          <rect x="22" y="9" width="5" height="7" fill="#f7f0dc" />
          <circle cx="14" cy="21" r="2.3" fill="#ffd966" />
          <circle cx="20" cy="21" r="2.3" fill="#ff6b7a" />
          <circle cx="26" cy="21" r="2.3" fill="#88d65e" />
        </>
      )}

      {kind === 'botica' && (
        <>
          <rect x="9" y="18" width="22" height="14" fill="#d8cce6" stroke={stroke} strokeWidth="1.6" />
          <polygon points="6,19 20,7 34,19" fill="#7a4ba8" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="16" y="24" width="7" height="8" fill="#4f3266" stroke={stroke} strokeWidth="1.2" />
          <circle cx="26" cy="23" r="3" fill="#7cf0ff" stroke={stroke} strokeWidth="1.1" />
          <circle cx="20" cy="13" r="2.2" fill="#f79ad3" />
        </>
      )}

      {kind === 'muralla_madera' && (
        <>
          {[8, 14, 20, 26].map((x) => (
            <path
              key={x}
              d={`M${x} 31 V14 L${x + 3} 8 L${x + 6} 14 V31 Z`}
              fill="#a36e3b"
              stroke={stroke}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          ))}
          <rect x="7" y="18" width="26" height="3.5" fill="#6b4422" stroke={stroke} strokeWidth="1.1" />
          <rect x="7" y="25" width="26" height="3.5" fill="#6b4422" stroke={stroke} strokeWidth="1.1" />
        </>
      )}

      {kind === 'muralla_ladrillo' && (
        <>
          <rect x="6" y="15" width="28" height="17" fill="#c46246" stroke={stroke} strokeWidth="1.6" />
          <rect x="6" y="10" width="7" height="6" fill="#d97b5f" stroke={stroke} strokeWidth="1.4" />
          <rect x="16.5" y="10" width="7" height="6" fill="#d97b5f" stroke={stroke} strokeWidth="1.4" />
          <rect x="27" y="10" width="7" height="6" fill="#d97b5f" stroke={stroke} strokeWidth="1.4" />
          <path d="M6 21 H34 M6 27 H34 M14 15 V21 M25 15 V21 M19 21 V27 M11 27 V32 M28 27 V32" stroke="#ebd9c0" strokeWidth="1.1" />
        </>
      )}

      {kind === 'muralla_acero' && (
        <>
          <rect x="6" y="14" width="28" height="18" fill="#5e7082" stroke={stroke} strokeWidth="1.6" />
          <rect x="6" y="10" width="9" height="5" fill="#859bb0" stroke={stroke} strokeWidth="1.4" />
          <rect x="25" y="10" width="9" height="5" fill="#859bb0" stroke={stroke} strokeWidth="1.4" />
          <rect x="8" y="21" width="24" height="3.5" fill="#3a4754" />
          <circle cx="10" cy="17.5" r="1.2" fill="#d5e4f2" />
          <circle cx="30" cy="17.5" r="1.2" fill="#d5e4f2" />
          <circle cx="10" cy="28.5" r="1.2" fill="#d5e4f2" />
          <circle cx="30" cy="28.5" r="1.2" fill="#d5e4f2" />
        </>
      )}

      {kind === 'porton' && (
        <>
          <rect x="6" y="11" width="7" height="21" fill="#8b939b" stroke={stroke} strokeWidth="1.5" />
          <rect x="27" y="11" width="7" height="21" fill="#8b939b" stroke={stroke} strokeWidth="1.5" />
          <rect x="5" y="9" width="30" height="5" fill="#6f7780" stroke={stroke} strokeWidth="1.4" />
          <rect x="13" y="14" width="7" height="18" fill="#a36932" stroke={stroke} strokeWidth="1.3" />
          <rect x="20" y="14" width="7" height="18" fill="#945c2a" stroke={stroke} strokeWidth="1.3" />
          <rect x="13" y="20" width="14" height="2.4" fill="#474f58" />
          <circle cx="18.5" cy="24" r="1.3" fill="#ffd166" />
          <circle cx="21.5" cy="24" r="1.3" fill="#ffd166" />
        </>
      )}

      {kind === 'trampa_estacas' && (
        <>
          <rect x="7" y="24" width="26" height="7" rx="2" fill="#6b5239" stroke={stroke} strokeWidth="1.4" />
          <polygon points="10,25 13,13 16,25" fill="#b8844c" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="17,25 20,10 23,25" fill="#c79258" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="24,25 27,13 30,25" fill="#b8844c" stroke={stroke} strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="12,17 13,13 14,17" fill="#e2ecf5" />
          <polygon points="19,14 20,10 21,14" fill="#e2ecf5" />
          <polygon points="26,17 27,13 28,17" fill="#e2ecf5" />
        </>
      )}

      {kind === 'brasero' && (
        <>
          <rect x="14" y="22" width="12" height="10" fill="#858c94" stroke={stroke} strokeWidth="1.4" />
          <polygon points="10,16 30,16 26,23 14,23" fill="#3a4048" stroke={stroke} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M14 16 C14 10, 18 7, 20 5 C22 8, 26 10, 26 16 Z" fill="#ff7426" stroke={stroke} strokeWidth="1.1" />
          <path d="M17 16 C17 12, 19.5 10, 20 9 C21 11, 23 12, 23 16 Z" fill="#ffe266" />
        </>
      )}

      {kind === 'torre_balista' && (
        <>
          <rect x="11" y="17" width="18" height="15" fill="#8a8277" stroke={stroke} strokeWidth="1.5" />
          <rect x="8" y="14" width="24" height="4.5" fill="#9c6838" stroke={stroke} strokeWidth="1.3" />
          <path d="M8 11 Q20 4 32 11" stroke="#d49246" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          <path d="M9 11 L20 14 L31 11" stroke="#f0e4c8" strokeWidth="1.1" fill="none" />
          <rect x="18.5" y="7" width="3" height="8" fill="#6b4420" />
          <polygon points="20,4 23,8.5 17,8.5" fill="#f4c164" stroke={stroke} strokeWidth="0.9" />
        </>
      )}

      {kind === 'refineria_vapor' && (
        <>
          <rect x="7" y="22" width="26" height="10" rx="1.5" fill="#8b4d3b" stroke={stroke} strokeWidth="1.5" />
          <rect x="7" y="13" width="20" height="10" rx="4" fill="#c9783a" stroke={stroke} strokeWidth="1.5" />
          <rect x="26" y="7" width="6" height="18" fill="#464f5a" stroke={stroke} strokeWidth="1.4" />
          <circle cx="17" cy="18" r="3" fill="#f7eed6" stroke={stroke} strokeWidth="1.1" />
          <circle cx="29" cy="5.5" r="2.6" fill="#e5edf2" />
          <rect x="11" y="25" width="7" height="5" fill="#ff842b" />
        </>
      )}

      {kind === 'taller_mecanico' && (
        <>
          <rect x="7" y="14" width="26" height="18" fill="#5e6b78" stroke={stroke} strokeWidth="1.5" />
          <rect x="5" y="10" width="30" height="5" fill="#3a4754" stroke={stroke} strokeWidth="1.4" />
          <rect x="8" y="15" width="24" height="2.6" fill="#f2c14e" />
          <rect x="12" y="20" width="16" height="12" fill="#232930" />
          <circle cx="20" cy="12" r="4.2" fill="#e5b852" stroke={stroke} strokeWidth="1.2" />
          <circle cx="20" cy="12" r="1.5" fill="#3a4754" />
          <circle cx="22" cy="26" r="2" fill="#8ef0ff" />
        </>
      )}
    </svg>
  );
};
