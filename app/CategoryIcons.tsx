"use client";
import React from "react";
import { Category } from "./data";

export function Category3DIcon({ category }: { category: Category }) {
  switch (category) {
    case "properti":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-sm">
          <defs><linearGradient id="roof" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#38BDF8"/><stop offset="100%" stopColor="#7C3AED"/></linearGradient></defs>
          <ellipse cx="32" cy="54" rx="22" ry="5" fill="#6EE7B7"/>
          <rect x="16" y="28" width="32" height="24" rx="3" fill="#F1F5F9"/>
          <polygon points="10,30 32,12 54,30" fill="url(#roof)"/>
          <rect x="27" y="37" width="10" height="15" rx="2" fill="#F59E0B"/>
          <rect x="19" y="34" width="6" height="6" rx="1" fill="#38BDF8"/>
        </svg>
      );
    case "otomotif":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-sm">
          <defs><linearGradient id="car" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#2DD4BF"/><stop offset="100%" stopColor="#0284C7"/></linearGradient></defs>
          <ellipse cx="32" cy="49" rx="24" ry="4" fill="#CBD5E1"/>
          <path d="M12 36 L18 24 Q22 20 32 20 L42 20 Q47 20 50 26 L55 34 Q57 38 54 42 L10 42 Q8 39 12 36 Z" fill="url(#car)"/>
          <path d="M20 26 L24 22 L40 22 L45 27 Z" fill="#E0F2FE"/>
          <circle cx="19" cy="42" r="6" fill="#1E293B"/><circle cx="19" cy="42" r="2.5" fill="#94A3B8"/>
          <circle cx="46" cy="42" r="6" fill="#1E293B"/><circle cx="46" cy="42" r="2.5" fill="#94A3B8"/>
        </svg>
      );
    case "elektronik":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-sm">
          <defs><linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#2DD4BF"/><stop offset="100%" stopColor="#8B5CF6"/></linearGradient></defs>
          <rect x="24" y="22" width="30" height="22" rx="3" fill="#334155"/>
          <rect x="26" y="24" width="26" height="17" rx="1.5" fill="url(#scr)"/>
          <rect x="20" y="44" width="38" height="4" rx="2" fill="#CBD5E1"/>
          <rect x="12" y="14" width="18" height="34" rx="4" fill="#0F172A"/>
          <rect x="14" y="16" width="14" height="30" rx="2.5" fill="url(#scr)"/>
        </svg>
      );
    case "perkakas":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-sm">
          <path d="M14 20 L42 48 L46 44 L18 16 Z" fill="#94A3B8"/>
          <circle cx="15" cy="17" r="6" fill="#94A3B8"/><circle cx="15" cy="17" r="2.5" fill="#F8FAFC"/>
          <rect x="26" y="18" width="24" height="12" rx="4" fill="#EA580C"/>
          <rect x="50" y="21" width="6" height="6" rx="1" fill="#334155"/>
          <path d="M32 30 L28 48 L36 48 L39 30 Z" fill="#1E293B"/>
          <rect x="26" y="46" width="12" height="5" rx="2" fill="#DC2626"/>
        </svg>
      );
    case "lainnya":
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-sm">
          <rect x="16" y="28" width="32" height="24" rx="4" fill="#38BDF8"/>
          <rect x="13" y="21" width="38" height="9" rx="3" fill="#8B5CF6"/>
          <rect x="29" y="21" width="6" height="31" fill="#FB923C"/>
          <path d="M32 21 C24 12, 18 18, 28 21 Z" fill="#FB923C"/>
          <path d="M32 21 C40 12, 46 18, 36 21 Z" fill="#F97316"/>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-12 h-12 drop-shadow-sm">
          <rect x="14" y="14" width="16" height="16" rx="5" fill="#38BDF8"/>
          <rect x="34" y="14" width="16" height="16" rx="5" fill="#2DD4BF"/>
          <rect x="14" y="34" width="16" height="16" rx="5" fill="#8B5CF6"/>
          <rect x="34" y="34" width="16" height="16" rx="5" fill="#FB7185"/>
        </svg>
      );
  }
}
