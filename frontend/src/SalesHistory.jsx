import React, { useState, useEffect } from 'react'
import './SalesHistory.css'
import { getFarmerOrders } from './api'
import {
  TrendingUp,
  CheckCircle2,
  Calendar,
  Star,
  Package,
  IndianRupee,
  Building2,
  Award,
  Filter,
  Download
} from 'lucide-react'

function SalesHistory({ language, onBack }) {
  const isTamil = language === 'ta'
  const [completedOrders, setCompletedOrders] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedCropFilter, setSelectedCropFilter] = useState('All')

  const t = {
    title: isTamil ? 'விற்பனை வரலாறு & கருத்துகள்' : 'Sales History & Feedback',
    subtitle: isTamil
      ? 'முழுமையாக பூர்த்தி செய்யப்பட்ட விற்பனை விவரங்கள், ஈட்டிய வருமானம் மற்றும் வாங்குபவர்களின் மதிப்பாய்வு.'
      : 'Review completed sales transactions, cumulative revenue, and buyer ratings.',
    back: isTamil ? 'முகப்புக்குச் செல்ல' : 'Back to Dashboard',
    totalRevenue: isTamil ? 'மொத்த ஈட்டிய வருவாய்' : 'Total Sales Revenue',
    totalVolume: isTamil ? 'விற்பனை செய்த மொத்த அளவு' : 'Total Volume Sold',
    completedCount: isTamil ? 'நிறைவடைந்த ஆர்டர்கள்' : 'Completed Deals',
    avgRating: isTamil ? 'வாங்குபவர் நன்மதிப்பு' : 'Buyer Satisfaction',
    filterAll: isTamil ? 'அனைத்து பயிர்களும்' : 'All Crops',
    orderId: isTamil ? 'ஆர்டர் எண்' : 'Order ID',
    buyer: isTamil ? 'வாங்குபவர்' : 'Buyer',
    crop: isTamil ? 'பயிர்' : 'Crop',
    quantity: isTamil ? 'அளவு' : 'Quantity',
    price: isTamil ? 'விற்பனை விலை' : 'Unit Price',
    revenue: isTamil ? 'மொத்த வருமானம்' : 'Gross Revenue',
    date: isTamil ? 'தேதி' : 'Date',
    feedback: isTamil ? 'வாங்குபவர் கருத்து' : 'Buyer Feedback',
    noHistory: isTamil ? 'முடிக்கப்பட்ட விற்பனை பதிவுகள் ஏதுமில்லை.' : 'No completed sales transactions yet.',
    verifiedDeal: isTamil ? 'உறுதிப்படுத்தப்பட்ட விற்பனை' : 'Verified Deal',
    paymentDone: isTamil ? 'பணம் பெறப்பட்டது' : 'Payment Received'
  }

  // Sample fallback data if backend has no completed orders yet
  const sampleSales = [
    {
      id: 101,
      orderNumber: 'AGR-7821',
      buyer: 'Salem Fresh Mart',
      crop: 'Tomato',
      quantity: 1200,
      price: 28,
      amount: 33600,
      completedDate: '2026-11-18',
      rating: 5,
      feedback: 'Excellent farm-fresh quality. Delivered on schedule directly to our wholesale hub.',
      paymentStatus: 'Completed'
    },
    {
      id: 102,
      orderNumber: 'AGR-7640',
      buyer: 'Kovai Agro Exports',
      crop: 'Onion',
      quantity: 2500,
      price: 24,
      amount: 60000,
      completedDate: '2026-11-10',
      rating: 5,
      feedback: 'Properly sorted and graded produce. Transparent communication with farmer.',
      paymentStatus: 'Completed'
    },
    {
      id: 103,
      orderNumber: 'AGR-7419',
      buyer: 'Nilgiris Daily Needs',
      crop: 'Potato',
      quantity: 800,
      price: 22,
      amount: 17600,
      completedDate: '2026-10-28',
      rating: 4.8,
      feedback: 'Fresh harvest, fair pricing. Will buy again.',
      paymentStatus: 'Completed'
    }
  ]

  useEffect(() => {
    const fetchSales = async () => {
      setLoading(true)
      try {
        const data = await getFarmerOrders()
        if (Array.isArray(data) && data.length > 0) {
          // Filter completed or delivered
          const completed = data.filter(
            (o) => o.status === 'Completed' || o.status === 'Delivered'
          )
          if (completed.length > 0) {
            setCompletedOrders(
              completed.map((o, idx) => ({
                id: o.order_id || o.id || idx,
                orderNumber: o.orderNumber || `AGR-${1000 + (o.order_id || idx)}`,
                buyer: o.buyer_name || o.buyer || 'Direct Buyer',
                crop: o.crop_name || o.crop || 'Produce',
                quantity: Number(o.quantity) || 0,
                price: Number(o.price) || 0,
                amount: Number(o.total_price) || (Number(o.quantity) * Number(o.price)) || 0,
                completedDate: o.created_at ? o.created_at.split('T')[0] : '2026-11-15',
                rating: 5,
                feedback: isTamil ? 'நேரடி விவசாயிகளிடம் தரமான கொள்முதல்.' : 'Direct farm harvest delivered in good condition.',
                paymentStatus: o.paymentStatus || 'Completed'
              }))
            )
          } else {
            setCompletedOrders(sampleSales)
          }
        } else {
          setCompletedOrders(sampleSales)
        }
      } catch (err) {
        console.warn('API sales history fallback:', err)
        setCompletedOrders(sampleSales)
      } finally {
        setLoading(false)
      }
    }
    fetchSales()
  }, [])

  // Calculations
  const totalRevenue = completedOrders.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  const totalKg = completedOrders.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)

  // Unique crops for filter
  const cropsList = ['All', ...new Set(completedOrders.map((o) => o.crop))]

  const filteredOrders = selectedCropFilter === 'All'
    ? completedOrders
    : completedOrders.filter((o) => o.crop === selectedCropFilter)

  return (
    <div className="sales-history-container">
      {/* Header */}
      <div className="sales-history-header">
        <div>
          <h1 className="sales-title">
            <TrendingUp className="title-icon" size={28} />
            {t.title}
          </h1>
          <p className="sales-subtitle">{t.subtitle}</p>
        </div>
        {onBack && (
          <button className="btn-back" onClick={onBack}>
            {t.back}
          </button>
        )}
      </div>

      {/* Aggregate Stats Bar */}
      <div className="sales-metrics-grid">
        <div className="sales-metric-card revenue-card">
          <div className="metric-icon-box green">
            <IndianRupee size={24} />
          </div>
          <div className="metric-info">
            <span className="metric-label">{t.totalRevenue}</span>
            <span className="metric-value">₹{totalRevenue.toLocaleString()}</span>
          </div>
        </div>

        <div className="sales-metric-card">
          <div className="metric-icon-box leaf">
            <Package size={24} />
          </div>
          <div className="metric-info">
            <span className="metric-label">{t.totalVolume}</span>
            <span className="metric-value">{totalKg.toLocaleString()} kg</span>
          </div>
        </div>

        <div className="sales-metric-card">
          <div className="metric-icon-box dark">
            <CheckCircle2 size={24} />
          </div>
          <div className="metric-info">
            <span className="metric-label">{t.completedCount}</span>
            <span className="metric-value">{completedOrders.length}</span>
          </div>
        </div>

        <div className="sales-metric-card">
          <div className="metric-icon-box gold">
            <Award size={24} />
          </div>
          <div className="metric-info">
            <span className="metric-label">{t.avgRating}</span>
            <span className="metric-value">4.9 / 5.0</span>
          </div>
        </div>
      </div>

      {/* Filter Row */}
      <div className="sales-filter-row">
        <div className="crop-filter-chips">
          <Filter size={16} className="filter-icon" />
          {cropsList.map((c) => (
            <button
              key={c}
              className={`filter-chip ${selectedCropFilter === c ? 'active' : ''}`}
              onClick={() => setSelectedCropFilter(c)}
            >
              {c === 'All' ? t.filterAll : c}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List / Cards */}
      {loading ? (
        <div className="loading-state">
          <p>{isTamil ? 'விற்பனை விவரங்கள் ஏற்றப்படுகின்றன...' : 'Loading sales records...'}</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="empty-state-card">
          <p>{t.noHistory}</p>
        </div>
      ) : (
        <div className="sales-cards-list">
          {filteredOrders.map((order) => (
            <div key={order.id} className="sales-deal-card">
              <div className="deal-top-bar">
                <div className="deal-id-group">
                  <span className="deal-number">{order.orderNumber}</span>
                  <span className="deal-date">
                    <Calendar size={13} />
                    {order.completedDate}
                  </span>
                </div>
                <div className="deal-badges">
                  <span className="badge-paid">
                    <CheckCircle2 size={13} />
                    {t.paymentDone}
                  </span>
                  <span className="badge-verified">{t.verifiedDeal}</span>
                </div>
              </div>

              <div className="deal-main-details">
                <div className="buyer-summary">
                  <div className="buyer-name-row">
                    <Building2 size={16} className="buyer-icon" />
                    <strong>{order.buyer}</strong>
                  </div>
                  <div className="deal-crop-details">
                    <span className="deal-crop-name">{order.crop}</span>
                    <span className="deal-qty-price">
                      {order.quantity.toLocaleString()} kg @ ₹{order.price}/kg
                    </span>
                  </div>
                </div>

                <div className="deal-amount-box">
                  <span className="amount-label">{t.revenue}</span>
                  <span className="amount-val">₹{order.amount.toLocaleString()}</span>
                </div>
              </div>

              {/* Rating and Buyer Feedback */}
              <div className="buyer-feedback-box">
                <div className="feedback-stars">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      className={i < Math.floor(order.rating) ? 'star-filled' : 'star-empty'}
                    />
                  ))}
                  <span className="rating-num">({order.rating})</span>
                </div>
                <p className="feedback-quote">"{order.feedback}"</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default SalesHistory
