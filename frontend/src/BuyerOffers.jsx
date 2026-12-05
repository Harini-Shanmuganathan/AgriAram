import React, { useState, useEffect } from 'react'
import './BuyerOffers.css'
import { getFarmerOffers, updateOfferStatus } from './api'
import {
  Building2,
  Sprout,
  Scale,
  IndianRupee,
  Truck,
  Package,
  CheckCircle2,
  XCircle,
  Info,
  Tag,
  AlertCircle
} from 'lucide-react'

function BuyerOffers({ language }) {
  const isTamil = language === 'ta'
  const [offers, setOffers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const t = {
    crop: isTamil ? 'பயிர்' : 'Crop',
    quantity: isTamil ? 'அளவு' : 'Quantity',
    price: isTamil ? 'ஒரு கிலோ விலை' : 'Offered Price / kg',
    transport: isTamil ? 'போக்குவரத்து செலவு' : 'Estimated Transport Expense',
    other: isTamil ? 'மற்ற விற்பனை செலவுகள்' : 'Other Selling Expenses',
    gross: isTamil ? 'மொத்த விற்பனைத் தொகை' : 'Total Selling Amount',
    net: isTamil ? 'போக்குவரத்து & விற்பனை செலவுக்குப் பின் கிடைக்கும் தொகை' : 'Amount After Transport & Selling Expenses',
    accept: isTamil ? 'ஏற்கவும்' : 'Accept',
    reject: isTamil ? 'நிராகரிக்கவும்' : 'Reject',
    pending: isTamil ? 'நிலுவையில் உள்ளது' : 'Pending',
    accepted: isTamil ? 'ஏற்கப்பட்டது' : 'Accepted',
    rejected: isTamil ? 'நிராகரிக்கப்பட்டது' : 'Rejected',
    emptyTitle: isTamil ? 'வாங்குபவர் சலுகைகள் ஏதுமில்லை' : 'No Buyer Offers Yet',
    emptyDesc: isTamil
      ? 'உங்கள் விளைபொருட்களுக்கு வாங்குபவர்கள் விலை சலுகை அனுப்பும்போது அவை இங்கே தோன்றும்.'
      : 'When buyers send offers on your listed crops or respond to proposals, they will appear here.',
    note: isTamil
      ? 'விலையை மட்டுமல்ல, போக்குவரத்து மற்றும் பிற செலவுகளுக்குப் பின் கிடைக்கும் நிகரத் தொகையையும் ஒப்பிட்டு முடிவு செய்யுங்கள்.'
      : 'Compare the amount after transport and selling expenses, not just the price per kg.',
    loadingText: isTamil ? 'சலுகைகள் ஏற்றப்படுகின்றன...' : 'Loading buyer offers...'
  }

  useEffect(() => {
    const fetchOffers = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getFarmerOffers()
        setOffers(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message || (isTamil ? 'சலுகைகளைப் பெற முடியவில்லை.' : 'Failed to load buyer offers.'))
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
          ? (isTamil ? 'சலுகை ஏற்கப்பட்டது! ஆர்டர் உருவாக்கப்பட்டுள்ளது.' : 'Offer accepted! Order has been created.')
          : (isTamil ? 'சலுகை நிராகரிக்கப்பட்டது.' : 'Offer rejected.')
      )
      setOffers((previous) =>
        previous.map((offer) =>
          offer.id === id ? { ...offer, status: newStatus } : offer
        )
      )
    } catch (err) {
      alert(err.message || 'Failed to update offer status.')
    }
  }

  const getStatusLabel = (status) => {
    if (status === 'Accepted') return t.accepted
    if (status === 'Rejected') return t.rejected
    return t.pending
  }

  return (
    <div>
      <div className="agri-alert agri-alert-info">
        <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <span>{t.note}</span>
      </div>

      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state">
          <p>{t.loadingText}</p>
        </div>
      ) : offers.length === 0 ? (
        <div className="agri-empty-state">
          <Tag size={40} color="#287C3F" />
          <h3>{t.emptyTitle}</h3>
          <p>{t.emptyDesc}</p>
        </div>
      ) : (
        <div className="bo-grid">
          {offers.map((offer) => {
            const gross = offer.gross !== undefined ? Number(offer.gross) : Number(offer.quantity) * Number(offer.price)
            const net = offer.net !== undefined
              ? Number(offer.net)
              : gross - Number(offer.transport || 0) - Number(offer.other || 0)
            const statusStr = offer.status || 'Pending'

            return (
              <div className="bo-card" key={offer.id}>
                <div className="bo-card-head">
                  <h2 className="bo-buyer-name">
                    <Building2 size={18} color="#287C3F" />
                    <span>{offer.buyer}</span>
                  </h2>
                  <span className={`bo-status ${statusStr.toLowerCase()}`}>
                    {getStatusLabel(statusStr)}
                  </span>
                </div>

                <div className="bo-details-list">
                  <div className="bo-detail-row">
                    <span className="bo-detail-label"><Sprout size={14} /> {t.crop}</span>
                    <span className="bo-detail-val">{offer.crop}</span>
                  </div>
                  <div className="bo-detail-row">
                    <span className="bo-detail-label"><Scale size={14} /> {t.quantity}</span>
                    <span className="bo-detail-val">{offer.quantity} kg</span>
                  </div>
                  <div className="bo-detail-row">
                    <span className="bo-detail-label"><IndianRupee size={14} /> {t.price}</span>
                    <span className="bo-detail-val">₹{offer.price} / kg</span>
                  </div>
                  <div className="bo-detail-row">
                    <span className="bo-detail-label"><Truck size={14} /> {t.transport}</span>
                    <span className="bo-detail-val">₹{offer.transport || 0}</span>
                  </div>
                  <div className="bo-detail-row">
                    <span className="bo-detail-label"><Package size={14} /> {t.other}</span>
                    <span className="bo-detail-val">₹{offer.other || 0}</span>
                  </div>
                </div>

                <div className="bo-calc-summary">
                  <div className="bo-calc-line">
                    <span>{t.gross}</span>
                    <strong>₹{gross.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="bo-calc-total">
                    <span>{t.net}</span>
                    <strong>₹{net.toLocaleString('en-IN')}</strong>
                  </div>
                </div>

                {statusStr === 'Pending' && (
                  <div className="bo-actions">
                    <button
                      type="button"
                      className="bo-btn-accept"
                      onClick={() => updateStatus(offer.id, 'Accepted')}
                    >
                      <CheckCircle2 size={16} />
                      {t.accept}
                    </button>
                    <button
                      type="button"
                      className="bo-btn-reject"
                      onClick={() => updateStatus(offer.id, 'Rejected')}
                    >
                      <XCircle size={16} />
                      {t.reject}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default BuyerOffers
