import React, { useState, useEffect } from 'react'
import './MyBuyerOffers.css'
import { getMyRequirements, getBuyerOffers, deleteRequirement, updateOfferStatus } from './api'
import {
  Tag,
  ClipboardList,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  MapPin,
  Calendar,
  Sprout
} from 'lucide-react'

function MyBuyerOffers({ language }) {
  const isTamil = language === 'ta'
  const [activeTab, setActiveTab] = useState('offers') // 'offers' | 'requirements'
  const [requirementsList, setRequirementsList] = useState([])
  const [offersList, setOffersList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [reqs, offs] = await Promise.all([
        getMyRequirements().catch(() => []),
        getBuyerOffers().catch(() => [])
      ])
      setRequirementsList(Array.isArray(reqs) ? reqs : [])
      setOffersList(Array.isArray(offs) ? offs : [])
    } catch (err) {
      setError(err.message || (isTamil ? 'தகவல்களைப் பெற முடியவில்லை.' : 'Failed to load data.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleDeleteReq = async (id) => {
    if (!window.confirm(isTamil ? 'இந்த தேவையை நீக்க விரும்புகிறீர்களா?' : 'Delete this posted requirement?')) return
    try {
      await deleteRequirement(id)
      setRequirementsList((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      alert(err.message || 'Failed to delete requirement.')
    }
  }

  const handleOfferDecision = async (offerId, status) => {
    try {
      const res = await updateOfferStatus(offerId, status)
      if (status === 'Accepted') {
        alert(
          isTamil
            ? `சலுகை ஏற்கப்பட்டது! ஆர்டர் எண்: ${res.order_number || ''}`
            : `Offer accepted! Order ${res.order_number || ''} created.`
        )
      }
      loadData()
    } catch (err) {
      alert(err.message || 'Failed to update offer.')
    }
  }

  const statusBadgeStyle = (status) => {
    const s = (status || 'Pending').toLowerCase()
    if (s === 'accepted') return { background: '#DCE8B9', color: '#294B2D' }
    if (s === 'rejected') return { background: '#FEF2F2', color: '#B91C1C' }
    if (s === 'countered') return { background: '#FFFBEB', color: '#92400E' }
    return { background: '#F1E8D2', color: '#294B2D' }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      <div className="fb-tabs">
        <button
          type="button"
          className={`fb-tab-btn ${activeTab === 'offers' ? 'active' : ''}`}
          onClick={() => setActiveTab('offers')}
        >
          <Tag size={16} />
          {isTamil ? `சலுகைகள் (${offersList.length})` : `Offers & Responses (${offersList.length})`}
        </button>
        <button
          type="button"
          className={`fb-tab-btn ${activeTab === 'requirements' ? 'active' : ''}`}
          onClick={() => setActiveTab('requirements')}
        >
          <ClipboardList size={16} />
          {isTamil ? `பதிவிட்ட தேவைகள் (${requirementsList.length})` : `Posted Requirements (${requirementsList.length})`}
        </button>
      </div>

      {loading ? (
        <div className="agri-loading-state"><p>{isTamil ? 'தரவு ஏற்றப்படுகிறது...' : 'Loading offers and requirements...'}</p></div>
      ) : activeTab === 'offers' ? (
        offersList.length === 0 ? (
          <div className="agri-empty-state">
            <Tag size={40} color="#668343" />
            <h3>{isTamil ? 'சலுகைகள் ஏதுமில்லை' : 'No Offers Yet'}</h3>
            <p>{isTamil ? 'நீங்கள் அனுப்பிய அல்லது விவசாயிகள் அனுப்பிய சலுகைகள் இங்கே தோன்றும்.' : 'Offers you send to farmers or proposals they send to you will appear here.'}</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '16px' }}>
            {offersList.map((offer) => {
              const isIncoming = offer.senderRole === 'farmer'
              const canRespond = (offer.status === 'Pending' && isIncoming) || (offer.status === 'Countered' && isIncoming)
              return (
                <div key={offer.id} className="agri-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#668343' }}>
                        {isIncoming ? (isTamil ? 'விவசாயியிடமிருந்து வந்த சலுகை' : 'Offer from Farmer') : (isTamil ? 'நீங்கள் அனுப்பிய சலுகை' : 'Sent by You')}
                      </span>
                      <h3 style={{ margin: '2px 0 0', fontSize: '17px', color: '#294B2D' }}>{offer.seller}</h3>
                    </div>
                    <span style={{ ...statusBadgeStyle(offer.status), padding: '3px 10px', borderRadius: '14px', fontSize: '12px', fontWeight: 700 }}>
                      {offer.status}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', background: '#F9F5EB', padding: '10px', borderRadius: '8px', fontSize: '13.5px' }}>
                    <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'பயிர்' : 'Crop'}</span><strong>{offer.crop}</strong></div>
                    <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'அளவு' : 'Quantity'}</span><strong>{offer.quantity} kg</strong></div>
                    <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'விலை' : 'Price'}</span><strong>₹{offer.price} / kg</strong></div>
                    <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'மொத்தம்' : 'Total'}</span><strong>₹{Number(offer.gross).toLocaleString('en-IN')}</strong></div>
                  </div>

                  {offer.message && <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--agri-text-muted)' }}>{offer.message}</p>}

                  {canRespond && (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                      <button type="button" className="agri-btn-primary" style={{ flex: 1, padding: '8px' }} onClick={() => handleOfferDecision(offer.id, 'Accepted')}>
                        <CheckCircle2 size={14} /> {isTamil ? 'ஏற்கவும்' : 'Accept'}
                      </button>
                      <button type="button" className="agri-btn-secondary" style={{ flex: 1, padding: '8px', color: '#B91C1C', borderColor: '#FECACA' }} onClick={() => handleOfferDecision(offer.id, 'Rejected')}>
                        <XCircle size={14} /> {isTamil ? 'நிராகரி' : 'Reject'}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      ) : requirementsList.length === 0 ? (
        <div className="agri-empty-state">
          <ClipboardList size={40} color="#668343" />
          <h3>{isTamil ? 'பதிவிட்ட தேவைகள் ஏதுமில்லை' : 'No Requirements Posted Yet'}</h3>
          <p>{isTamil ? 'நீங்கள் பதிவு செய்த கொள்முதல் தேவைகள் இங்கே தோன்றும்.' : 'Your posted crop purchase requirements will appear here.'}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {requirementsList.map((req) => (
            <div key={req.id} className="agri-card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '17px', color: '#294B2D', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Sprout size={17} color="#668343" /> {req.cropName}
                </h3>
                <span style={{ background: '#DCE8B9', color: '#294B2D', padding: '2px 9px', borderRadius: '14px', fontSize: '12px', fontWeight: 700 }}>
                  {req.status}
                </span>
              </div>
              <div style={{ fontSize: '13.5px', color: '#294B2D' }}>
                <strong>{req.quantity} kg</strong> • Target: <strong>₹{req.expectedPrice}{req.expectedPriceMax ? `-₹${req.expectedPriceMax}` : ''}/kg</strong>
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--agri-text-muted)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><MapPin size={13} /> {req.location} ({req.district})</span>
                {req.requiredDate && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Calendar size={13} /> {isTamil ? 'தேவை தேதி:' : 'Needed by:'} {req.requiredDate}</span>}
                {req.deliveryPreference && <span>{req.deliveryPreference}</span>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px', paddingTop: '8px', borderTop: '1px solid var(--agri-border)' }}>
                <span style={{ fontSize: '12px', color: '#668343', fontWeight: 700 }}>
                  {req.offersCount || 0} {isTamil ? 'விவசாயி சலுகைகள்' : 'farmer offers'}
                </span>
                <button type="button" className="agri-btn-secondary" style={{ padding: '5px 10px', fontSize: '12px', color: '#B91C1C', borderColor: '#FECACA' }} onClick={() => handleDeleteReq(req.id)}>
                  <Trash2 size={13} /> {isTamil ? 'நீக்கு' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default MyBuyerOffers
