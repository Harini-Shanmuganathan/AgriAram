import React, { useState, useEffect } from 'react'
import './BuyerNotifications.css'
import { getNotifications, markNotificationRead } from './api'

function BuyerNotifications({ language, onBack }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)

  const content = {
    en: {
      title: 'Notifications',
      subtitle: 'Stay updated about your purchases and market updates',
      back: 'Back to Dashboard',
      today: 'Today',
      yesterday: 'Yesterday',
      empty: 'You have no notifications right now',
      loadingText: 'Loading notifications...'
    },
    ta: {
      title: 'அறிவிப்புகள்',
      subtitle: 'உங்கள் வாங்குதல்கள் மற்றும் புதிய விளைபொருட்கள் பற்றிய நேரலை தகவல்கள்',
      back: 'முகப்புக்குச் செல்ல',
      today: 'இன்று',
      yesterday: 'நேற்று',
      empty: 'அறிவிப்புகள் எதுவும் இல்லை',
      loadingText: 'அறிவிப்புகள் ஏற்றப்படுகிறது...'
    }
  }

  const t = content[language] || content.en

  const defaultSampleNotifications = [
    {
      id: 1,
      icon: '✅',
      title: language === 'ta' ? 'ஆர்டர் ஏற்றுக்கொள்ளப்பட்டது' : 'Order Accepted',
      message: language === 'ta'
        ? 'உங்கள் தக்காளி ஆர்டரை விவசாயி ஏற்றுக்கொண்டார்.'
        : 'The farmer has accepted your tomato order.',
      time: t.today,
      type: 'success',
      isRead: false
    },
    {
      id: 2,
      icon: '🚚',
      title: language === 'ta' ? 'ஆர்டர் செயல்பாட்டில் உள்ளது' : 'Order Processing',
      message: language === 'ta'
        ? 'உங்கள் வெங்காய ஆர்டர் தயாராகி வருகிறது.'
        : 'Your onion order is being prepared.',
      time: t.today,
      type: 'info',
      isRead: true
    },
    {
      id: 3,
      icon: '🌾',
      title: language === 'ta' ? 'புதிய பயிர்கள் கிடைக்கின்றன' : 'New Crops Available',
      message: language === 'ta'
        ? 'உங்கள் பகுதியில் புதிய பயிர்கள் விற்பனைக்கு உள்ளன.'
        : 'New crops are available for purchase in your area.',
      time: t.yesterday,
      type: 'crop',
      isRead: true
    },
    {
      id: 4,
      icon: '⭐',
      title: language === 'ta' ? 'ஆர்டர் வழங்கப்பட்டது' : 'Order Delivered',
      message: language === 'ta'
        ? 'உங்கள் உருளைக்கிழங்கு ஆர்டர் வழங்கப்பட்டது.'
        : 'Your potato order has been delivered.',
      time: t.yesterday,
      type: 'success',
      isRead: true
    }
  ]

  useEffect(() => {
    const fetchNotifs = async () => {
      setLoading(true)
      try {
        const data = await getNotifications()
        if (Array.isArray(data) && data.length > 0) {
          const mapped = data.map(n => {
            let icon = '🔔'
            let type = 'info'
            if (n.type === 'order') { icon = '✅'; type = 'success' }
            else if (n.type === 'offer') { icon = '💰'; type = 'info' }
            else if (n.type === 'crop') { icon = '🌾'; type = 'crop' }
            else if (n.type === 'dispute') { icon = '⚠️'; type = 'error' }

            let timeStr = n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : t.today
            return {
              id: n.id,
              icon,
              title: n.title,
              message: n.message,
              time: timeStr,
              type,
              isRead: n.isRead
            }
          })
          setNotifications(mapped)
        } else {
          setNotifications(defaultSampleNotifications)
        }
      } catch (err) {
        console.warn('API error:', err)
        setNotifications(defaultSampleNotifications)
      } finally {
        setLoading(false)
      }
    }
    fetchNotifs()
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
    <div className="buyer-notifications-page">
      <div className="buyer-notifications-header">
        <div>
          <h1>🔔 {t.title}</h1>
          <p>{t.subtitle}</p>
        </div>

        <button
          className="buyer-notifications-back"
          onClick={onBack}
        >
          ← {t.back}
        </button>
      </div>

      <div className="buyer-notifications-list">
        {loading ? (
          <div className="buyer-notifications-empty">{t.loadingText}</div>
        ) : notifications.length === 0 ? (
          <div className="buyer-notifications-empty">{t.empty}</div>
        ) : (
          notifications.map(notification => (
            <div
              className={`buyer-notification-card ${notification.type}`}
              key={notification.id}
              onClick={() => handleCardClick(notification)}
              style={{ cursor: 'pointer' }}
            >
              <div className="buyer-notification-icon">
                {notification.icon}
              </div>

              <div className="buyer-notification-content">
                <h3>{notification.title}</h3>
                <p>{notification.message}</p>
                <span>{notification.time}</span>
              </div>

              {!notification.isRead && (
                <span style={{ background: '#dcfce7', color: '#166534', padding: '4px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>
                  {language === 'ta' ? 'புதியது' : 'New'}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

export default BuyerNotifications
