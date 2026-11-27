import React from 'react'
import './Logo.css'

/**
 * Professional AgriAram Logo Component
 * - Features a modern geometric leaf & market node emblem
 * - Supports light (dark background) and dark (light background) variants
 * - Displays both "AgriAram" and the exact Tamil name "அக்ரிஅறம்"
 */
function Logo({ variant = 'dark', showTamil = true, size = 'md', className = '' }) {
  const isLight = variant === 'light'

  return (
    <div className={`agri-logo agri-logo-${size} agri-logo-${variant} ${className}`}>
      <div className="agri-logo-mark">
        <svg
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="agri-logo-svg"
          aria-hidden="true"
        >
          {/* Background soft glow / foundation */}
          <circle cx="24" cy="24" r="22" className="logo-circle-base" />

          {/* Connected market node arc (Farmer-to-Buyer connection bridge) */}
          <path
            d="M 12 34 C 14 22, 34 22, 36 34"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="1 1"
            className="logo-connection-arc"
          />

          {/* Left leaf (Farmer harvest / agriculture) */}
          <path
            d="M 24 35 C 24 35, 14 29, 14 18 C 14 11, 24 8, 24 8 C 24 8, 22 17, 24 35 Z"
            fill="url(#leafGradientLeft)"
            className="logo-leaf-left"
          />

          {/* Right leaf (Market growth / buyer trade) */}
          <path
            d="M 24 35 C 24 35, 34 29, 34 18 C 34 11, 24 8, 24 8 C 24 8, 26 17, 24 35 Z"
            fill="url(#leafGradientRight)"
            className="logo-leaf-right"
          />

          {/* Center growth stem */}
          <path
            d="M 24 36 L 24 13"
            stroke={isLight ? '#d9f59c' : '#ffffff'}
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Digital marketplace node dots */}
          <circle cx="12" cy="34" r="2.5" fill={isLight ? '#d9f59c' : '#2e7d32'} />
          <circle cx="36" cy="34" r="2.5" fill={isLight ? '#f5c45c' : '#f59e0b'} />
          <circle cx="24" cy="7" r="2" fill={isLight ? '#ffffff' : '#15803d'} />

          <defs>
            <linearGradient id="leafGradientLeft" x1="14" y1="8" x2="24" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4ade80" />
              <stop offset="1" stopColor="#15803d" />
            </linearGradient>
            <linearGradient id="leafGradientRight" x1="34" y1="8" x2="24" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#86efac" />
              <stop offset="1" stopColor="#166534" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="agri-logo-typography">
        <div className="agri-logo-primary">
          <span className="logo-brand-main">Agri</span>
          <span className="logo-brand-accent">Aram</span>
        </div>
        {showTamil && (
          <div className="agri-logo-tamil" title="அக்ரிஅறம்">
            அக்ரிஅறம்
          </div>
        )}
      </div>
    </div>
  )
}

export default Logo
