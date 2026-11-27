import React, { useState, useEffect } from 'react'
import './RecommendedBuyers.css'
import { getRecommendedBuyers, makeOffer } from './api'

function RecommendedBuyers({ language, onBack }) {
  const isTamil = language === 'ta'
  const [buyersList, setBuyersList] = useState([])
  const [loading, setLoading] = useState(false)
  const [sendingId, setSendingId] = useState(null)

  const t = {
    title: isTamil ? 'பரிந்துரைக்கப்பட்ட வாங்குபவர்கள்' : 'Recommended Buyers',
    back: isTamil ? 'முகப்புக்குத் திரும்பு' : 'Back to Dashboard',
    subtitle: isTamil
      ? 'உங்கள் விளைபொருளுக்கு ஏற்ற வாங்குபவர்களைக் கண்டறியுங்கள்.'
      : 'Find suitable buyers for your crops ranked by estimated net profit.',
    crop: isTamil ? 'பயிர்' : 'Crop',
    quantity: isTamil ? 'தேவையான அளவு' : 'Required Quantity',
    price: isTamil ? 'ஒரு கிலோ விலை' : 'Price per kg',
    distance: isTamil ? 'தூரம்' : 'Distance',
    transport: isTamil ? 'போக்குவரத்து செலவு' : 'Transport Expense',
    other: isTamil ? 'மற்ற செலவுகள்' : 'Other Expenses',
    net: isTamil
      ? 'மதிப்பிடப்பட்ட நிகர விற்பனை வருவாய்'
      : 'Estimated Net Selling Return',
    reason: isTamil ? 'ஏன் பரிந்துரைக்கப்படுகிறார்?' : 'Why recommended?',
    best: isTamil ? 'சிறந்த தேர்வு' : 'Best Match',
    sendOffer: isTamil ? '🤝 சலுகை அனுப்பு' : '🤝 Send Offer',
    offerSent: isTamil ? '✓ சலுகை அனுப்பப்பட்டது' : '✓ Offer Sent',
    note: isTamil
      ? 'உங்கள் விளைபொருட்களின் இருப்பிடத்திலிருந்து உண்மையான தூரம் மற்றும் போக்குவரத்து செலவைக் கணக்கிட்டு தரவரிசைப்படுத்தப்பட்டுள்ளது.'
      : 'Ranked based on real road distance and estimated rural transport logistics.',
    loadingText: isTamil ? 'பரிந்துரைகள் கணக்கிடப்படுகின்றன...' : 'Matching suitable buyers...'
  }

  useEffect(() => {
    const fetchBuyers = async () => {
      setLoading(true)
      try {
        const data = await getRecommendedBuyers()
        if (Array.isArray(data) && data.length > 0) {
          setBuyersList(data)
        }
      } catch (err) {
        console.warn('API error, using default sample recommendations:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchBuyers()
  }, [])

  const handleSendOffer = async (buyer) => {
    setSendingId(buyer.id)
    try {
      await makeOffer({
        buyer_id: buyer.buyerId || 2,
        offered_price: buyer.price,
        quantity: buyer.quantity,
        transport_cost: buyer.transport,
        other_cost: buyer.other,
        message: `Direct proposal from recommended matching for ${buyer.crop}`
      })
      alert(
        isTamil
          ? `${buyer.name}-க்கு சலுகை வெற்றிகரமாக அனுப்பப்பட்டது!`
          : `Offer successfully sent to ${buyer.name}!`
      )
    } catch (err) {
      alert(err.message || 'Failed to send offer.')
    } finally {
      setSendingId(null)
    }
  }

  return (
    <div className="recommended-buyers-page">
      <div className="recommended-buyers-container">
        <button className="recommended-back-button" onClick={onBack}>
          ← {t.back}
        </button>

        <h1>🤝 {t.title}</h1>
        <p className="recommended-subtitle">{t.subtitle}</p>

        <div className="recommendation-note">
          💡 {t.note}
        </div>

        {loading ? (
          <p>{t.loadingText}</p>
        ) : buyersList.length === 0 ? (
          <p>{isTamil ? 'பொருத்தமான வாங்குபவர்கள் கிடைக்கவில்லை.' : 'No matching buyers found.'}</p>
        ) : (
          <div className="recommended-buyers-grid">
            {buyersList.map((buyer, index) => (
              <div className="recommended-buyer-card" key={buyer.id}>
                <div className="recommended-card-header">
                  <h2>{buyer.name}</h2>
                  {index === 0 && (
                    <span className="best-match-label">
                      ⭐ {t.best}
                    </span>
                  )}
                </div>

                <p className="buyer-location">
                  📍 {buyer.location} · {buyer.distance} km
                </p>

                <div className="recommended-buyer-details">
                  <p>🌾 <strong>{t.crop}:</strong> {buyer.crop}</p>
                  <p>⚖️ <strong>{t.quantity}:</strong> {buyer.quantity} kg</p>
                  <p>💰 <strong>{t.price}:</strong> ₹{buyer.price}</p>
                  <p>🚚 <strong>{t.transport}:</strong> ₹{buyer.transport}</p>
                  <p>📦 <strong>{t.other}:</strong> ₹{buyer.other}</p>
                </div>

                <div className="recommended-return">
                  <span>{t.net}</span>
                  <h3>₹{buyer.netReturn.toLocaleString('en-IN')}</h3>
                </div>

                <div className="recommendation-reason">
                  <strong>{t.reason}</strong>
                  <p>{isTamil ? buyer.reason_ta || buyer.reason : buyer.reason_en || buyer.reason}</p>
                </div>

                <button
                  type="button"
                  className="recommended-back-button"
                  style={{ width: '100%', marginTop: '16px', background: '#247332', color: 'white', textAlign: 'center' }}
                  disabled={sendingId === buyer.id}
                  onClick={() => handleSendOffer(buyer)}
                >
                  {sendingId === buyer.id ? (isTamil ? 'அனுப்பப்படுகிறது...' : 'Sending...') : t.sendOffer}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default RecommendedBuyers
