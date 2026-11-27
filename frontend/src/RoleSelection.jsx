import React from 'react'
import Logo from './Logo'
import './RoleSelection.css'

function RoleSelection({ onSelectRole, onBack }) {
  return (
    <div className="role-page">
      <div className="role-top-nav">
        <button type="button" className="role-back-btn" onClick={onBack}>
          ← Back to Home
        </button>
        <Logo variant="dark" size="md" />
      </div>

      <div className="role-heading">
        <h1>Welcome to AgriAram</h1>
        <div className="role-subheading-tamil">அக்ரிஅறம் விவசாய தளம்</div>
        <p>Please select your portal to continue trading directly without middlemen.</p>
      </div>

      <div className="role-container">
        {/* Farmer Selection Card */}
        <div className="role-card farmer-role-card-pro">
          <div className="role-badge-tag farmer-badge-tag">Agricultural Producer</div>
          <div className="role-icon-box farmer-icon-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="role-svg">
              <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
              <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
            </svg>
          </div>
          <h2>Farmer</h2>
          <div className="role-tamil-label">நான் விவசாயி</div>
          <p>
            List your harvest with GPS verification, evaluate real-time mandi benchmark prices,
            and connect directly with verified buyers to maximize your net take-home returns.
          </p>
          <ul className="role-benefits-list">
            <li>✓ Direct wholesale buyer network</li>
            <li>✓ 0% middleman commission</li>
            <li>✓ Real-time net freight calculations</li>
          </ul>
          <button
            type="button"
            className="role-action-btn farmer-action-btn"
            onClick={() => onSelectRole('Farmer')}
          >
            Continue as Farmer →
          </button>
        </div>

        {/* Buyer Selection Card */}
        <div className="role-card buyer-role-card-pro">
          <div className="role-badge-tag buyer-badge-tag">Wholesale & Commercial Buyer</div>
          <div className="role-icon-box buyer-icon-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="role-svg">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </div>
          <h2>Buyer</h2>
          <div className="role-tamil-label">நான் வாங்குபவர்</div>
          <p>
            Browse fresh agricultural produce directly from verified farmers, compare crop quality grades,
            post wholesale requirements and negotiate transparent purchase contracts.
          </p>
          <ul className="role-benefits-list">
            <li>✓ Direct farm-fresh produce sourcing</li>
            <li>✓ Standardized AI quality grading</li>
            <li>✓ Bulk procurement pooling options</li>
          </ul>
          <button
            type="button"
            className="role-action-btn buyer-action-btn"
            onClick={() => onSelectRole('Buyer')}
          >
            Continue as Buyer →
          </button>
        </div>
      </div>
    </div>
  )
}

export default RoleSelection
