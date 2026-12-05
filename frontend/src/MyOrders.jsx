import React, { useState, useEffect } from 'react'
import './MyOrders.css'
import { getFarmerOrders, updateOrderStatus, createDispute } from './api'
import {
  Phone,
  MapPin,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Building2,
  PackageCheck,
  AlertCircle,
  XCircle,
  Truck
} from 'lucide-react'

const PROGRESS_STEPS = [
  { key: 'New Request', en: 'Order Received', ta: 'ஆர்டர் வந்தது' },
  { key: 'Accepted', en: 'Accepted', ta: 'ஏற்கப்பட்டது' },
  { key: 'Preparing', en: 'Preparing', ta: 'தயாராகிறது' },
  { key: 'Ready for Pickup', en: 'Ready for Pickup', ta: 'எடுக்கத் தயார்' },
  { key: 'Completed', en: 'Completed', ta: 'முழுமை' }
]

function normalizeOrderStage(status) {
  const s = (status || '').trim().toLowerCase()
  if (s === 'new request' || s === 'new_request') return 'New Request'
  if (s === 'accepted') return 'Accepted'
  if (s === 'preparing' || s === 'processing') return 'Preparing'
  if (s === 'ready for pickup' || s === 'ready_for_pickup') return 'Ready for Pickup'
  if (s === 'dispatched' || s === 'in-transit') return 'Dispatched'
  if (s === 'completed' || s === 'delivered') return 'Completed'
  if (s === 'cancelled') return 'Cancelled'
  if (s === 'disputed') return 'Disputed'
  return 'Accepted'
}

function getStepIndex(stage) {
  if (stage === 'New Request') return 0
  if (stage === 'Accepted') return 1
  if (stage === 'Preparing') return 2
  if (stage === 'Ready for Pickup' || stage === 'Dispatched') return 3
  if (stage === 'Completed') return 4
  return -1
}

