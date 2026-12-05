import React, { useState, useEffect } from 'react'
import { getPriceForecast } from './api'
import { SimpleMarketPriceCard } from './components/AgriUI'
import { TrendingUp, MapPin, AlertCircle, Search } from 'lucide-react'

const SUPPORTED_CROPS = [
  { key: 'tomato', en: 'Tomato', ta: 'தக்காளி' },
  { key: 'onion', en: 'Onion', ta: 'வெங்காயம்' },
  { key: 'potato', en: 'Potato', ta: 'உருளைக்கிழங்கு' },
  { key: 'paddy', en: 'Paddy / Rice', ta: 'நெல்' },
  { key: 'turmeric', en: 'Turmeric', ta: 'மஞ்சள்' },
  { key: 'banana', en: 'Banana', ta: 'வாழை' },
  { key: 'brinjal', en: 'Brinjal', ta: 'கத்தரிக்காய்' }
]

function PriceForecastPage({ language }) {
  const isTamil = language === 'ta'
  const [selectedCrop, setSelectedCrop] = useState('tomato')
  const [customQuery, setCustomQuery] = useState('')
  const [forecastData, setForecastData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadForecast = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await getPriceForecast(selectedCrop)
        setForecastData(res)
      } catch (err) {
        setError(err.message || (isTamil ? 'விலை தகவல்களைப் பெற முடியவில்லை.' : 'Failed to load market price data.'))
      } finally {
        setLoading(false)
      }
    }
    loadForecast()
  }, [selectedCrop])

  const handleCustomSearch = (e) => {
    e.preventDefault()
    if (customQuery.trim()) {
      setSelectedCrop(customQuery.trim())
    }
  }

  const d = forecastData?.data || {}

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Crop Selection & Search */}
      <div className="agri-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {SUPPORTED_CROPS.map((c) => {
            const active = selectedCrop.toLowerCase() === c.key
            return (
              <button
                key={c.key}
                type="button"
                onClick={() => {
                  setCustomQuery('')
                  setSelectedCrop(c.key)
                }}
                style={{
                  padding: '8px 16px',
                  borderRadius: '25px',
                  border: active ? '1.5px solid #294B2D' : '1.5px solid var(--agri-border-strong)',
                  background: active ? '#294B2D' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#294B2D',
                  fontWeight: 700,
                  fontSize: '13.5px',
                  cursor: 'pointer'
                }}
              >
                {isTamil ? c.ta : c.en}
              </button>
            )
          })}
        </div>

        <form onSubmit={handleCustomSearch} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={customQuery}
            onChange={(e) => setCustomQuery(e.target.value)}
            placeholder={isTamil ? 'வேறு பயிர் பெயரைத் தேடுங்கள் (எ.கா. தக்காளி, நெல்)...' : 'Search another crop name (e.g. tomato, paddy)...'}
            style={{ flex: '1 1 240px' }}
          />
          <button type="submit" className="agri-btn-primary">
            <Search size={15} />
            {isTamil ? 'விலை சரிபார்' : 'Check Market Price'}
          </button>
        </form>
      </div>

      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state">
          <p>{isTamil ? 'சந்தை விலை விவரங்கள் ஏற்றப்படுகின்றன...' : 'Loading market price records...'}</p>
        </div>
      ) : (
        <>
          <SimpleMarketPriceCard language={language} forecastData={forecastData} />

          {/* Selected Tamil Nadu Markets (crop prices only — no transport or delivery fees) */}
          {forecastData?.available && Array.isArray(d.markets) && d.markets.length > 0 && (
            <div className="agri-table-wrap">
              <table className="agri-table">
                <thead>
                  <tr>
                    <th>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={15} />
                        {isTamil ? 'தமிழ்நாடு சந்தை' : 'Tamil Nadu Market'}
                      </span>
                    </th>
                    <th>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <TrendingUp size={15} />
                        {isTamil ? 'சமீபத்திய விலை' : 'Reference Price'}
                      </span>
                    </th>
                    <th>{isTamil ? 'வரத்து நிலை' : 'Arrival Status'}</th>
                  </tr>
                </thead>
                <tbody>
                  {d.markets.map((m, i) => (
                    <tr key={i}>
                      <td>{m.market}</td>
                      <td><strong>₹{m.price} / kg</strong></td>
                      <td>{m.arrival || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default PriceForecastPage
