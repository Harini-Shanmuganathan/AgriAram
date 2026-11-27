import React, { useState, useEffect } from 'react'
import './MyBuyerOffers.css'
import Logo from './Logo'
import { getMyRequirements, getBuyerOffers, deleteRequirement } from './api'

function MyBuyerOffers({ requirements: initialRequirements = [], language, onBack, onDelete }) {
  const [requirementsList, setRequirementsList] = useState(initialRequirements)
  const [sentOffers, setSentOffers] = useState([])
  const [activeTab, setActiveTab] = useState('requirements') // 'requirements' or 'sentOffers'
  const [loading, setLoading] = useState(false)

  const content = {
    ta: {
      title: 'எனது தேவைகள் & சலுகைகள்',
      subtitle: 'நீங்கள் பதிவு செய்த தேவைகள் மற்றும் அனுப்பிய விலை சலுகைகள்',
      back: 'பின்செல்',
      reqTab: 'பதிவு செய்த தேவைகள்',
      offersTab: 'அனுப்பிய சலுகைகள்',
      crop: 'விளைபொருள்',
      quantity: 'தேவையான அளவு',
      price: 'எதிர்பார்க்கும் விலை',
      location: 'விநியோக இடம்',
      date: 'பதிவு செய்த தேதி',
      delete: 'நீக்கு',
      empty: 'நீங்கள் இன்னும் எந்தத் தேவையையும் பதிவு செய்யவில்லை.',
      emptySub: 'புதிய தேவையைப் பதிவு செய்ததும் இங்கே காணலாம்.',
      confirm: 'இந்தத் தேவையை நீக்க விரும்புகிறீர்களா?',
      farmer: 'விவசாயி / பண்ணை',
      offeredPrice: 'வழங்கிய விலை',
      status: 'சலுகை நிலை'
    },
    en: {
      title: 'My Requirements & Offers',
      subtitle: 'Crop requirements and price offers submitted by you',
      back: 'Back',
      reqTab: 'Posted Requirements',
      offersTab: 'Sent Offers',
      crop: 'Crop',
      quantity: 'Quantity',
      price: 'Expected Price',
      location: 'Delivery Location',
      date: 'Submitted Date',
      delete: 'Delete',
      empty: 'You have not submitted any requirements yet.',
      emptySub: 'Your submitted requirements will appear here.',
      confirm: 'Do you want to delete this requirement?',
      farmer: 'Farmer / Farm',
      offeredPrice: 'Offered Price',
      status: 'Offer Status'
    }
  }

  const t = content[language] || content.en

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [reqs, offers] = await Promise.all([
          getMyRequirements().catch(() => []),
          getBuyerOffers().catch(() => [])
        ])

        if (Array.isArray(reqs) && reqs.length > 0) {
          setRequirementsList(reqs)
        } else if (initialRequirements && initialRequirements.length > 0) {
          setRequirementsList(initialRequirements)
        }

        if (Array.isArray(offers)) {
          setSentOffers(offers)
        }
      } catch (err) {
        console.warn('API error:', err)
        if (initialRequirements) setRequirementsList(initialRequirements)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleDelete = async (id) => {
    if (window.confirm(t.confirm)) {
      try {
        await deleteRequirement(id)
      } catch (err) {
        console.warn('API delete error:', err)
      }
      setRequirementsList(prev => prev.filter(r => r.id !== id))
      if (onDelete) onDelete(id)
    }
  }

  return (
    <div className="my-buyer-offers-page">
      <header className="my-buyer-offers-header">
        <Logo variant="dark" size="sm" />
        <button onClick={onBack}>{t.back}</button>
      </header>

      <main className="my-buyer-offers-main">
        <div className="my-buyer-offers-welcome">
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>

          <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
            <button
              type="button"
              onClick={() => setActiveTab('requirements')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'requirements' ? '#245c35' : '#e5f1e3',
                color: activeTab === 'requirements' ? 'white' : '#245c35',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              📋 {t.reqTab} ({requirementsList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sentOffers')}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'sentOffers' ? '#245c35' : '#e5f1e3',
                color: activeTab === 'sentOffers' ? 'white' : '#245c35',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              🤝 {t.offersTab} ({sentOffers.length})
            </button>
          </div>
        </div>

        {activeTab === 'requirements' ? (
          requirementsList.length === 0 ? (
            <div className="my-buyer-offers-empty">
              <span>📋</span>
              <h3>{t.empty}</h3>
              <p>{t.emptySub}</p>
            </div>
          ) : (
            <div className="my-buyer-offers-grid">
              {requirementsList.map((requirement) => (
                <div className="my-buyer-offer-card" key={requirement.id}>
                  <div className="my-buyer-offer-top">
                    <span className="my-buyer-offer-status">
                      {requirement.status === 'Active'
                        ? (language === 'ta' ? 'செயலில் உள்ளது' : 'Active')
                        : requirement.status}
                    </span>
                    <span className="my-buyer-offer-icon">🌾</span>
                  </div>

                  <h2>{requirement.cropName}</h2>

                  <div className="my-buyer-offer-details">
                    <div>
                      <span>{t.quantity}</span>
                      <strong>{requirement.quantity} kg</strong>
                    </div>

                    <div>
                      <span>{t.price}</span>
                      <strong>₹{requirement.expectedPrice} / kg</strong>
                    </div>

                    <div className="my-buyer-offer-location">
                      <span>{t.location}</span>
                      <strong>📍 {requirement.location}</strong>
                    </div>
                  </div>

                  <p className="my-buyer-offer-date">
                    {t.date}: {
                      requirement.createdAt
                        ? new Date(requirement.createdAt).toLocaleDateString(
                            language === 'ta' ? 'ta-IN' : 'en-IN'
                          )
                        : '-'
                    }
                  </p>

                  <button
                    className="my-buyer-offer-delete"
                    onClick={() => handleDelete(requirement.id)}
                  >
                    {t.delete}
                  </button>
                </div>
              ))}
            </div>
          )
        ) : (
          sentOffers.length === 0 ? (
            <div className="my-buyer-offers-empty">
              <span>🤝</span>
              <h3>{language === 'ta' ? 'அனுப்பிய சலுகைகள் எதுவும் இல்லை.' : 'No sent offers available.'}</h3>
            </div>
          ) : (
            <div className="my-buyer-offers-grid">
              {sentOffers.map(offer => (
                <div className="my-buyer-offer-card" key={offer.id}>
                  <div className="my-buyer-offer-top">
                    <span className="my-buyer-offer-status" style={{ background: offer.status === 'Accepted' ? '#dcfce7' : '#fef3c7', color: '#166534' }}>
                      {offer.status}
                    </span>
                    <span className="my-buyer-offer-icon">💰</span>
                  </div>

                  <h2>{offer.crop}</h2>
                  <p style={{ margin: '4px 0 12px', fontSize: '13px', color: '#166534', fontWeight: 'bold' }}>
                    👨‍🌾 {t.farmer}: {offer.seller}
                  </p>

                  <div className="my-buyer-offer-details">
                    <div>
                      <span>{t.quantity}</span>
                      <strong>{offer.quantity} kg</strong>
                    </div>

                    <div>
                      <span>{t.offeredPrice}</span>
                      <strong>₹{offer.price} / kg</strong>
                    </div>

                    <div className="my-buyer-offer-location">
                      <span>{language === 'ta' ? 'மொத்த தொகை' : 'Gross Total'}</span>
                      <strong>₹{Number(offer.gross).toLocaleString('en-IN')}</strong>
                    </div>
                  </div>

                  <p className="my-buyer-offer-date">
                    {t.date}: {offer.createdAt ? new Date(offer.createdAt).toLocaleDateString() : '-'}
                  </p>
                </div>
              ))}
            </div>
          )
        )}
      </main>
    </div>
  )
}

export default MyBuyerOffers
