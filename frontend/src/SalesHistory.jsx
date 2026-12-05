import React, { useState, useEffect } from 'react'
import './SalesHistory.css'
import { getFarmerOrders, getMyCrops } from './api'
import {
  TrendingUp,
  CheckCircle2,
  Calendar,
  IndianRupee,
  Building2,
  AlertCircle,
  Sprout
} from 'lucide-react'

function SalesHistory({ language }) {
  const isTamil = language === 'ta'
  const [completedSales, setCompletedSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [periodFilter, setPeriodFilter] = useState('All') // 'All' | 'ThisMonth' | 'Completed'

  useEffect(() => {
    const fetchSales = async () => {
      setLoading(true)
      setError('')
      try {
        const [ordersRes, cropsRes] = await Promise.all([
          getFarmerOrders(),
          getMyCrops().catch(() => [])
        ])
        const photoByCropName = {}
        if (Array.isArray(cropsRes)) {
          cropsRes.forEach((c) => {
            if (c.cropName && c.mainPhoto && !photoByCropName[c.cropName.toLowerCase()]) {
              photoByCropName[c.cropName.toLowerCase()] = c.mainPhoto
            }
          })
        }

        if (Array.isArray(ordersRes)) {
          // Only include actual completed transactions (never pending, cancelled, or rejected)
          const completed = ordersRes.filter((o) => {
            const st = (o.status || '').toLowerCase()
            return st === 'completed' || st === 'delivered'
          })

          setCompletedSales(
            completed.map((o, idx) => {
              const cropName = o.crop || o.crop_name || 'Produce'
              const qty = Number(o.quantity) || 0
              const price = Number(o.price) || 0
              const gross = Number(o.amount) || qty * price
              return {
                id: o.id || idx,
                orderNumber: o.orderNumber || `AGR-${1000 + idx}`,
                buyer: o.buyer || 'Buyer',
                crop: cropName,
                photo: photoByCropName[cropName.toLowerCase()] || '',
                quantity: qty,
                price,
                grossAmount: gross,
                completedDate: o.createdAt ? o.createdAt.split('T')[0] : '',
                paymentStatus: o.paymentStatus || 'Completed'
              }
            })
          )
        } else {
          setCompletedSales([])
        }
      } catch (err) {
        setError(err.message || (isTamil ? 'விற்பனை வரலாற்றைப் பெற முடியவில்லை.' : 'Failed to load sales history.'))
      } finally {
        setLoading(false)
      }
    }
    fetchSales()
  }, [])

  const now = new Date()
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const filteredSales = completedSales.filter((s) => {
    if (periodFilter === 'ThisMonth') {
      return s.completedDate && s.completedDate.startsWith(currentMonthPrefix)
    }
    return true
  })

  const totalEarnings = filteredSales.reduce((sum, item) => sum + item.grossAmount, 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {/* Clear Total Earnings Card (only when completed sales exist) */}
      {completedSales.length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
          <div className="agri-card" style={{ padding: '16px 22px', display: 'flex', alignItems: 'center', gap: '14px', borderLeft: '5px solid #294B2D' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#DCE8B9', color: '#294B2D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IndianRupee size={22} />
            </div>
            <div>
              <span style={{ fontSize: '12.5px', color: 'var(--agri-text-muted)', display: 'block', fontWeight: 600 }}>
                {isTamil ? 'முடிந்த விற்பனைகளின் மொத்தத் தொகை' : 'Total Completed Sales Earnings'}
              </span>
              <strong style={{ fontSize: '24px', color: '#294B2D' }}>
                ₹{totalEarnings.toLocaleString('en-IN')}
              </strong>
            </div>
          </div>

          <div className="status-filter-tabs" style={{ marginBottom: 0 }}>
            {[
              { key: 'All', ta: 'அனைத்து விற்பனைகளும்', en: 'All Sales' },
              { key: 'ThisMonth', ta: 'இந்த மாதம்', en: 'This Month' },
              { key: 'Completed', ta: 'நிறைவடைந்தவை', en: 'Completed' }
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`filter-tab ${periodFilter === tab.key ? 'active' : ''}`}
                onClick={() => setPeriodFilter(tab.key)}
              >
                {isTamil ? tab.ta : tab.en}
              </button>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state"><p>{isTamil ? 'விற்பனை வரலாறு ஏற்றப்படுகிறது...' : 'Loading completed transactions...'}</p></div>
      ) : filteredSales.length === 0 ? (
        <div className="agri-empty-state">
          <TrendingUp size={40} color="#668343" />
          <h3>{isTamil ? 'நிறைவடைந்த விற்பனைகள் இல்லை' : 'No Completed Sales Yet'}</h3>
          <p>
            {isTamil
              ? 'நீங்கள் இன்னும் எந்த விற்பனையையும் முடிக்கவில்லை. உங்கள் நிறைவடைந்த பரிவர்த்தனைகள் இங்கே தோன்றும்.'
              : 'You have not completed any sales yet. Your completed transactions will appear here.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredSales.map((sale) => (
            <div key={sale.id} className="agri-card" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                {sale.photo ? (
                  <img src={sale.photo} alt={sale.crop} style={{ width: '58px', height: '58px', borderRadius: '10px', objectFit: 'cover', border: '1px solid var(--agri-border)' }} />
                ) : (
                  <div style={{ width: '58px', height: '58px', borderRadius: '10px', background: '#DCE8B9', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Sprout size={24} color="#294B2D" />
                  </div>
                )}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '17px', color: '#294B2D' }}>{sale.crop}</strong>
                    <span style={{ fontSize: '12px', background: '#F1E8D2', padding: '2px 8px', borderRadius: '10px', fontWeight: 700, color: '#294B2D' }}>
                      {sale.orderNumber}
                    </span>
                  </div>
                  <div style={{ fontSize: '13.5px', color: 'var(--agri-text-muted)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Building2 size={13} /> {sale.buyer}</span>
                    <span>• {sale.quantity} kg @ ₹{sale.price}/kg</span>
                    {sale.completedDate && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Calendar size={13} /> {sale.completedDate}</span>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <span style={{ fontSize: '12px', color: 'var(--agri-text-muted)', display: 'block' }}>
                  {isTamil ? 'மொத்த விற்பனைத் தொகை' : 'Gross Selling Amount'}
                </span>
                <strong style={{ fontSize: '19px', color: '#294B2D' }}>
                  ₹{sale.grossAmount.toLocaleString('en-IN')}
                </strong>
                <div style={{ marginTop: '4px' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#294B2D', background: '#DCE8B9', padding: '2px 8px', borderRadius: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle2 size={12} /> {sale.paymentStatus === 'Completed' ? (isTamil ? 'பணம் பெறப்பட்டது' : 'Paid') : sale.paymentStatus}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default SalesHistory
