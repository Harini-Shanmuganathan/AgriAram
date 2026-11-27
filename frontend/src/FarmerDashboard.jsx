import React, { useState, useEffect } from 'react'
import './FarmerDashboard.css'
import { getFarmerSummary } from './api'
import Logo from './Logo'
import VoiceAssistantModal from './VoiceAssistantModal'
import PriceForecastModal from './PriceForecastModal'
import SellingAssistantModal from './SellingAssistantModal'
import GroupDealsModal from './GroupDealsModal'
import UnsoldRecoveryModal from './UnsoldRecoveryModal'
import AIChatWidget from './AIChatWidget'

function FarmerDashboard({
  language,
  farmerName,
  onLogout,
  onAddCrop,
  onMyCrops,
  onOffers,
  onRecommendations,
  onOrders,
  onNotifications,
  onVoiceNavigate
}) {
  const isTamil = language === 'ta'
  const [summary, setSummary] = useState({
    total_crops: 0,
    total_crop_kg: 0,
    active_offers: 0,
    total_orders: 0,
    total_earnings: 0,
    unread_notifications: 0
  })

  // Tool Modals
  const [showVoice, setShowVoice] = useState(false)
  const [showForecast, setShowForecast] = useState(false)
  const [showSellingAssistant, setShowSellingAssistant] = useState(false)
  const [showGroupDeals, setShowGroupDeals] = useState(false)
  const [showUnsoldRecovery, setShowUnsoldRecovery] = useState(false)

  const content = {
    ta: {
      welcome: 'வணக்கம்',
      subtitle: 'உங்கள் விவசாயக் கணக்கிற்கு வரவேற்கிறோம்!',
      addCrop: 'விளைபொருள் சேர்க்க',
      myCrops: 'எனது விளைபொருட்கள்',
      offers: 'வாங்குபவர் சலுகைகள்',
      recommendations: 'பரிந்துரைக்கப்பட்ட வாங்குபவர்கள்',
      orders: 'எனது ஆர்டர்கள்',
      notifications: 'அறிவிப்புகள்',
      logout: 'வெளியேறு',
      dashboard: 'விவசாயி முகப்பு',
      description: 'உங்கள் விவசாய விற்பனையை ஒரே இடத்தில் நேரலையாக நிர்வகிக்கவும்.',
      cropsCount: 'பதிவிட்ட பயிர்கள்',
      offersCount: 'செயலில் உள்ள சலுகைகள்',
      ordersCount: 'மொத்த ஆர்டர்கள்',
      earningsCount: 'நிகர விற்பனை வருவாய்',
      unreadCount: 'புதிய அறிவிப்புகள்',
      voiceTitle: 'தமிழ் குரல் உதவியாளர்',
      voiceDesc: 'குரல் மூலம் கட்டளையிட்டு பயிர் விலை அறியவும் அல்லது வழிசெலுத்தவும்',
      forecastTitle: 'எதிர்கால விலை கணிப்பு',
      forecastDesc: 'அடுத்த 7 முதல் 15 நாட்களுக்கான மண்டி விலை நிலவரம்',
      calcTitle: 'ஸ்மார்ட் விற்பனை வருவாய் கணக்கீடு',
      calcDesc: 'போக்குவரத்து மற்றும் பேக்கிங் செலவுகளைக் கழித்து நிகர லாபம் அறிதல்',
      groupTitle: 'விவசாயிகள் குழு விற்பனை',
      groupDesc: 'பயிர்களை ஒன்றிணைத்து பெரிய வாங்குபவர்களிடம் அதிக விலைக்கு விற்றல்',
      recoveryTitle: 'மீதமுள்ள பயிர்கள் மீட்பு',
      recoveryDesc: 'வீணாவதைத் தடுக்க உணவு பதப்படுத்தும் ஆலைகளுடன் நேரடி இணைப்பு'
    },
    en: {
      welcome: 'Welcome',
      subtitle: 'Welcome to your farmer account!',
      addCrop: 'Add Crop',
      myCrops: 'My Crops',
      offers: 'Buyer Offers',
      recommendations: 'Recommended Buyers',
      orders: 'My Orders',
      notifications: 'Notifications',
      logout: 'Logout',
      dashboard: 'Farmer Dashboard',
      description: 'Manage your farming sales and buyer connections in one place.',
      cropsCount: 'Listed Crops',
      offersCount: 'Active Offers',
      ordersCount: 'Total Orders',
      earningsCount: 'Total Net Earnings',
      unreadCount: 'Unread Notifications',
      voiceTitle: 'Tamil Voice Assistant',
      voiceDesc: 'Speak in Tamil or English to check mandi rates and navigate',
      forecastTitle: 'Future Price Forecasting',
      forecastDesc: 'Predict next 7 to 15 days market trends for Tamil Nadu mandis',
      calcTitle: 'Smart Selling Assistant',
      calcDesc: 'Calculate transport & packing expenses to maximize net profits',
      groupTitle: 'Group Selling Pool',
      groupDesc: 'Pool harvest quantities with other farmers for bulk pricing',
      recoveryTitle: 'Unsold Crop Recovery',
      recoveryDesc: 'Zero-waste connection to food processors and cold storages'
    }
  }

  const t = content[language] || content.en

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const data = await getFarmerSummary()
        if (data) setSummary(data)
      } catch (err) {
        console.warn('Dashboard summary error:', err)
      }
    }
    fetchSummary()
  }, [])

  const sections = [
    {
      icon: '🌾',
      title: t.addCrop,
      color: 'add-crop',
      action: onAddCrop
    },
    {
      icon: '🧺',
      title: t.myCrops,
      color: 'my-crops',
      action: onMyCrops,
      badge: summary.total_crops > 0 ? summary.total_crops : null
    },
    {
      icon: '💰',
      title: t.offers,
      color: 'offers',
      action: onOffers,
      badge: summary.active_offers > 0 ? summary.active_offers : null
    },
    {
      icon: '🤝',
      title: t.recommendations,
      color: 'recommendations',
      action: onRecommendations
    },
    {
      icon: '📦',
      title: t.orders,
      color: 'orders',
      action: onOrders,
      badge: summary.total_orders > 0 ? summary.total_orders : null
    },
    {
      icon: '🔔',
      title: t.notifications,
      color: 'notifications',
      action: onNotifications,
      badge: summary.unread_notifications > 0 ? summary.unread_notifications : null
    }
  ]

  return (
    <div className="farmer-dashboard">
      <header className="farmer-header">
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

      <main className="farmer-main">
        <div className="farmer-welcome">
          <h1>{t.welcome}, {farmerName || ''}!</h1>
          <h3>{t.dashboard}</h3>
          <p>{t.subtitle}</p>
          <p>{t.description}</p>

          {/* Dynamic real-time metrics */}
          <div className="dashboard-metrics-grid">
            <div className="dashboard-metric-item">
              <span>🌾 {t.cropsCount}</span>
              <strong>{summary.total_crops}</strong>
            </div>

            <div className="dashboard-metric-item">
              <span>💰 {t.offersCount}</span>
              <strong style={{ color: summary.active_offers > 0 ? '#16a34a' : '#245c35' }}>
                {summary.active_offers}
              </strong>
            </div>

            <div className="dashboard-metric-item">
              <span>📦 {t.ordersCount}</span>
              <strong>{summary.total_orders}</strong>
            </div>

            <div className="dashboard-metric-item">
              <span>💵 {t.earningsCount}</span>
              <strong style={{ color: '#15803d' }}>
                ₹{Number(summary.total_earnings).toLocaleString('en-IN')}
              </strong>
            </div>

            <div className="dashboard-metric-item">
              <span>🔔 {t.unreadCount}</span>
              <strong style={{ color: summary.unread_notifications > 0 ? '#e11d48' : '#245c35' }}>
                {summary.unread_notifications}
              </strong>
            </div>
          </div>
        </div>

        {/* The 6 approved main section cards */}
        <div className="farmer-section-grid">
          {sections.map((section) => (
            <button
              className={`farmer-section-card ${section.color}`}
              key={section.color}
              onClick={section.action}
              disabled={!section.action}
            >
              <span>{section.icon}</span>
              <h3>
                {section.title}
                {section.badge && (
                  <span className="card-badge">{section.badge}</span>
                )}
              </h3>
            </button>
          ))}
        </div>

        {/* Smart Farmer Decision Tools Bar */}
        <div className="dashboard-quick-tools">
          <h3>🚀 {isTamil ? 'ஸ்மார்ட் விவசாய முடிவெடுக்கும் கருவிகள்' : 'Smart Farmer Decision Intelligence Tools'}</h3>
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
              onClick={() => setShowSellingAssistant(true)}
            >
              <span>🧮</span>
              <strong>{t.calcTitle}</strong>
              <p>{t.calcDesc}</p>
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

            <button
              type="button"
              className="quick-tool-btn"
              onClick={() => setShowUnsoldRecovery(true)}
            >
              <span>🛡️</span>
              <strong>{t.recoveryTitle}</strong>
              <p>{t.recoveryDesc}</p>
            </button>
          </div>
        </div>
      </main>

      {/* Feature Modals */}
      {showVoice && (
        <VoiceAssistantModal
          language={language}
          role="Farmer"
          onClose={() => setShowVoice(false)}
          onNavigate={(target) => {
            setShowVoice(false)
            if (target === 'addCrop') onAddCrop()
            else if (target === 'myCrops') onMyCrops()
            else if (target === 'buyerOffers') onOffers()
            else if (target === 'recommendedBuyers') onRecommendations()
            else if (target === 'myOrders') onOrders()
            else if (target === 'notifications') onNotifications()
            else if (target === 'forecast') setShowForecast(true)
          }}
        />
      )}

      {showForecast && (
        <PriceForecastModal
          language={language}
          onClose={() => setShowForecast(false)}
        />
      )}

      {showSellingAssistant && (
        <SellingAssistantModal
          language={language}
          onClose={() => setShowSellingAssistant(false)}
        />
      )}

      {showGroupDeals && (
        <GroupDealsModal
          language={language}
          role="Farmer"
          onClose={() => setShowGroupDeals(false)}
        />
      )}

      {showUnsoldRecovery && (
        <UnsoldRecoveryModal
          language={language}
          onClose={() => setShowUnsoldRecovery(false)}
        />
      )}
      <AIChatWidget language={language} userRole="farmer" userName={farmerName} />
    </div>
  )
}

export default FarmerDashboard
