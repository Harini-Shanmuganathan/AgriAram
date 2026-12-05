import React, { useState, useEffect } from 'react'
import './BuyerOrders.css'
import { getBuyerOrders, updateOrderStatus, createDispute } from './api'
import {
  ShoppingBag,
  MapPin,
  Phone,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  AlertCircle,
  CreditCard
} from 'lucide-react'

function BuyerOrders({ language }) {
  const isTamil = language === 'ta'
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterTab, setFilterTab] = useState('All')

  // Dispute modal
  const [disputeModalOrder, setDisputeModalOrder] = useState(null)
  const [disputeType, setDisputeType] = useState('Quality Mismatch')
  const [disputeDesc, setDisputeDesc] = useState('')

  const statusLabels = {
    'new request': { ta: 'புதிய கோரிக்கை', en: 'New Request' },
    accepted: { ta: 'ஏற்றுக்கொள்ளப்பட்டது', en: 'Accepted' },
    preparing: { ta: 'தயாராகிறது', en: 'Preparing' },
    processing: { ta: 'தயாராகிறது', en: 'Preparing' },
    'ready for pickup': { ta: 'எடுக்கத் தயார்', en: 'Ready for Pickup' },
    dispatched: { ta: 'அனுப்பப்பட்டது', en: 'Dispatched' },
    'in-transit': { ta: 'அனுப்பப்பட்டது', en: 'Dispatched' },
    delivered: { ta: 'நிறைவடைந்தது', en: 'Completed' },
    completed: { ta: 'நிறைவடைந்தது', en: 'Completed' },
    cancelled: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' },
    disputed: { ta: 'சர்ச்சை உள்ளது', en: 'Disputed' }
  }

  const fetchOrders = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getBuyerOrders()
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || (isTamil ? 'ஆர்டர்களைப் பெற முடியவில்லை.' : 'Failed to load your orders.'))
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleStatusChange = async (orderId, nextStatus) => {
    if (nextStatus === 'Cancelled') {
      if (!window.confirm(isTamil ? 'இந்த ஆர்டரை ரத்து செய்ய விரும்புகிறீர்களா?' : 'Cancel this order request?')) return
    }
    try {
      await updateOrderStatus(orderId, { status: nextStatus })
      fetchOrders()
    } catch (err) {
      alert(err.message || 'Failed to update order status.')
    }
  }

  const handleDisputeSubmit = async (e) => {
    e.preventDefault()
    if (!disputeDesc.trim()) return
    try {
      await createDispute({
        order_id: disputeModalOrder.id,
        issue_type: disputeType,
        description: disputeDesc.trim()
      })
      await updateOrderStatus(disputeModalOrder.id, { status: 'Disputed', payment_status: 'Disputed' })
      alert(isTamil ? 'புகார் பதிவு செய்யப்பட்டது.' : 'Dispute reported successfully.')
      setDisputeModalOrder(null)
      setDisputeDesc('')
      fetchOrders()
    } catch (err) {
      alert(err.message || 'Failed to report dispute.')
    }
  }

  const filtered = orders.filter((o) => {
    const s = (o.status || '').toLowerCase()
    if (filterTab === 'All') return true
    if (filterTab === 'Active') return !['completed', 'delivered', 'cancelled'].includes(s)
    if (filterTab === 'Completed') return ['completed', 'delivered'].includes(s)
    return true
  })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {orders.length > 0 && (
        <div className="orders-filter-tabs" style={{ marginBottom: 0 }}>
          {[
            { key: 'All', ta: `அனைத்தும் (${orders.length})`, en: `All Orders (${orders.length})` },
            { key: 'Active', ta: 'செயலில் உள்ளவை', en: 'Active' },
            { key: 'Completed', ta: 'நிறைவடைந்தவை', en: 'Completed' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`filter-tab ${filterTab === tab.key ? 'active' : ''}`}
              onClick={() => setFilterTab(tab.key)}
            >
              {isTamil ? tab.ta : tab.en}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state"><p>{isTamil ? 'ஆர்டர்கள் ஏற்றப்படுகின்றன...' : 'Loading your orders...'}</p></div>
      ) : filtered.length === 0 ? (
        <div className="agri-empty-state">
          <ShoppingBag size={40} color="#668343" />
          <h3>{isTamil ? 'ஆர்டர்கள் ஏதுமில்லை' : 'No Orders Yet'}</h3>
          <p>{isTamil ? 'பயிர்களை ஆர்டர் செய்யும்போது அல்லது விவசாயி சலுகையை ஏற்கும்போது இங்கே தோன்றும்.' : 'Your crop orders and confirmed purchases will appear here.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filtered.map((order) => {
            const st = (order.status || 'new request').toLowerCase()
            const stInfo = statusLabels[st] || { ta: order.status, en: order.status }
            const canCancel = ['new request', 'accepted'].includes(st)
            const canConfirmDelivery = st === 'dispatched' || st === 'in-transit'

            return (
              <div key={order.id} className="agri-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: '17px', color: '#294B2D' }}>{order.crop}</strong>
                    <span style={{ marginLeft: '10px', fontSize: '12.5px', background: '#F1E8D2', padding: '2px 8px', borderRadius: '10px', fontWeight: 700, color: '#294B2D' }}>
                      {order.orderNumber}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <span style={{ background: '#DCE8B9', color: '#294B2D', padding: '4px 10px', borderRadius: '14px', fontSize: '12px', fontWeight: 700 }}>
                      {isTamil ? stInfo.ta : stInfo.en}
                    </span>
                    <span style={{ background: '#F9F5EB', color: '#A66B3F', padding: '4px 10px', borderRadius: '14px', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <CreditCard size={12} /> {order.paymentStatus || 'Pending'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px', background: '#F9F5EB', padding: '12px', borderRadius: '8px', fontSize: '13.5px' }}>
                  <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'விவசாயி' : 'Seller'}</span><strong>{order.seller}</strong></div>
                  <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'அளவு' : 'Quantity'}</span><strong>{order.quantity}</strong></div>
                  <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'விலை' : 'Unit Price'}</span><strong>{order.price}</strong></div>
                  <div><span style={{ color: 'var(--agri-text-muted)', display: 'block', fontSize: '11.5px' }}>{isTamil ? 'மொத்தத் தொகை' : 'Total'}</span><strong style={{ color: '#294B2D' }}>{order.total}</strong></div>
                </div>

                <div style={{ fontSize: '13px', color: 'var(--agri-text-muted)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {order.sellerPhone && st !== 'new request' && st !== 'cancelled' && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}><Phone size={14} color="#668343" /> {order.sellerPhone}</span>
                  )}
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <MapPin size={14} color="#668343" /> <strong>{isTamil ? 'விநியோக இடம்:' : 'Delivery:'}</strong> {order.deliveryAddress}
                  </span>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '8px', borderTop: '1px solid var(--agri-border)' }}>
                  {canConfirmDelivery && (
                    <button type="button" className="agri-btn-primary" onClick={() => handleStatusChange(order.id, 'Completed')}>
                      <CheckCircle2 size={15} /> {isTamil ? 'பொருள் பெறப்பட்டது என உறுதிசெய்' : 'Confirm Received & Completed'}
                    </button>
                  )}
                  {canCancel && (
                    <button type="button" className="agri-btn-secondary" style={{ color: '#B91C1C', borderColor: '#FECACA' }} onClick={() => handleStatusChange(order.id, 'Cancelled')}>
                      <XCircle size={15} /> {isTamil ? 'ரத்து செய்' : 'Cancel Request'}
                    </button>
                  )}
                  {!['cancelled', 'disputed'].includes(st) && (
                    <button type="button" className="agri-btn-secondary" onClick={() => setDisputeModalOrder(order)}>
                      <AlertTriangle size={14} /> {isTamil ? 'புகார் தெரிவிக்க' : 'Report Issue'}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {disputeModalOrder && (
        <div className="modal-overlay" onClick={() => setDisputeModalOrder(null)}>
          <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3><AlertTriangle size={18} color="#B91C1C" /> {isTamil ? 'ஆர்டர் புகார்' : 'Report Order Issue'}</h3>
              <button className="modal-close" onClick={() => setDisputeModalOrder(null)}>✕</button>
            </div>
            <form onSubmit={handleDisputeSubmit} style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="form-group">
                <label>{isTamil ? 'சிக்கலின் வகை' : 'Issue Type'}</label>
                <select value={disputeType} onChange={(e) => setDisputeType(e.target.value)}>
                  <option value="Quality Mismatch">{isTamil ? 'தரம் வேறுபாடு' : 'Quality Mismatch'}</option>
                  <option value="Delayed Dispatch">{isTamil ? 'விநியோகத் தாமதம்' : 'Delayed Dispatch'}</option>
                  <option value="Quantity Shortage">{isTamil ? 'அளவு குறைவு' : 'Quantity Shortage'}</option>
                </select>
              </div>
              <div className="form-group">
                <label>{isTamil ? 'விவரங்கள்' : 'Describe Issue'}</label>
                <textarea rows={3} value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="agri-btn-secondary" onClick={() => setDisputeModalOrder(null)}>{isTamil ? 'ரத்து' : 'Cancel'}</button>
                <button type="submit" className="btn-dispute-submit">{isTamil ? 'சமர்ப்பி' : 'Submit Issue'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default BuyerOrders
