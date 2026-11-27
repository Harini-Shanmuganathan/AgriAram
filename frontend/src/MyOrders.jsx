import React, { useState, useEffect } from 'react'
import './MyOrders.css'
import { getFarmerOrders, updateOrderStatus, createDispute } from './api'
import {
  ShoppingBag,
  Truck,
  Phone,
  MapPin,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowLeft,
  ChevronRight,
  Info,
  Building2,
  PackageCheck,
  AlertCircle
} from 'lucide-react'

function MyOrders({ language, onBack }) {
  const isTamil = language === 'ta'
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [disputeModalOrder, setDisputeModalOrder] = useState(null)
  const [disputeType, setDisputeType] = useState('Payment Issue')
  const [disputeDesc, setDisputeDesc] = useState('')
  const [activeTabFilter, setActiveTabFilter] = useState('All')

  const t = {
    title: isTamil ? 'எனது ஆர்டர்கள்' : 'My Orders & Deliveries',
    subtitle: isTamil
      ? 'வாங்குபவர் ஆர்டர்களை ஏற்று, தயாரிப்பு, போக்குவரத்து மற்றும் கொடுப்பனவு நிலையை நிர்வகிக்கவும்.'
      : 'Manage buyer orders, delivery stages, and direct payment confirmations.',
    back: isTamil ? 'முகப்புக்குச் செல்ல' : 'Back to Dashboard',
    orderId: isTamil ? 'ஆர்டர் எண்' : 'Order ID',
    buyer: isTamil ? 'வாங்குபவர்' : 'Buyer',
    crop: isTamil ? 'விளைபொருள்' : 'Crop',
    quantity: isTamil ? 'அளவு' : 'Quantity',
    price: isTamil ? 'விற்பனை விலை' : 'Unit Price',
    amount: isTamil ? 'மொத்த தொகை' : 'Total Amount',
    location: isTamil ? 'இடம்' : 'Location',
    buyerContact: isTamil ? 'வாங்குபவர் கைபேசி' : 'Buyer Contact',
    deliveryAddress: isTamil ? 'முழுமையான விநியோக முகவரி' : 'Buyer Delivery Address',
    directPaymentNotice: isTamil
      ? 'கவனத்திற்கு: கொடுப்பனவு விவசாயி மற்றும் வாங்குபவருக்கு இடையே நேரடியாகப் பரிவர்த்தனை செய்யப்படுகிறது.'
      : 'Important: Payment is settled directly between farmer and buyer upon delivery and quality inspection.',
    orderStatus: isTamil ? 'ஆர்டர் நிலை' : 'Order Status',
    paymentStatus: isTamil ? 'கொடுப்பனவு நிலை' : 'Payment Status',
    pendingPayment: isTamil ? 'நிலுவையில் உள்ளது' : 'Pending',
    completedPayment: isTamil ? 'பெறப்பட்டது' : 'Completed',
    disputedPayment: isTamil ? 'சிக்கல் உள்ளது' : 'Disputed',
    confirmPaymentReceived: isTamil ? 'பணம் பெறப்பட்டது என உறுதிசெய்' : 'Confirm Payment Received',
    reportIssue: isTamil ? 'சிக்கலைத் தெரிவிக்க' : 'Report Dispute',
    submitDispute: isTamil ? 'புகார் சமர்ப்பிக்க' : 'Submit Dispute',
    cancel: isTamil ? 'ரத்து' : 'Cancel',
    noOrders: isTamil ? 'ஆர்டர்கள் எதுவும் இல்லை.' : 'No orders found in this category.'
  }

  // Lifecycle Order Status Steps
  const orderLifecycle = [
    { key: 'New Order', labelEn: 'New Order', labelTa: 'புதிய ஆர்டர்' },
    { key: 'Accepted', labelEn: 'Accepted', labelTa: 'ஏற்றுக்கொள்ளப்பட்டது' },
    { key: 'Preparing', labelEn: 'Preparing for Pickup', labelTa: 'தயாராகிறது' },
    { key: 'In Transit', labelEn: 'In Transit', labelTa: 'பயணத்தில் உள்ளது' },
    { key: 'Delivered', labelEn: 'Delivered', labelTa: 'வழங்கப்பட்டது' },
    { key: 'Completed', labelEn: 'Completed', labelTa: 'முழுமை பெற்றது' },
    { key: 'Cancelled', labelEn: 'Cancelled / Disputed', labelTa: 'ரத்து / சர்ச்சை' }
  ]

  const sampleOrders = [
    {
      id: 1,
      orderNumber: 'AGR-1001',
      buyer: 'Vellore Fresh Mart',
      crop: 'Tomato',
      quantity: 500,
      price: 29,
      amount: 14500,
      location: 'Vellore',
      buyerPhone: '+91 98401 23456',
      deliveryAddress: 'Door 14, Gandhi Road, Katpadi, Vellore, Tamil Nadu - 632007',
      deliveryInstructions: 'Deliver to back gate warehouse loading dock',
      status: 'Accepted',
      paymentStatus: 'Pending'
    },
    {
      id: 2,
      orderNumber: 'AGR-1002',
      buyer: 'Green Supermarket',
      crop: 'Onion',
      quantity: 300,
      price: 25,
      amount: 7500,
      location: 'Gudiyatham',
      buyerPhone: '+91 98402 34567',
      deliveryAddress: 'Main Bazaar, Gudiyatham, Vellore - 632602',
      status: 'In Transit',
      paymentStatus: 'Pending'
    },
    {
      id: 3,
      orderNumber: 'AGR-1003',
      buyer: 'Salem Agro Traders',
      crop: 'Potato',
      quantity: 400,
      price: 22,
      amount: 8800,
      location: 'Salem',
      buyerPhone: '+91 98403 45678',
      deliveryAddress: '32, Market Street, Shevapet, Salem - 636002',
      status: 'Delivered',
      paymentStatus: 'Completed'
    }
  ]

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const data = await getFarmerOrders()
      if (Array.isArray(data) && data.length > 0) {
        setOrders(data)
      } else {
        setOrders(sampleOrders)
      }
    } catch (err) {
      console.warn('API error, using sample orders:', err)
      setOrders(sampleOrders)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, { status: newStatus })
    } catch (err) {
      console.warn('API update error:', err)
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    )
  }

  const handleUpdatePayment = async (orderId, newPaymentStatus) => {
    if (newPaymentStatus === 'Completed') {
      const confirmDone = window.confirm(
        isTamil
          ? 'வாங்குபவரிடமிருந்து முழுத் தொகையும் பெறப்பட்டதா என்பதை உறுதிப்படுத்தவும்.'
          : 'Please confirm that full payment has been directly received from the buyer.'
      )
      if (!confirmDone) return
    }

    try {
      await updateOrderStatus(orderId, { payment_status: newPaymentStatus })
    } catch (err) {
      console.warn('API payment update error:', err)
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, paymentStatus: newPaymentStatus } : o
      )
    )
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
      alert(isTamil ? 'புகார் பதிவு செய்யப்பட்டது. ஆதரவுக் குழு தொடர்பு கொள்ளும்.' : 'Dispute issue reported successfully.')
      // Mark as disputed
      handleUpdatePayment(disputeModalOrder.id, 'Disputed')
      setDisputeModalOrder(null)
      setDisputeDesc('')
    } catch (err) {
      alert(err.message || 'Failed to submit issue.')
    }
  }

  // Filter
  const filteredOrders = orders.filter((o) => {
    if (activeTabFilter === 'All') return true
    if (activeTabFilter === 'Active') return !['Delivered', 'Completed', 'Cancelled'].includes(o.status)
    if (activeTabFilter === 'Completed') return o.status === 'Delivered' || o.status === 'Completed'
    return true
  })

  return (
    <div className="my-orders-container">
      {/* Header */}
      <div className="my-orders-header">
        <div>
          <h1 className="orders-title">
            <ShoppingBag className="title-icon" size={28} />
            {t.title}
          </h1>
          <p className="orders-subtitle">{t.subtitle}</p>
        </div>
        {onBack && (
          <button className="btn-back" onClick={onBack}>
            <ArrowLeft size={16} />
            {t.back}
          </button>
        )}
      </div>

      {/* Direct Payment Notice Banner */}
      <div className="direct-payment-notice">
        <Info size={20} className="notice-icon" />
        <span>{t.directPaymentNotice}</span>
      </div>

      {/* Filter Tabs */}
      <div className="orders-filter-tabs">
        <button
          className={`filter-tab ${activeTabFilter === 'All' ? 'active' : ''}`}
          onClick={() => setActiveTabFilter('All')}
        >
          {isTamil ? 'அனைத்து ஆர்டர்கள்' : 'All Orders'} ({orders.length})
        </button>
        <button
          className={`filter-tab ${activeTabFilter === 'Active' ? 'active' : ''}`}
          onClick={() => setActiveTabFilter('Active')}
        >
          {isTamil ? 'செயலில் உள்ளவை' : 'Active / In Transit'}
        </button>
        <button
          className={`filter-tab ${activeTabFilter === 'Completed' ? 'active' : ''}`}
          onClick={() => setActiveTabFilter('Completed')}
        >
          {isTamil ? 'நிறைவடைந்தவை' : 'Completed / Delivered'}
        </button>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="loading-state">
          <p>{isTamil ? 'ஆர்டர்கள் ஏற்றப்படுகின்றன...' : 'Loading orders...'}</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="empty-state-card">
          <PackageCheck size={40} className="empty-icon" />
          <p>{t.noOrders}</p>
        </div>
      ) : (
        <div className="orders-cards-list">
          {filteredOrders.map((order) => {
            const currentStatus = order.status || 'Accepted'
            const currentPayment = order.paymentStatus || 'Pending'

            return (
              <div key={order.id} className="order-manage-card">
                {/* Top Info Bar */}
                <div className="order-top-bar">
                  <div className="order-buyer-name-group">
                    <Building2 size={18} className="buyer-icon" />
                    <span className="order-buyer-name">{order.buyer}</span>
                    <span className="order-id-chip">{order.orderNumber || `AGR-${order.id}`}</span>
                  </div>

                  <div className="order-status-badges">
                    <span className={`status-tag status-${currentStatus.toLowerCase().replace(/\s+/g, '-')}`}>
                      {currentStatus}
                    </span>
                    <span className={`payment-tag payment-${currentPayment.toLowerCase()}`}>
                      <CreditCard size={12} />
                      {currentPayment === 'Completed' ? t.completedPayment : currentPayment === 'Disputed' ? t.disputedPayment : t.pendingPayment}
                    </span>
                  </div>
                </div>

                {/* Core Order Metrics */}
                <div className="order-details-grid">
                  <div className="detail-item">
                    <span className="detail-lbl">{t.crop}</span>
                    <strong className="detail-val">{order.crop}</strong>
                  </div>
                  <div className="detail-item">
                    <span className="detail-lbl">{t.quantity}</span>
                    <strong className="detail-val">{order.quantity} kg</strong>
                  </div>
                  <div className="detail-item">
                    <span className="detail-lbl">{t.price}</span>
                    <strong className="detail-val">₹{order.price} / kg</strong>
                  </div>
                  <div className="detail-item">
                    <span className="detail-lbl">{t.amount}</span>
                    <strong className="detail-val price-highlight">
                      ₹{Number(order.amount || (order.quantity * order.price)).toLocaleString()}
                    </strong>
                  </div>
                </div>

                {/* Buyer Delivery Address & Contact (Essential Visibility) */}
                <div className="delivery-contact-panel">
                  {order.buyerPhone && (
                    <div className="contact-line">
                      <Phone size={15} className="contact-icon" />
                      <span>{t.buyerContact}: <strong>{order.buyerPhone}</strong></span>
                    </div>
                  )}

                  {order.deliveryAddress && (
                    <div className="address-line">
                      <MapPin size={15} className="address-icon" />
                      <div className="address-text">
                        <strong>{t.deliveryAddress}:</strong> {order.deliveryAddress}
                        {order.deliveryInstructions && (
                          <div className="instructions-subtext">
                            ({order.deliveryInstructions})
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Progression & Actions Bar */}
                <div className="order-controls-bar">
                  <div className="status-progression-select">
                    <label>{t.orderStatus}:</label>
                    <select
                      value={currentStatus}
                      onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                    >
                      {orderLifecycle.map((s) => (
                        <option key={s.key} value={s.key}>
                          {isTamil ? s.labelTa : s.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="payment-controls">
                    {currentPayment !== 'Completed' ? (
                      <button
                        className="btn-confirm-payment"
                        onClick={() => handleUpdatePayment(order.id, 'Completed')}
                      >
                        <CheckCircle2 size={15} />
                        {t.confirmPaymentReceived}
                      </button>
                    ) : (
                      <span className="payment-confirmed-label">
                        <CheckCircle2 size={16} />
                        {isTamil ? 'பணம் உறுதிப்படுத்தப்பட்டது' : 'Payment Settled'}
                      </span>
                    )}

                    <button
                      className="btn-report-dispute"
                      onClick={() => setDisputeModalOrder(order)}
                    >
                      <AlertTriangle size={14} />
                      {t.reportIssue}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Dispute Modal */}
      {disputeModalOrder && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <div className="modal-header">
              <h3>
                <AlertCircle size={20} className="alert-red" />
                {t.reportIssue}
              </h3>
              <button className="modal-close" onClick={() => setDisputeModalOrder(null)}>✕</button>
            </div>
            <form onSubmit={handleDisputeSubmit}>
              <div className="dispute-order-summary">
                <strong>{disputeModalOrder.buyer}</strong>
                <span>{disputeModalOrder.crop} • ₹{disputeModalOrder.amount}</span>
              </div>

              <div className="form-group">
                <label>{isTamil ? 'சிக்கலின் வகை' : 'Issue Type'}</label>
                <select
                  value={disputeType}
                  onChange={(e) => setDisputeType(e.target.value)}
                >
                  <option value="Payment Issue">{isTamil ? 'பணம் பெறப்படவில்லை' : 'Payment Not Received'}</option>
                  <option value="Delivery Refusal">{isTamil ? 'வாங்குபவர் ஏற்க மறுத்தார்' : 'Buyer Refused Delivery'}</option>
                  <option value="Quality Dispute">{isTamil ? 'தரம் தொடர்பான சர்ச்சை' : 'Quality Dispute'}</option>
                  <option value="Communication">{isTamil ? 'வாங்குபவரைத் தொடர்பு கொள்ள முடியவில்லை' : 'Unable to Contact Buyer'}</option>
                </select>
              </div>

              <div className="form-group">
                <label>{isTamil ? 'விவரங்களை விவரிக்கவும்' : 'Describe Details'}</label>
                <textarea
                  rows={3}
                  value={disputeDesc}
                  onChange={(e) => setDisputeDesc(e.target.value)}
                  placeholder={isTamil ? 'சிக்கல் பற்றிய கூடுதல் தகவல்களை உள்ளிடவும்...' : 'Enter details about this order issue...'}
                  required
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setDisputeModalOrder(null)}
                >
                  {t.cancel}
                </button>
                <button type="submit" className="btn-dispute-submit">
                  {t.submitDispute}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default MyOrders
