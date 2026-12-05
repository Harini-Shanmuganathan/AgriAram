import React from 'react'
import './Logo.css'

/**
 * Official AgriAram Brand Logo
 * Uses the exact uploaded AgriAram image with preserved proportions (object-fit: contain).
 */
function Logo({ size = 'md', className = '' }) {
  const heightMap = {
    sm: '42px',
    md: '46px',
    lg: '56px'
  }
  const maxWMap = {
    sm: '148px',
    md: '168px',
    lg: '210px'
  }

  return (
    <div
      className={`agri-logo agri-logo-${size} ${className}`}
      style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
    >
      <img
        src="/images/agriaram-logo.png"
        alt="AgriAram"
        style={{
          height: heightMap[size] || '46px',
          width: 'auto',
          maxWidth: maxWMap[size] || '168px',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    </div>
  )
}

export default Logo
