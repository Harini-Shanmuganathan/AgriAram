import React, { useState, useEffect } from 'react'
import { getPriceForecast } from './api'

function PriceForecastModal({ language, onClose }) {
  const isTamil = language === 'ta'
  const [selectedCrop, setSelectedCrop] = useState('tomato')
  const [forecastData, setForecastData] = useState(null)
  const [loading, setLoading] = useState(false)

  const crops = [
    { key: 'tomato', name: 'Tomato', nameTa: 'தக்காளி', icon: '🍅' },
    { key: 'onion', name: 'Onion', nameTa: 'வெங்காயம்', icon: '🧅' },
    { key: 'potato', name: 'Potato', nameTa: 'உருளைக்கிழங்கு', icon: '🥔' },
    { key: 'paddy', name: 'Paddy / Rice', nameTa: 'நெல்', icon: '🌾' },
    { key: 'turmeric', name: 'Turmeric', nameTa: 'மஞ்சள்', icon: '🌿' },
    { key: 'banana', name: 'Banana', nameTa: 'வாழைப்பழம்', icon: '🍌' },
    { key: 'brinjal', name: 'Brinjal', nameTa: 'கத்தரிக்காய்', icon: '🍆' }
  ]

  useEffect(() => {
    const fetchForecast = async () => {
      setLoading(true)
      try {
        const data = await getPriceForecast(selectedCrop)
        setForecastData(data)
      } catch (err) {
        console.warn('Forecast API error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchForecast()
  }, [selectedCrop])

  const d = forecastData?.data || {}

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '15px' }}>
      <div style={{ background: 'white', borderRadius: '16px', maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5eee2', paddingBottom: '14px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ color: '#245c35', margin: 0, fontSize: '22px' }}>
              📈 {isTamil ? 'எதிர்கால விலை கணிப்பு & மண்டி நிலவரம்' : 'Future Price Forecasting & Mandi Trends'}
            </h2>
            <small style={{ color: '#666' }}>
              {isTamil ? 'தமிழ்நாடு வேளாண் சந்தை நேரலை விவரங்கள்' : 'Tamil Nadu Agricultural Mandi Intelligence'}
            </small>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#666' }}
          >
            ✕
          </button>
        </div>

        {/* Crop Selector Tabs */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '18px' }}>
          {crops.map(c => (
            <button
              key={c.key}
              type="button"
              onClick={() => setSelectedCrop(c.key)}
              style={{
                padding: '8px 14px',
                borderRadius: '20px',
                border: 'none',
                background: selectedCrop === c.key ? '#245c35' : '#f0f7ed',
                color: selectedCrop === c.key ? 'white' : '#245c35',
                fontWeight: 'bold',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                fontSize: '13px'
              }}
            >
              {c.icon} {isTamil ? c.nameTa : c.name}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '30px' }}>⏳ {isTamil ? 'விலை விவரங்கள் கணிக்கப்படுகின்றன...' : 'Loading market forecasts...'}</p>
        ) : d.current_price ? (
          <div>
            {/* Main Price Card */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', background: '#f4fbf3', padding: '18px', borderRadius: '12px', border: '1px solid #cce8ce', textAlign: 'center' }}>
              <div>
                <span style={{ fontSize: '13px', color: '#555' }}>
                  {isTamil ? 'இன்றைய விலை' : 'Current Price'}
                </span>
                <strong style={{ fontSize: '24px', color: '#245c35', display: 'block', marginTop: '4px' }}>
                  ₹{d.current_price}/kg
                </strong>
              </div>

              <div>
                <span style={{ fontSize: '13px', color: '#555' }}>
                  {isTamil ? '7 நாள் கணிப்பு' : '7-Day Forecast'}
                </span>
                <strong style={{ fontSize: '24px', color: '#16a34a', display: 'block', marginTop: '4px' }}>
                  ₹{d.forecast_7d}/kg
                </strong>
                <small style={{ color: '#16a34a', fontWeight: 'bold' }}>{d.trend_symbol} {isTamil ? d.trend_tamil : d.trend}</small>
              </div>

              <div>
                <span style={{ fontSize: '13px', color: '#555' }}>
                  {isTamil ? '15 நாள் கணிப்பு' : '15-Day Forecast'}
                </span>
                <strong style={{ fontSize: '24px', color: '#0284c7', display: 'block', marginTop: '4px' }}>
                  ₹{d.forecast_15d}/kg
                </strong>
              </div>
            </div>

            {/* AI Recommendation Alert */}
            <div style={{ background: '#fffbeb', borderLeft: '5px solid #f59e0b', padding: '16px', borderRadius: '8px', margin: '18px 0' }}>
              <strong style={{ color: '#b45309', display: 'block', marginBottom: '4px' }}>
                💡 {isTamil ? 'AI விற்பனை வழிகாட்டி' : 'AI Selling Advice'}
              </strong>
              <p style={{ margin: 0, color: '#92400e', fontSize: '14px', lineHeight: '1.5' }}>
                {isTamil ? d.recommendation_tamil : d.recommendation}
              </p>
            </div>

            {/* Mandi Rates Table */}
            {d.markets && (
              <div style={{ marginTop: '18px' }}>
                <h4 style={{ color: '#245c35', margin: '0 0 10px' }}>
                  📍 {isTamil ? 'தமிழ்நாடு முக்கிய சந்தைகள் நிலவரம்' : 'Tamil Nadu Mandi Rates'}
                </h4>
                <div style={{ border: '1px solid #e5eee2', borderRadius: '10px', overflow: 'hidden' }}>
                  {d.markets.map((m, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        background: idx % 2 === 0 ? 'white' : '#f9fcf8',
                        borderBottom: idx === d.markets.length - 1 ? 'none' : '1px solid #e5eee2',
                        fontSize: '14px'
                      }}
                    >
                      <span style={{ fontWeight: '600', color: '#333' }}>{m.market}</span>
                      <span style={{ fontWeight: 'bold', color: '#245c35' }}>₹{m.price} / kg</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          style={{ width: '100%', marginTop: '22px', padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          {isTamil ? 'சரி' : 'Close'}
        </button>
      </div>
    </div>
  )
}

export default PriceForecastModal
