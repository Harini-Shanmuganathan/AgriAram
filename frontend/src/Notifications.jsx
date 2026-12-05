import React, { useState, useEffect } from 'react'
import './Notifications.css'
import { getNotifications, markNotificationRead } from './api'
import {
  Bell,
  IndianRupee,
  Package,
  Sprout,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  ArrowRight
} from 'lucide-react'

function Notifications({ language, onNavigatePage, onNotificationsUpdated }) {
  const isTamil = language === 'ta'
  const [notifications, setNotifications] = useState([])
  const [filterMode, setFilterMode] = useState('all') // 'all' | 'unread'
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchNotifications = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getNotifications()
      if (Array.isArray(data)) {
        const mapped = data.map((n) => {
          const timeStr = n.createdAt
            ? new Date(n.createdAt).toLocaleString([], {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })
            : ''
          return {
            id: n.id,
            title: n.title,
            message: n.message,
            time: timeStr,
            type: n.type || 'general',
            isRead: Boolean(n.isRead)
          }
        })
        setNotifications(mapped)
        if (onNotificationsUpdated) {
          onNotificationsUpdated(mapped.filter((x) => !x.isRead).length)
        }
      } else {
        setNotifications([])
      }
    } catch (err) {
      setError(err.message || (isTamil ? 'அறிவிப்புகளைப் பெற முடியவில்லை.' : 'Failed to load notifications.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const handleMarkRead = async (notif) => {
    if (!notif.isRead && notif.id) {
      try {
        await markNotificationRead(notif.id)
        const updated = notifications.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n))
        setNotifications(updated)
        if (onNotificationsUpdated) {
          onNotificationsUpdated(updated.filter((x) => !x.isRead).length)
        }
      } catch {
        // ignore network hiccup
      }
    }
  }

  const resolveDestination = (type) => {
    if (type === 'offer') return { page: 'findBuyers', label: isTamil ? 'சலுகைகளைப் பார்க்க' : 'View Offers' }
    if (type === 'order' || type === 'dispute') return { page: 'myOrders', label: isTamil ? 'ஆர்டர்களைப் பார்க்க' : 'Open Orders' }
    if (type === 'crop' || type === 'unsold_recovery') return { page: 'myCrops', label: isTamil ? 'எனது பயிர்களைப் பார்க்க' : 'View My Crops' }
    if (type === 'forecast') return { page: 'priceForecast', label: isTamil ? 'விலை முன்னறிவிப்பு' : 'Check Prices' }
    return null
  }

  const renderIcon = (type) => {
    if (type === 'offer') return <IndianRupee size={20} />
    if (type === 'order') return <Package size={20} />
    if (type === 'crop' || type === 'unsold_recovery') return <Sprout size={20} />
    if (type === 'forecast') return <TrendingUp size={20} />
    if (type === 'dispute') return <AlertTriangle size={20} />
    return <Bell size={20} />
  }

  const visibleList = filterMode === 'unread'
    ? notifications.filter((n) => !n.isRead)
    : notifications

  return (
    <div>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {notifications.length > 0 && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button
            type="button"
            className={filterMode === 'all' ? 'agri-btn-primary' : 'agri-btn-secondary'}
            onClick={() => setFilterMode('all')}
          >
            {isTamil ? `அனைத்தும் (${notifications.length})` : `All (${notifications.length})`}
          </button>
          <button
            type="button"
            className={filterMode === 'unread' ? 'agri-btn-primary' : 'agri-btn-secondary'}
            onClick={() => setFilterMode('unread')}
          >
            {isTamil
              ? `படிக்காதவை (${notifications.filter((n) => !n.isRead).length})`
              : `Unread (${notifications.filter((n) => !n.isRead).length})`}
          </button>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state">
          <p>{isTamil ? 'அறிவிப்புகள் ஏற்றப்படுகின்றன...' : 'Loading notifications...'}</p>
        </div>
      ) : visibleList.length === 0 ? (
        <div className="agri-empty-state">
          <Bell size={40} color="#668343" />
          <h3>{isTamil ? 'புதிய அறிவிப்புகள் இல்லை' : 'No Notifications'}</h3>
          <p>
            {isTamil
              ? 'உங்கள் பயிர்கள் மற்றும் ஆர்டர்கள் தொடர்பான புதிய அறிவிப்புகள் இங்கே தோன்றும்.'
              : 'Updates about new buyer offers, crop expiry reminders, and order changes will appear here.'}
          </p>
        </div>
      ) : (
        <div className="notif-list">
          {visibleList.map((item, index) => {
            const dest = resolveDestination(item.type)
            return (
              <div
                className={`notif-card ${item.isRead ? 'read' : ''}`}
                key={item.id || index}
                onClick={() => handleMarkRead(item)}
              >
                <div className={`notif-icon-wrap ${item.type}`}>
                  {renderIcon(item.type)}
                </div>

                <div className="notif-body">
                  <h3>{item.title}</h3>
                  <p>{item.message}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px', flexWrap: 'wrap' }}>
                    {item.time && <span className="notif-time">{item.time}</span>}
                    {dest && onNavigatePage && (
                      <button
                        type="button"
                        className="agri-btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '12px' }}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleMarkRead(item)
                          onNavigatePage(dest.page)
                        }}
                      >
                        {dest.label} <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {!item.isRead && (
                  <span className="notif-new-pill">
                    {isTamil ? 'புதியது' : 'New'}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Notifications
