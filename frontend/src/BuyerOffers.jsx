import React, { useState, useEffect } from 'react'
import './BuyerOffers.css'
import { getFarmerOffers, updateOfferStatus } from './api'

function BuyerOffers({ language, onBack }) {
  const isTamil = language === 'ta'
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(false)

  const t = {
    title: isTamil ? 'வாங்குபவர்களின் சலுகைகள்' : 'Buyer Offers',
    back: isTamil ? 'முகப்புக்குத் திரும்பு' : 'Back to Dashboard',
    buyer: isTamil ? 'வாங்குபவர்' : 'Buyer',
    crop: isTamil ? 'பயிர்' : 'Crop',
    quantity: isTamil ? 'அளவு' : 'Quantity',
    price: isTamil ? 'ஒரு கிலோ விலை' : 'Price per kg',
    transport: isTamil ? 'போக்குவரத்து செலவு' : 'Transport Expense',
    other: isTamil ? 'மற்ற செலவுகள்' : 'Other Expenses',
    gross: isTamil ? 'மொத்த தொகை' : 'Gross Amount',
    net: isTamil ? 'மதிப்பிடப்பட்ட நிகர விற்பனை வருவாய்' : 'Estimated Net Selling Return',
    accept: isTamil ? 'ஏற்கவும்' : 'Accept',
    reject: isTamil ? 'நிராகரிக்கவும்' : 'Reject',
    pending: isTamil ? 'நிலுவையில் உள்ளது' : 'Pending',
    accepted: isTamil ? 'ஏற்கப்பட்டது' : 'Accepted',
    rejected: isTamil ? 'நிராகரிக்கப்பட்டது' : 'Rejected',
    empty: isTamil ? 'சலுகைகள் எதுவும் இல்லை.' : 'No offers available right now.',
    note: isTamil
      ? 'குறைந்த விலை இருந்தாலும், செலவுகள் குறைவாக இருந்தால் அதிக வருவாய் கிடைக்கலாம்.'
      : 'A lower price can still give you a better return when expenses are lower.',
    loadingText: isTamil ? 'சலுகைகள் ஏற்றப்படுகிறது...' : 'Loading offers...'
  }

  const defaultSampleOffers = [
    {
      id: 1,
      buyer: 'Ramesh Traders',
      crop: 'Tomato',
      quantity: 500,
      price: 30,
      transport: 2000,
      other: 500,
      status: 'Pending'
    },
    {
      id: 2,
      buyer: 'Fresh Market',
      crop: 'Tomato',
      quantity: 500,
      price: 29,
      transport: 500,
      other: 300,
      status: 'Pending'
    },
    {
      id: 3,
      buyer: 'Green Foods',
      crop: 'Tomato',
      quantity: 500,
      price: 28,
      transport: 1000,
      other: 200,
      status: 'Pending'
    }
  ]

  useEffect(() => {
    const fetchOffers = async () => {
      setLoading(true)
      try {
        const data = await getFarmerOffers()
        if (Array.isArray(data) && data.length > 0) {
          setOffers(data)
        } else {
          setOffers(defaultSampleOffers)
        }
      } catch (err) {
        console.warn('API error, using sample offers:', err)
        setOffers(defaultSampleOffers)
      } finally {
        setLoading(false)
      }
    }
    fetchOffers()
  }, [])

  const updateStatus = async (id, newStatus) => {
    try {
      await updateOfferStatus(id, newStatus)
      alert(
        newStatus === 'Accepted'
          ? (isTamil ? 'சலுகை ஏற்கப்பட்டது! ஆர்டர் உருவாக்கப்பட்டுள்ளது.' : 'Offer accepted! Order has been generated.')
          : (isTamil ? 'சலுகை நிராகரிக்கப்பட்டது.' : 'Offer rejected.')
      )
    } catch (err) {
      console.warn('API error:', err)
    }

    setOffers(previous =>
      previous.map(offer =>
        offer.id === id ? { ...offer, status: newStatus } : offer
      )
    )
  }

  const getStatus = (status) => {
    if (status === 'Accepted') return t.accepted
    if (status === 'Rejected') return t.rejected
    return t.pending
  }

  return (
    <div className="buyer-offers-page">
      <div className="buyer-offers-container">
        <button className="offers-back-button" onClick={onBack}>
          ← {t.back}
        </button>

        <h1>🤝 {t.title}</h1>

        <p className="offers-note">💡 {t.note}</p>

        {loading ? (
          <p>{t.loadingText}</p>
        ) : offers.length === 0 ? (
          <p>{t.empty}</p>
        ) : (
          <div className="offers-grid">
            {offers.map(offer => {
              const gross = offer.quantity * offer.price
              const net = gross - (offer.transport || 0) - (offer.other || 0)

              return (
                <div className="offer-card" key={offer.id}>
                  <div className="offer-card-header">
                    <h2>{offer.buyer}</h2>
                    <span className={`offer-status ${offer.status.toLowerCase()}`}>
                      {getStatus(offer.status)}
                    </span>
                  </div>

                  <div className="offer-details">
                    <p>🌾 <strong>{t.crop}:</strong> {offer.crop}</p>
                    <p>⚖️ <strong>{t.quantity}:</strong> {offer.quantity} kg</p>
                    <p>💰 <strong>{t.price}:</strong> ₹{offer.price}</p>
                    <p>🚚 <strong>{t.transport}:</strong> ₹{offer.transport || 0}</p>
                    <p>📦 <strong>{t.other}:</strong> ₹{offer.other || 0}</p>
                  </div>

                  <div className="offer-calculation">
                    <p>{t.gross}: ₹{gross.toLocaleString('en-IN')}</p>
                    <h3>
                      {t.net}: ₹{net.toLocaleString('en-IN')}
                    </h3>
                  </div>

                  {offer.status === 'Pending' && (
                    <div className="offer-actions">
                      <button
                        className="accept-offer-button"
                        onClick={() => updateStatus(offer.id, 'Accepted')}
                      >
                        ✓ {t.accept}
                      </button>

                      <button
                        className="reject-offer-button"
                        onClick={() => updateStatus(offer.id, 'Rejected')}
                      >
                        ✕ {t.reject}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default BuyerOffers
