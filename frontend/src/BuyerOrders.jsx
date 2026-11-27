import React, { useState, useEffect } from 'react'
import './BuyerOrders.css'
import { getBuyerOrders, createDispute } from './api'

function BuyerOrders({ language, onBack }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [disputeOrder, setDisputeOrder] = useState(null)
  const [issueType, setIssueType] = useState('Quality Mismatch')
  const [issueDesc, setIssueDesc] = useState('')

  const content = {
    en: {
      title: 'My Orders',
      subtitle: 'Track your produce purchases and delivery progress',
      back: 'Back to Dashboard',
      order: 'Order ID',
      buyer: 'Seller / Farmer',
      crop: 'Crop',
      quantity: 'Quantity',
      price: 'Price',
      total: 'Total Amount',
      location: 'Location',
      status: 'Order Status',
      accepted: 'Accepted',
      processing: 'Processing / In-Transit',
      delivered: 'Delivered',
      empty: 'No orders available right now',
      reportIssue: '⚠️ Report Issue',
      submitIssue: 'Submit Issue',
      cancel: 'Cancel',
      loadingText: 'Loading orders from database...'
    },
    ta: {
      title: 'எனது ஆர்டர்கள்',
      subtitle: 'உங்கள் விளைபொருள் வாங்குதல்களின் விநியோக நிலையைக் கண்காணிக்கவும்',
      back: 'முகப்புக்குச் செல்ல',
      order: 'ஆர்டர் எண்',
      buyer: 'விற்பனையாளர் / விவசாயி',
      crop: 'பயிர்',
      quantity: 'அளவு',
      price: 'விலை',
      total: 'மொத்த தொகை',
      location: 'இடம்',
      status: 'ஆர்டர் நிலை',
      accepted: 'ஏற்றுக்கொள்ளப்பட்டது',
      processing: 'செயல்பாட்டில் / வழியில் உள்ளது',
      delivered: 'வழங்கப்பட்டது',
      empty: 'ஆர்டர்கள் எதுவும் இல்லை',
      reportIssue: '⚠️ புகார் செய்க',
      submitIssue: 'புகாரை சமர்ப்பிக்க',
      cancel: 'ரத்து',
      loadingText: 'ஆர்டர்கள் ஏற்றப்படுகிறது...'
    }
  }

  const t = content[language] || content.en

  const defaultSampleOrders = [
    {
      id: 1,
      orderNumber: 'AGR2001',
      seller: 'Ravi Farms',
      crop: 'Tomato',
      quantity: '500 kg',
      price: '₹29/kg',
      total: '₹14,500',
      location: 'Vellore',
      status: 'accepted'
    },
    {
      id: 2,
      orderNumber: 'AGR2002',
      seller: 'Green Valley Farm',
      crop: 'Onion',
      quantity: '300 kg',
      price: '₹25/kg',
      total: '₹7,500',
      location: 'Gudiyatham',
      status: 'processing'
    },
    {
      id: 3,
      orderNumber: 'AGR2003',
      seller: 'Kumar Farms',
      crop: 'Potato',
      quantity: '200 kg',
      price: '₹22/kg',
      total: '₹4,400',
      location: 'Katpadi',
      status: 'delivered'
    }
  ]

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true)
      try {
        const data = await getBuyerOrders()
        if (Array.isArray(data) && data.length > 0) {
          setOrders(data)
        } else {
          setOrders(defaultSampleOrders)
        }
      } catch (err) {
        console.warn('API error, using sample orders:', err)
        setOrders(defaultSampleOrders)
      } finally {
        setLoading(false)
      }
    }
    fetchOrders()
  }, [])

  const handleDisputeSubmit = async (e) => {
    e.preventDefault()
    if (!issueDesc.trim()) return

    try {
      await createDispute({
        order_id: disputeOrder.id,
        issue_type: issueType,
        description: issueDesc.trim()
      })
      alert(
        language === 'ta'
          ? 'புகார் பதிவு செய்யப்பட்டது. ஆதரவுக் குழு விவசாயியைத் தொடர்பு கொள்ளும்.'
          : 'Issue reported successfully. Our team will verify and resolve with the farmer.'
      )
      setDisputeOrder(null)
      setIssueDesc('')
    } catch (err) {
      alert(err.message || 'Failed to submit issue.')
    }
  }

  const statusText = {
    accepted: t.accepted,
    processing: t.processing,
    'in-transit': t.processing,
    delivered: t.delivered
  }

  return (
    <div className="buyer-orders-page">
      <div className="buyer-orders-header">
        <div>
          <h1>📦 {t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        <button className="buyer-orders-back" onClick={onBack}>
          ← {t.back}
        </button>
      </div>

      <div className="buyer-orders-list">
        {loading ? (
          <div className="buyer-orders-empty">{t.loadingText}</div>
        ) : orders.length === 0 ? (
          <div className="buyer-orders-empty">{t.empty}</div>
        ) : (
          orders.map(order => {
            const st = (order.status || 'accepted').toLowerCase()
            return (
              <div className="buyer-order-card" key={order.id}>
                <div className="buyer-order-top">
                  <h3>{order.crop}</h3>
                  <span className={`buyer-order-status ${st}`}>
                    {statusText[st] || st}
                  </span>
                </div>

                <p className="buyer-order-id">{t.order}: {order.orderNumber || order.id}</p>

                <div className="buyer-order-details">
                  <p><strong>{t.buyer}:</strong> {order.seller}</p>
                  <p><strong>{t.quantity}:</strong> {order.quantity}</p>
                  <p><strong>{t.price}:</strong> {order.price}</p>
                  <p>📍 <strong>{t.location}:</strong> {order.location}</p>
                  {order.sellerPhone && (
                    <p>📞 <strong>{language === 'ta' ? 'விவசாயி கைபேசி' : 'Farmer Contact'}:</strong> {order.sellerPhone}</p>
                  )}
                  {order.farmAddress && (
                    <div style={{ gridColumn: '1 / -1', background: '#f0fdf4', padding: '8px 10px', borderRadius: '6px', border: '1px solid #bbf7d0', fontSize: '13px', margin: '4px 0' }}>
                      🌾 <strong>{language === 'ta' ? 'பண்ணை இருப்பிடம் (பொருட்கள் கிடைக்கும் இடம்)' : 'Farm Location (Where Crops Are Available)'}:</strong> {order.farmAddress}
                      {order.farmInstructions ? ` — ${order.farmInstructions}` : ''}
                    </div>
                  )}
                  {order.deliveryAddress && (
                    <div style={{ gridColumn: '1 / -1', background: '#f8fafc', padding: '8px 10px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '13px' }}>
                      🚚 <strong>{language === 'ta' ? 'உங்கள் விநியோக முகவரி' : 'Your Delivery Address'}:</strong> {order.deliveryAddress}
                    </div>
                  )}
                </div>

                <div className="buyer-order-total" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span>{t.total}</span>
                    <strong>{order.total}</strong>
                  </div>

                  <button
                    type="button"
                    style={{
                      background: '#fee2e2',
                      color: '#b91c1c',
                      border: '1px solid #fca5a5',
                      padding: '7px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                    onClick={() => setDisputeOrder(order)}
                  >
                    {t.reportIssue}
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      {disputeOrder && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '12px', maxWidth: '420px', width: '90%' }}>
            <h3 style={{ color: '#245c35', marginTop: 0 }}>⚠️ {t.reportIssue} ({disputeOrder.orderNumber || disputeOrder.id})</h3>
            <form onSubmit={handleDisputeSubmit}>
              <label style={{ display: 'block', margin: '10px 0 5px', fontWeight: 'bold' }}>
                {language === 'ta' ? 'சிக்கல் வகை' : 'Issue Type'}
              </label>
              <select
                value={issueType}
                onChange={e => setIssueType(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc' }}
              >
                <option value="Quality Mismatch">Quality Mismatch / தரம் மாறுபட்டுள்ளது</option>
                <option value="Damaged Produce">Damaged Produce / பயிர்கள் சேதமடைந்துள்ளது</option>
                <option value="Delivery Delay">Delivery Delay / விநியோக தாமதம்</option>
                <option value="Quantity Shortage">Quantity Shortage / அளவு குறைவு</option>
                <option value="Other">Other / பிற</option>
              </select>

              <label style={{ display: 'block', margin: '12px 0 5px', fontWeight: 'bold' }}>
                {language === 'ta' ? 'விவரம்' : 'Description'}
              </label>
              <textarea
                rows="3"
                value={issueDesc}
                onChange={e => setIssueDesc(e.target.value)}
                placeholder={language === 'ta' ? 'சிக்கலை விவரிக்கவும்...' : 'Describe the issue...'}
                required
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
              />

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="submit" style={{ flex: 1, padding: '10px', background: '#b91c1c', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                  {t.submitIssue}
                </button>
                <button type="button" onClick={() => setDisputeOrder(null)} style={{ padding: '10px 16px', background: '#e5e7eb', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  {t.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default BuyerOrders
