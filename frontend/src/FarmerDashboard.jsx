import React, { useState, useEffect } from 'react'
import './FarmerDashboard.css'
import { getPriceForecast } from './api'
import {
  Sprout,
  Package,
  Search,
  ShoppingBag,
  TrendingUp,
  History,
  ArrowRight,
  Calendar
} from 'lucide-react'

function FarmerDashboard({
  language,
  farmerName,
  onAddCrop,
  onMyCrops,
  onFindBuyers,
  onPriceForecast,
  onOrders,
  onSalesHistory
}) {
  const isTamil = language === 'ta'
  const [marketPreview, setMarketPreview] = useState([])

  useEffect(() => {
    let active = true
    getPriceForecast('')
      .then((res) => {
        if (active && res?.prices && Array.isArray(res.prices)) {
          setMarketPreview(res.prices.slice(0, 4))
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const activities = [
    {
      id: 'addCrop',
      icon: Sprout,
      title: isTamil ? 'பயிர் சேர்க்க' : 'Add Crop',
      desc: isTamil
        ? 'பயிர் விவரம், பண்ணை முகவரி மற்றும் படத்துடன் விற்பனைக்குப் பதிவிடுங்கள்.'
        : 'List your harvest with farm pickup address, crop photo check, and price.',
      accent: '#2E7D32',
      action: onAddCrop
    },
    {
      id: 'myCrops',
      icon: Package,
      title: isTamil ? 'எனது பயிர்கள்' : 'My Crops',
      desc: isTamil
        ? 'நீங்கள் பதிவிட்ட பயிர்கள், மீதமுள்ள அளவு மற்றும் விற்பனைப் பரிந்துரைகளை நிர்வகிக்கவும்.'
        : 'Manage your listed crops, remaining stock, and built-in recovery suggestions.',
      accent: '#2E7D32',
      action: onMyCrops
    },
    {
      id: 'findBuyers',
      icon: Search,
      title: isTamil ? 'வாங்குபவர்களைத் தேடு' : 'Find Buyers',
      desc: isTamil
        ? 'உங்கள் பயிருக்குப் பொருந்தும் அருகிலுள்ள வாங்குபவர்களைக் கண்டறிந்து சலுகை அனுப்புங்கள்.'
        : 'Discover nearby buyers seeking your crop, review arrangements, and send offers.',
      accent: '#2E7D32',
      action: onFindBuyers
    },
    {
      id: 'priceForecast',
      icon: TrendingUp,
      title: isTamil ? 'விலை முன்னறிவிப்பு' : 'Price Forecast',
      desc: isTamil
        ? 'நேற்று, இன்று மற்றும் நாளைய சந்தை விலை நிலவரத்தை எளிய முறையில் பார்க்கவும்.'
        : 'Check yesterday, today, and tomorrow estimated market prices simply.',
      accent: '#2E7D32',
      action: onPriceForecast
    },
    {
      id: 'myOrders',
      icon: ShoppingBag,
      title: isTamil ? 'எனது ஆர்டர்கள்' : 'My Orders',
      desc: isTamil
        ? 'புதிய ஆர்டர்களை ஏற்று, தயார் நிலை, ஒப்படைப்பு மற்றும் கட்டண நிலையைப் பின்தொடரவும்.'
        : 'Accept buyer orders, update pickup readiness, confirm handover, and track payments.',
      accent: '#2E7D32',
      action: onOrders
    },
    {
      id: 'salesHistory',
      icon: History,
      title: isTamil ? 'விற்பனை வரலாறு' : 'Sales History',
      desc: isTamil
        ? 'நிறைவடைந்த அனைத்து விற்பனைகள் மற்றும் நீங்கள் பெற்ற மொத்த வருமானத்தைப் பார்க்கவும்.'
        : 'Review all completed crop sales, buyer details, and verified earnings history.',
      accent: '#2E7D32',
      action: onSalesHistory
    }
  ]

  return (
    <div className="fd-root">
      {/* Clean Welcome Greeting (Large Banner Removed) */}
      <section className="fd-welcome-card">
        <div className="fd-welcome-top">
          <div>
            <h1 className="fd-welcome-title">
              {isTamil
                ? `வணக்கம்${farmerName ? `, ${farmerName}` : ''}!`
                : `Welcome${farmerName ? `, ${farmerName}` : ''}!`}
            </h1>
            <p className="fd-welcome-subtitle">
              {isTamil
                ? 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்? கீழே உள்ள 6 எளிய பிரிவுகளில் ஒன்றைத் தேர்ந்தெடுக்கவும்.'
                : 'What would you like to do today? Choose one of your six farm and selling workspaces below.'}
            </p>
          </div>
        </div>
      </section>

      {/* Market Preview Strip */}
      {marketPreview.length > 0 && (
        <section className="fd-market-strip">
          <div className="fd-market-strip-head">
            <div className="fd-market-strip-title">
              <TrendingUp size={18} color="#2E7D32" />
              <span>{isTamil ? 'இன்றைய சந்தை விலை நிலவரம் (குறிப்பு)' : "Today's Reference Market Prices"}</span>
            </div>
            <button type="button" className="fd-market-more-btn" onClick={onPriceForecast}>
              {isTamil ? 'விலை விவரம் பார்க்க' : 'View Price Forecast'}
              <ArrowRight size={14} />
            </button>
          </div>
          <div className="fd-market-chips">
            {marketPreview.map((item) => (
              <button
                key={item.crop_key}
                type="button"
                className="fd-market-chip"
                onClick={onPriceForecast}
              >
                <span className="fd-market-crop">
                  {isTamil ? item.tamil_name : item.crop_name}
                </span>
                <strong className="fd-market-price">₹{item.current_price}/kg</strong>
                <span className="fd-market-meta">
                  <Calendar size={11} /> {item.price_date} • {item.top_market?.split('(')[0]?.trim()}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Strictly 6 Main Activities */}
      <div className="fd-section-header">
        <h2>{isTamil ? 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?' : 'What would you like to do today?'}</h2>
        <span>
          {isTamil
            ? 'எளிய 6 பிரிவுகளில் உங்கள் பயிர் விற்பனையை நிர்வகிக்கவும்'
            : 'Six clear workspaces for your crops, prices, buyers, and orders'}
        </span>
      </div>

      <div className="fd-primary-grid">
        {activities.map((item) => {
          const IconComponent = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className="fd-action-card"
              style={{ borderTop: `3px solid ${item.accent}` }}
              onClick={item.action}
            >
              <div className="fd-action-card-top">
                <div className="fd-action-icon">
                  <IconComponent size={22} />
                </div>
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <span className="fd-action-link">
                {isTamil ? 'திறக்கவும்' : 'Open'} <ArrowRight size={15} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default FarmerDashboard
