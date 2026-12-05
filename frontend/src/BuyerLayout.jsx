import React from 'react'
import Logo from './Logo'
import AIChatWidget from './AIChatWidget'
import './FarmerTheme.css'
import { ArrowLeft, Bell, ChevronRight, Home, LogOut, User } from 'lucide-react'

/**
 * Shared layout shell for all AgriAram Buyer pages.
 * Matches FarmerLayout design & colour palette (#294B2D, #668343, #DCE8B9, #F1E8D2, #A66B3F, #FFFFFF).
 * Navbar:
 * - Left: AgriAram logo + name
 * - Right: Notifications Bell icon -> Tamil/English selector -> Logout -> Profile Avatar (far right)
 * - Bottom-right: Single floating AIChatWidget in buyer mode
 */
function BuyerLayout({
  language,
  onLanguageChange,
  buyerName,
  profilePhoto,
  unreadNotifications = 0,
  onNavigateNotifications,
  onNavigateProfile,
  onLogout,
  onNavigateDashboard,
  pageTitle,
  pageSubtitle,
  pageIcon: PageIcon,
  showBack = false,
  headerActions = null,
  children
}) {
  const isTamil = language === 'ta'
  const initials = (buyerName || 'B').trim().charAt(0).toUpperCase()

  return (
    <div className="buyer-shell">
      <header className="farmer-navbar">
        <button
          type="button"
          className="farmer-navbar-brand"
          onClick={onNavigateDashboard}
          title={isTamil ? 'வாங்குபவர் முகப்புக்குச் செல்ல' : 'Go to Buyer Dashboard'}
        >
          <Logo variant="dark" size="sm" />
        </button>

        <div className="farmer-navbar-right">
          {/* Notification Bell Icon */}
          <button
            type="button"
            className="agri-nav-bell-btn"
            onClick={onNavigateNotifications}
            title={isTamil ? 'அறிவிப்புகள்' : 'Notifications'}
            aria-label={isTamil ? 'அறிவிப்புகள்' : 'Notifications'}
          >
            <Bell size={18} />
            {unreadNotifications > 0 && (
              <span className="agri-nav-bell-badge">
                {unreadNotifications > 99 ? '99+' : unreadNotifications}
              </span>
            )}
          </button>

          {/* Language Selector */}
          <div className="language-selector" role="group" aria-label="Language selection">
            <button
              type="button"
              className={language === 'ta' ? 'active-language' : ''}
              onClick={() => onLanguageChange && onLanguageChange('ta')}
            >
              தமிழ்
            </button>
            <button
              type="button"
              className={language === 'en' ? 'active-language' : ''}
              onClick={() => onLanguageChange && onLanguageChange('en')}
            >
              English
            </button>
          </div>

          {/* Logout */}
          <button
            type="button"
            className="farmer-logout-btn"
            onClick={onLogout}
            title={isTamil ? 'வெளியேறு' : 'Logout'}
          >
            <LogOut size={16} />
            <span>{isTamil ? 'வெளியேறு' : 'Logout'}</span>
          </button>

          {/* Profile Avatar (far right after Logout) */}
          <button
            type="button"
            className="agri-nav-avatar-btn"
            onClick={onNavigateProfile}
            title={isTamil ? 'என் சுயவிவரம்' : 'My Profile'}
            aria-label={isTamil ? 'என் சுயவிவரம்' : 'My Profile'}
          >
            {profilePhoto ? (
              <img src={profilePhoto} alt={buyerName || 'Buyer'} />
            ) : initials ? (
              <span>{initials}</span>
            ) : (
              <User size={18} />
            )}
          </button>
        </div>
      </header>

      <main className="farmer-shell-main">
        {pageTitle && (
          <div className="farmer-page-bar">
            {showBack && onNavigateDashboard && (
              <div className="farmer-breadcrumbs">
                <button
                  type="button"
                  className="farmer-crumb-btn"
                  onClick={onNavigateDashboard}
                >
                  <Home size={14} />
                  {isTamil ? 'வாங்குபவர் முகப்பு' : 'Buyer Dashboard'}
                </button>
                <ChevronRight size={14} />
                <span>{pageTitle}</span>
              </div>
            )}

            <div className="farmer-page-title-row">
              <div className="farmer-page-heading">
                {PageIcon && (
                  <div className="farmer-page-icon-box">
                    <PageIcon size={22} />
                  </div>
                )}
                <div>
                  <h1>{pageTitle}</h1>
                  {pageSubtitle && <p>{pageSubtitle}</p>}
                </div>
              </div>

              <div className="farmer-page-actions">
                {headerActions}
                {showBack && onNavigateDashboard && (
                  <button
                    type="button"
                    className="agri-btn-back"
                    onClick={onNavigateDashboard}
                  >
                    <ArrowLeft size={16} />
                    {isTamil ? 'முகப்புக்குத் திரும்பு' : 'Back to Dashboard'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {children}
      </main>

      {/* Single floating AI assistant across all buyer pages */}
      <AIChatWidget
        language={language}
        userRole="buyer"
        userName={buyerName}
      />
    </div>
  )
}

export default BuyerLayout
