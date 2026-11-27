import React, { useState, useEffect } from 'react'
import './BuyerDashboard.css'
import { getBuyerSummary } from './api'
import Logo from './Logo'
import VoiceAssistantModal from './VoiceAssistantModal'
import PriceForecastModal from './PriceForecastModal'
import GroupDealsModal from './GroupDealsModal'
import AIChatWidget from './AIChatWidget'

function BuyerDashboard({
  language,
  buyerName,
  onBrowseCrops,
  onPostRequirement,
  onMyOffers,
  onOrders,
  onNotifications,
  onLogout
}) {
  const isTamil = language === 'ta'
  const [summary, setSummary] = useState({
    available_crops: 0,
    active_requirements: 0,
    sent_offers: 0,
    total_orders: 0,
    total_spent: 0,
    unread_notifications: 0
  })

  // Feature Modals
  const [showVoice, setShowVoice] = useState(false)
  const [showForecast, setShowForecast] = useState(false)
  const [showGroupDeals, setShowGroupDeals] = useState(false)

  const content = {
    ta: {
      welcome: 'வணக்கம்',
      subtitle: 'உங்கள் வாங்குபவர் கணக்கிற்கு வரவேற்கிறோம்!',
      browseCrops: 'விளைபொருட்களைப் பார்க்க',
      postRequirement: 'தேவை பதிவு செய்ய',
      myOffers: 'எனது தேவைகள் & சலுகைகள்',
      orders: 'எனது ஆர்டர்கள்',
      notifications: 'அறிவிப்புகள்',
      logout: 'வெளியேறு',
      dashboard: 'வாங்குபவர் முகப்பு',
      description: 'விவசாயிகளிடமிருந்து நேரடியாக புதிய விளைபொருட்களை வாங்குங்கள்.',
      availCount: 'சந்தையில் உள்ள பயிர்கள்',
      reqCount: 'செயலில் உள்ள தேவைகள்',
      offersCount: 'அனுப்பிய சலுகைகள்',
      ordersCount: 'மொத்த ஆர்டர்கள்',
      spentCount: 'மொத்த கொள்முதல்',
      voiceTitle: 'தமிழ் குரல் உதவியாளர்',
      voiceDesc: 'குரல் மூலம் பேசி விளைபொருட்களைத் தேடவும்',
      forecastTitle: 'மண்டி விலை கணிப்பு',
      forecastDesc: 'அடுத்த 7-15 நாட்களுக்கான சந்தை விலை நிலவரம்',
      groupTitle: 'மொத்த கொள்முதல் குழு',
      groupDesc: 'மற்ற வாங்குபவர்களுடன் இணைந்து மொத்த தள்ளுபடி பெறுங்கள்'
    },
    en: {
      welcome: 'Welcome',
      subtitle: 'Welcome to your buyer account!',
      browseCrops: 'Browse Crops',
      postRequirement: 'Post Requirement',
      myOffers: 'My Requirements & Offers',
      orders: 'My Orders',
      notifications: 'Notifications',
      logout: 'Logout',
      dashboard: 'Buyer Dashboard',
      description: 'Buy fresh crops directly from verified farmers in one place.',
      availCount: 'Available Crops',
      reqCount: 'Active Requirements',
      offersCount: 'Sent Offers',
      ordersCount: 'Total Orders',
      spentCount: 'Total Spend',
      voiceTitle: 'Tamil Voice Assistant',
      voiceDesc: 'Speak in Tamil or English to search crops and navigate',
      forecastTitle: 'Mandi Price Forecast',
      forecastDesc: 'Analyze 7-15 days wholesale price trends',
      groupTitle: 'Group Bulk Purchasing',
      groupDesc: 'Join bulk purchasing pools for wholesale farm discounts'
    }
  }

  const t = content[language] || content.en

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const data = await getBuyerSummary()
        if (data) setSummary(data)
      } catch (err) {
        console.warn('Buyer summary error:', err)
      }
    }
    fetchSummary()
  }, [])

  const sections = [
    {
      icon: '🥬',
      title: t.browseCrops,
      color: 'browse-crops',
      action: onBrowseCrops,
      badge: summary.available_crops > 0 ? summary.available_crops : null
    },
    {
      icon: '📝',
      title: t.postRequirement,
      color: 'post-requirement',
      action: onPostRequirement
    },
    {
      icon: '💰',
      title: t.myOffers,
      color: 'my-offers',
      action: onMyOffers,
      badge: summary.active_requirements > 0 ? summary.active_requirements : null
    },
    {
      icon: '📦',
      title: t.orders,
      color: 'buyer-orders',
      action: onOrders,
      badge: summary.total_orders > 0 ? summary.total_orders : null
    },
    {
      icon: '🔔',
      title: t.notifications,
      color: 'buyer-notifications',
      action: onNotifications,
      badge: summary.unread_notifications > 0 ? summary.unread_notifications : null
    }
  ]

  return (
    <div className="buyer-dashboard">
      <header className="buyer-header">
        <Logo variant="dark" size="sm" />
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => setShowVoice(true)}
            style={{ background: '#eaf5eb', color: '#166534', border: '1px solid #166534' }}
          >
            🎙️ {isTamil ? 'குரல் உதவி' : 'Voice Assistant'}
          </button>
          <button onClick={onLogout}>{t.logout}</button>
        </div>
      </header>

      <main className="buyer-main">
        <div className="buyer-welcome">
          <h1>{t.welcome}, {buyerName || ''}!</h1>
          <h3>{t.dashboard}</h3>
          <p>{t.subtitle}</p>
          <p>{t.description}</p>

          {/* Dynamic real-time metrics */}
          <div className="dashboard-metrics-grid">
            <div className="dashboard-metric-item">
              <span>🥬 {t.availCount}</span>
              <strong>{summary.available_crops}</strong>
            </div>

            <div className="dashboard-metric-item">
              <span>📝 {t.reqCount}</span>
              <strong>{summary.active_requirements}</strong>
            </div>

            <div className="dashboard-metric-item">
              <span>💰 {t.offersCount}</span>
              <strong>{summary.sent_offers}</strong>
            </div>

            <div className="dashboard-metric-item">
              <span>📦 {t.ordersCount}</span>
              <strong>{summary.total_orders}</strong>
            </div>

            <div className="dashboard-metric-item">
              <span>💳 {t.spentCount}</span>
              <strong style={{ color: '#15803d' }}>
                ₹{Number(summary.total_spent).toLocaleString('en-IN')}
              </strong>
            </div>
          </div>
        </div>

        {/* The 5 approved section cards */}
        <div className="buyer-section-grid">
          {sections.map((section) => (
            <button
              className={`buyer-section-card ${section.color}`}
              key={section.color}
              onClick={section.action}
              disabled={!section.action}
            >
              <span>{section.icon}</span>
              <h3>
                {section.title}
                {section.badge && (
                  <span style={{ display: 'inline-block', background: '#e11d48', color: 'white', fontSize: '11px', padding: '2px 7px', borderRadius: '10px', marginLeft: '6px' }}>
                    {section.badge}
                  </span>
                )}
              </h3>
            </button>
          ))}
        </div>

        {/* Quick Tools */}
        <div className="dashboard-quick-tools">
          <h3>🚀 {isTamil ? 'வாங்குபவர் கருவிகள்' : 'Buyer Intelligence Tools'}</h3>
          <div className="quick-tools-grid">
            <button
              type="button"
              className="quick-tool-btn"
              onClick={() => setShowVoice(true)}
            >
              <span>🎙️</span>
              <strong>{t.voiceTitle}</strong>
              <p>{t.voiceDesc}</p>
            </button>

            <button
              type="button"
              className="quick-tool-btn"
              onClick={() => setShowForecast(true)}
            >
              <span>📈</span>
              <strong>{t.forecastTitle}</strong>
              <p>{t.forecastDesc}</p>
            </button>

            <button
              type="button"
              className="quick-tool-btn"
              onClick={() => setShowGroupDeals(true)}
            >
              <span>👥</span>
              <strong>{t.groupTitle}</strong>
              <p>{t.groupDesc}</p>
            </button>
          </div>
        </div>
      </main>

      {/* Feature Modals */}
      {showVoice && (
        <VoiceAssistantModal
          language={language}
          role="Buyer"
          onClose={() => setShowVoice(false)}
          onNavigate={(target) => {
            setShowVoice(false)
            if (target === 'browseCrops') onBrowseCrops()
            else if (target === 'postRequirement') onPostRequirement()
            else if (target === 'myBuyerOffers') onMyOffers()
            else if (target === 'buyerOrders') onOrders()
            else if (target === 'buyerNotifications') onNotifications()
          }}
        />
      )}

      {showForecast && (
        <PriceForecastModal
          language={language}
          onClose={() => setShowForecast(false)}
        />
      )}

      {showGroupDeals && (
        <GroupDealsModal
          language={language}
          role="Buyer"
          onClose={() => setShowGroupDeals(false)}
        />
      )}
      <AIChatWidget language={language} userRole="buyer" userName={buyerName} />
    </div>
  )
}

export default BuyerDashboard