function MyOrders({ language }) {
  const isTamil = language === 'ta'
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTabFilter, setActiveTabFilter] = useState('All')

  // Report a Problem modal
  const [problemOrder, setProblemOrder] = useState(null)
  const [problemType, setProblemType] = useState('Payment Issue')
  const [problemDesc, setProblemDesc] = useState('')

  const fetchOrders = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getFarmerOrders()
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || (isTamil ? 'ஆர்டர்களைப் பெற முடியவில்லை.' : 'Failed to load orders.'))
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleTransition = async (orderId, nextStatus) => {
    if (nextStatus === 'Cancelled') {
      const ok = window.confirm(
        isTamil
          ? 'இந்த ஆர்டரை நிராகரிக்க / ரத்து செய்ய விரும்புகிறீர்களா?'
          : 'Reject / cancel this order? Crop stock will be restored.'
      )
      if (!ok) return
    }
    try {
      const res = await updateOrderStatus(orderId, { status: nextStatus })
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: res.status || nextStatus, paymentStatus: res.payment_status || o.paymentStatus }
            : o
        )
      )
    } catch (err) {
      alert(err.message || 'Unable to update order status.')
    }
  }

  const handleMarkPaymentReceived = async (orderId) => {
    const ok = window.confirm(
      isTamil
        ? 'வாங்குபவரிடமிருந்து நேரடியாகப் பணம் முழுமையாகப் பெறப்பட்டதா என்பதை உறுதிப்படுத்தவும்.'
        : 'Confirm that you have received direct payment from the buyer?'
    )
    if (!ok) return
    try {
      await updateOrderStatus(orderId, { payment_status: 'Completed' })
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: 'Completed' } : o))
      )
    } catch (err) {
      alert(err.message || 'Failed to update payment confirmation.')
    }
  }

  const handleProblemSubmit = async (e) => {
    e.preventDefault()
    if (!problemDesc.trim() || !problemOrder) return
    try {
      await createDispute({
        order_id: problemOrder.id,
        issue_type: problemType,
        description: problemDesc.trim()
      })
      alert(isTamil ? 'உங்கள் புகார் பதிவு செய்யப்பட்டது.' : 'Your issue has been reported.')
      setProblemOrder(null)
      setProblemDesc('')
      fetchOrders()
    } catch (err) {
      alert(err.message || 'Failed to submit problem report.')
    }
  }

  const filteredOrders = orders.filter((o) => {
    const stage = normalizeOrderStage(o.status)
    if (activeTabFilter === 'All') return true
    if (activeTabFilter === 'Active') return !['Completed', 'Cancelled'].includes(stage)
    if (activeTabFilter === 'Completed') return stage === 'Completed'
    return true
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {/* Simple Tabs */}
      <div className="orders-filter-tabs" style={{ marginBottom: 0 }}>
        {[
          { key: 'All', ta: `அனைத்து ஆர்டர்கள் (${orders.length})`, en: `All Orders (${orders.length})` },
          { key: 'Active', ta: 'செயலில் உள்ளவை', en: 'In Progress' },
          { key: 'Completed', ta: 'முழுமை பெற்றவை', en: 'Completed' }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={`filter-tab ${activeTabFilter === t.key ? 'active' : ''}`}
            onClick={() => setActiveTabFilter(t.key)}
          >
            {isTamil ? t.ta : t.en}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="agri-loading-state"><p>{isTamil ? 'ஆர்டர்கள் ஏற்றப்படுகின்றன...' : 'Loading your orders...'}</p></div>
      ) : filteredOrders.length === 0 ? (
        <div className="agri-empty-state">
          <PackageCheck size={40} color="#668343" />
          <h3>{isTamil ? 'ஆர்டர்கள் ஏதுமில்லை' : 'No Orders Found'}</h3>
          <p>{isTamil ? 'வாங்குபவர்களிடமிருந்து வரும் ஆர்டர்கள் இங்கே தோன்றும்.' : 'Orders from buyers will appear here for easy tracking.'}</p>
        </div>
      ) : (
        <div className="orders-cards-list">
          {filteredOrders.map((order) => {
            const stage = normalizeOrderStage(order.status)
            const stepIdx = getStepIndex(stage)
            const isCancelledOrDisputed = stage === 'Cancelled' || stage === 'Disputed'
            const orderDate = order.createdAt ? order.createdAt.split('T')[0] : ''
            const isPaid = order.paymentStatus === 'Completed'

            return (
              <div key={order.id} className="order-manage-card">
                {/* Header */}
                <div className="order-top-bar">
                  <div className="order-buyer-name-group">
                    <Building2 size={18} className="buyer-icon" />
                    <span className="order-buyer-name">{order.buyer}</span>
                    <span className="order-id-chip">{order.orderNumber || `AGR-${order.id}`}</span>
                    {orderDate && <span style={{ fontSize: '12px', color: 'var(--agri-text-muted)' }}>• {orderDate}</span>}
                  </div>

                  <div className="order-status-badges">
                    <span className="payment-tag" style={{ background: isPaid ? '#DCE8B9' : '#FFFBEB', color: isPaid ? '#294B2D' : '#92400E' }}>
                      <CreditCard size={12} />
                      {isPaid
                        ? (isTamil ? 'பணம் பெறப்பட்டதாகக் குறிக்கப்பட்டது' : 'Marked Paid by Farmer')
                        : (isTamil ? 'நேரடி பணம் நிலுவை' : 'Direct Payment Pending')}
                    </span>
                  </div>
                </div>

                {/* Amazon-style Visual Progress Tracker */}
                {!isCancelledOrDisputed ? (
                  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${PROGRESS_STEPS.length}, 1fr)`, gap: '6px', margin: '14px 0', background: '#F9F5EB', padding: '12px', borderRadius: '10px' }}>
                    {PROGRESS_STEPS.map((st, idx) => {
                      const done = idx <= stepIdx
                      return (
                        <div key={st.key} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
                          <div
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              background: done ? '#294B2D' : '#E5E7EB',
                              color: done ? '#FFFFFF' : '#6B7280',
                              fontSize: '12px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {done ? '✓' : idx + 1}
                          </div>
                          <span style={{ fontSize: '11.5px', fontWeight: done ? 700 : 500, color: done ? '#294B2D' : '#6B7280' }}>
                            {isTamil ? st.ta : st.en}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="agri-alert agri-alert-warn" style={{ margin: '12px 0' }}>
                    <AlertTriangle size={16} />
                    <span>
                      {stage === 'Cancelled'
                        ? (isTamil ? 'இந்த ஆர்டர் ரத்து செய்யப்பட்டது.' : 'This order was cancelled.')
                        : (isTamil ? 'இந்த ஆர்டருக்கு சிக்கல் புகாரளிக்கப்பட்டுள்ளது.' : 'An issue has been reported on this order.')}
                    </span>
                  </div>
                )}

                {/* Order Summary Grid */}
                <div className="order-details-grid">
                  <div className="detail-item"><span className="detail-lbl">{isTamil ? 'பயிர்' : 'Crop'}</span><strong className="detail-val">{order.crop}</strong></div>
                  <div className="detail-item"><span className="detail-lbl">{isTamil ? 'அளவு' : 'Quantity'}</span><strong className="detail-val">{order.quantity} kg</strong></div>
                  <div className="detail-item"><span className="detail-lbl">{isTamil ? 'ஒப்புக்கொண்ட விலை' : 'Agreed Price'}</span><strong className="detail-val">₹{order.price} / kg</strong></div>
                  <div className="detail-item"><span className="detail-lbl">{isTamil ? 'மொத்தத் தொகை' : 'Total Amount'}</span><strong className="detail-val price-highlight">₹{Number(order.amount || order.quantity * order.price).toLocaleString('en-IN')}</strong></div>
                </div>

                {/* Pickup / Delivery Info */}
                <div className="delivery-contact-panel">
                  {order.deliveryAddress && (
                    <div className="address-line">
                      <MapPin size={15} className="address-icon" />
                      <div className="address-text">
                        <strong>{isTamil ? 'விநியோகம் / எடுக்கும் விவரம்:' : 'Pickup / Delivery Details:'}</strong> {order.deliveryAddress}
                      </div>
                    </div>
                  )}
                </div>

                {/* Context-Sensitive Farmer-Friendly Actions */}
                <div className="order-controls-bar" style={{ flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {stage === 'New Request' && (
                      <>
                        <button type="button" className="agri-btn-primary" onClick={() => handleTransition(order.id, 'Accepted')}>
                          <CheckCircle2 size={15} /> {isTamil ? 'ஆர்டரை ஏற்கவும்' : 'Accept Order'}
                        </button>
                        <button type="button" className="agri-btn-secondary" style={{ color: '#B91C1C', borderColor: '#FECACA' }} onClick={() => handleTransition(order.id, 'Cancelled')}>
                          <XCircle size={15} /> {isTamil ? 'ஆர்டரை நிராகரி' : 'Reject Order'}
                        </button>
                      </>
                    )}

                    {stage === 'Accepted' && (
                      <button type="button" className="agri-btn-primary" onClick={() => handleTransition(order.id, 'Preparing')}>
                        {isTamil ? 'பயிரைத் தயார் செய்' : 'Start Preparing'}
                      </button>
                    )}

                    {stage === 'Preparing' && (
                      <button type="button" className="agri-btn-primary" onClick={() => handleTransition(order.id, 'Ready for Pickup')}>
                        <PackageCheck size={15} /> {isTamil ? 'எடுக்கத் தயார் எனக் குறி' : 'Mark Ready for Pickup'}
                      </button>
                    )}

                    {stage === 'Ready for Pickup' && (
                      <button type="button" className="agri-btn-primary" onClick={() => handleTransition(order.id, 'Dispatched')}>
                        <Truck size={15} /> {isTamil ? 'ஒப்படைக்கப்பட்டது என உறுதிசெய்' : 'Confirm Handover'}
                      </button>
                    )}

                    {stage === 'Dispatched' && (
                      <button type="button" className="agri-btn-primary" onClick={() => handleTransition(order.id, 'Completed')}>
                        <CheckCircle2 size={15} /> {isTamil ? 'விற்பனை முடிந்தது' : 'Mark Completed'}
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    {order.buyerPhone && (
                      <a
                        href={`tel:${order.buyerPhone}`}
                        className="agri-btn-secondary"
                        style={{ textDecoration: 'none', padding: '8px 12px', fontSize: '13px' }}
                      >
                        <Phone size={14} /> {isTamil ? 'வாங்குபவரைத் தொடர்புகொள்' : 'Contact Buyer'} ({order.buyerPhone})
                      </a>
                    )}

                    {!isPaid && !isCancelledOrDisputed && ['Ready for Pickup', 'Dispatched', 'Completed'].includes(stage) && (
                      <button type="button" className="agri-btn-secondary" onClick={() => handleMarkPaymentReceived(order.id)}>
                        <CheckCircle2 size={14} /> {isTamil ? 'பணம் பெறப்பட்டது' : 'Confirm Cash/Direct Payment'}
                      </button>
                    )}

                    {!isCancelledOrDisputed && (
                      <button type="button" className="btn-report-dispute" onClick={() => setProblemOrder(order)}>
                        <AlertTriangle size={14} /> {isTamil ? 'சிக்கலைப் புகாரளிக்க' : 'Report a Problem'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Simple Report a Problem Modal */}
      {problemOrder && (
        <div className="modal-overlay" onClick={() => setProblemOrder(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><AlertTriangle size={18} color="#B91C1C" /> {isTamil ? 'ஆர்டர் சிக்கலைப் புகாரளிக்க' : 'Report a Problem'}</h3>
              <button className="modal-close" onClick={() => setProblemOrder(null)}>✕</button>
            </div>
            <form onSubmit={handleProblemSubmit} style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="dispute-order-summary">
                <strong>{problemOrder.buyer}</strong>
                <span>{problemOrder.crop} • ₹{problemOrder.amount}</span>
              </div>
              <div className="form-group">
                <label>{isTamil ? 'என்ன சிக்கல்?' : 'What happened?'}</label>
                <select value={problemType} onChange={(e) => setProblemType(e.target.value)}>
                  <option value="Payment Issue">{isTamil ? 'பணம் இன்னும் வரவில்லை' : 'Payment not received'}</option>
                  <option value="Delivery Refusal">{isTamil ? 'வாங்குபவர் பொருளை எடுக்க வரவில்லை' : 'Buyer did not pick up / refused'}</option>
                  <option value="Communication">{isTamil ? 'வாங்குபவரைத் தொடர்பு கொள்ள முடியவில்லை' : 'Unable to reach buyer'}</option>
                  <option value="Other">{isTamil ? 'மற்ற சிக்கல்' : 'Other issue'}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{isTamil ? 'சிறிய விளக்கம்' : 'Explain briefly'}</label>
                <textarea rows={3} value={problemDesc} onChange={(e) => setProblemDesc(e.target.value)} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="agri-btn-secondary" onClick={() => setProblemOrder(null)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
                <button type="submit" className="btn-dispute-submit">{isTamil ? 'புகாரை அனுப்பு' : 'Submit Report'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyOrders
