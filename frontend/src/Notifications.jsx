import React, { useState, useEffect } from 'react'
import './Notifications.css'
import Logo from './Logo'
import { getNotifications, markNotificationRead } from './api'

function Notifications({ language, onBack }) {
  const isTamil = language === 'ta'
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)

  const sampleNotifications = [
    {
      id: 1,
      icon: '💰',
      title: isTamil ? 'புதிய வாங்குபவர் சலுகை' : 'New Buyer Offer',
      message: isTamil
        ? 'Fresh Market உங்கள் தக்காளிக்கு புதிய விலை வழங்கியுள்ளது.'
        : 'Fresh Market has made a new offer for your tomatoes.',
      time: isTamil ? '10 நிமிடங்களுக்கு முன்பு' : '10 minutes ago',
      type: 'offer',
      isRead: false
    },
    {
      id: 2,
      icon: '🤝',
      title: isTamil ? 'சலுகை ஏற்கப்பட்டது' : 'Offer Accepted',
      message: isTamil
        ? 'உங்கள் விளைபொருளுக்கான வாங்குபவர் சலுகை ஏற்கப்பட்டது.'
        : 'A buyer offer for your crop has been accepted.',
      time: isTamil ? '1 மணி நேரத்திற்கு முன்பு' : '1 hour ago',
      type: 'accepted',
      isRead: true
    },
    {
      id: 3,
      icon: '📦',
      title: isTamil ? 'ஆர்டர் செயலாக்கத்தில் உள்ளது' : 'Order Processing',
      message: isTamil
        ? 'உங்கள் ஆர்டர் செயலாக்கத்தில் உள்ளது.'
        : 'Your order is currently being processed.',
      time: isTamil ? 'நேற்று' : 'Yesterday',
      type: 'processing',
      isRead: true
    },
    {
      id: 4,
      icon: '🚚',
      title: isTamil ? 'ஆர்டர் வழங்கப்பட்டது' : 'Order Delivered',
      message: isTamil
        ? 'உங்கள் விளைபொருள் வாங்குபவரிடம் வழங்கப்பட்டது.'
        : 'Your crop has been delivered to the buyer.',
      time: isTamil ? '2 நாட்களுக்கு முன்பு' : '2 days ago',
      type: 'delivered',
      isRead: true
    }
  ]

  useEffect(() => {
    const fetchNotifications = async () => {
      setLoading(true)
      try {
        const data = await getNotifications()
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map(n => {
            let icon = '🔔'
            if (n.type === 'offer') icon = '💰'
            else if (n.type === 'order') icon = '📦'
            else if (n.type === 'crop') icon = '🌾'
            else if (n.type === 'dispute') icon = '⚠️'

            let timeStr = n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recent'
            return {
              id: n.id,
              icon,
              title: n.title,
              message: n.message,
              time: timeStr,
              type: n.type,
              isRead: n.isRead
            }
          })
          setNotifications(mapped)
        } else {
          setNotifications(sampleNotifications)
        }
      } catch (err) {
        console.warn('API error, using sample notifications:', err)
        setNotifications(sampleNotifications)
      } finally {
        setLoading(false)
      }
    }
    fetchNotifications()
  }, [])

  const handleCardClick = async (notif) => {
    if (!notif.isRead && notif.id) {
      try {
        await markNotificationRead(notif.id)
      } catch {
        // quiet
      }
      setNotifications(prev =>
        prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n)
      )
    }
  }

  return (
    <div className="notifications-page">
      <header className="notifications-header">
        <Logo variant="dark" size="sm" />
        <button onClick={onBack}>
          {isTamil ? '← திரும்ப' : '← Back'}
        </button>
      </header>

      <main className="notifications-container">
        <div className="notifications-heading">
          <span>🔔</span>
          <div>
            <h1>
              {isTamil ? 'அறிவிப்புகள்' : 'Notifications'}
            </h1>
            <p>
              {isTamil
                ? 'உங்கள் விவசாய விற்பனை தொடர்பான நேரலை அறிவிப்புகள்'
                : 'Live updates about your farming activities and marketplace'}
            </p>
          </div>
        </div>

        {loading ? (
          <p>{isTamil ? 'அறிவிப்புகள் ஏற்றப்படுகிறது...' : 'Loading notifications...'}</p>
        ) : (
          <div className="notification-list">
            {notifications.map((item, index) => (
              <div
                className="notification-card"
                key={item.id || index}
                onClick={() => handleCardClick(item)}
                style={{ cursor: 'pointer' }}
              >
                <div className={`notification-icon ${item.type}`}>
                  {item.icon}
                </div>

                <div className="notification-details">
                  <h3>{item.title}</h3>
                  <p>{item.message}</p>
                  <span>{item.time}</span>
                </div>

                {!item.isRead && (
                  <span className="notification-new">
                    {isTamil ? 'புதியது' : 'New'}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}

        <p className="notification-note">
          {isTamil
            ? 'அனைத்து புதிய அறிவிப்புகளும் தானாகவே புதுப்பிக்கப்படும்.'
            : 'All real-time notifications are automatically synced with your account.'}
        </p>
      </main>
    </div>
  )
}

export default Notifications
