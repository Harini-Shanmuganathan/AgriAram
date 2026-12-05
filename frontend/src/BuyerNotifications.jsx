import React, { useState, useEffect } from 'react'
import './Notifications.css'
import { getNotifications, markNotificationRead } from './api'
import { Bell, IndianRupee, Package, ClipboardList, AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react'

function BuyerNotifications({ language, onNavigatePage, onNotificationsUpdated }) {
  const isTamil = language === 'ta'
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getNotifications()
        if (Array.isArray(data)) {
          const mapped = data.map((n) => ({
            id: n.id,
            title: n.title,
            message: n.message,
            time: n.createdAt ? new Date(n.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '',
            type: n.type || 'general',
            isRead: Boolean(n.isRead)
          }))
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
      } catch {}
    }
  }

  const resolveDestination = (type) => {
    if (type === 'offer' || type === 'requirement') return { page: 'myBuyerOffers', label: isTamil ? 'சலுகைகள் பார்க்க' : 'View Offers' }
    if (type === 'order' || type === 'dispute') return { page: 'buyerOrders', label: isTamil ? 'ஆர்டர்கள் பார்க்க' : 'Open Orders' }
    return null
  }

  const renderIcon = (type) => {
    if (type === 'offer') return <IndianRupee size={20} />
    if (type === 'order') return <Package size={20} />
    if (type === 'requirement') return <ClipboardList size={20} />
    if (type === 'dispute') return <AlertTriangle size={20} />
    return <Bell size={20} />
  }

  return (
    <div>
      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state"><p>{isTamil ? 'அறிவிப்புகள் ஏற்றப்படுகின்றன...' : 'Loading notifications...'}</p></div>
      ) : notifications.length === 0 ? (
        <div className="agri-empty-state">
          <Bell size={40} color="#668343" />
          <h3>{isTamil ? 'புதிய அறிவிப்புகள் இல்லை' : 'No Notifications Yet'}</h3>
          <p>{isTamil ? 'உங்கள் தேவைகள், சலுகைகள் மற்றும் ஆர்டர்கள் தொடர்பான அறிவிப்புகள் இங்கே தோன்றும்.' : 'Updates on your posted requirements, offers, and orders will appear here.'}</p>
        </div>
      ) : (
        <div className="notif-list">
          {notifications.map((item, idx) => {
            const dest = resolveDestination(item.type)
            return (
              <div className={`notif-card ${item.isRead ? 'read' : ''}`} key={item.id || idx} onClick={() => handleMarkRead(item)}>
                <div className={`notif-icon-wrap ${item.type}`}>{renderIcon(item.type)}</div>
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
                {!item.isRead && <span className="notif-new-pill">{isTamil ? 'புதியது' : 'New'}</span>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default BuyerNotifications
