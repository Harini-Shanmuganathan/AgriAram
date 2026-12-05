import React from 'react'
import './BuyerDashboard.css'
import {
  Sprout,
  ClipboardPlus,
  Tag,
  ShoppingBag,
  Bell,
  User,
  ArrowRight
} from 'lucide-react'

function BuyerDashboard({
  language,
  buyerName,
  onBrowseCrops,
  onPostRequirement,
  onMyOffers,
  onOrders,
  onNotifications,
  onProfile
}) {
  const isTamil = language === 'ta'

  const activities = [
    {
      id: 'browseCrops',
      icon: Sprout,
      title: isTamil ? 'விளைபொருட்களைப் பார்க்க' : 'Browse Crops',
      desc: isTamil
        ? 'விவசாயிகளின் புதிய பயிர்களைப் பார்த்து, விலை மற்றும் தரத்தை ஒப்பிட்டு வாங்கவும்.'
        : 'Search fresh crops directly from farmers by location, price, quantity, and quality.',
      accent: '#2E7D32',
      action: onBrowseCrops
    },
    {
      id: 'postRequirement',
      icon: ClipboardPlus,
      title: isTamil ? 'தேவை பதிவு செய்ய' : 'Post Requirement',
      desc: isTamil
        ? 'உங்களுக்குத் தேவையான பயிர், அளவு, தேதி மற்றும் விலை வரம்பைப் பதிவிடுங்கள்.'
        : 'Publish what produce you need with quantity, target date, and price range.',
      accent: '#2E7D32',
      action: onPostRequirement
    },
    {
      id: 'myOffers',
      icon: Tag,
      title: isTamil ? 'எனது தேவைகள் & சலுகைகள்' : 'My Offers',
      desc: isTamil
        ? 'அனுப்பிய சலுகைகள் மற்றும் விவசாயிகள் அனுப்பிய எதிர் சலுகைகளைக் காண்க.'
        : 'Track pending, accepted, countered, or rejected offers and posted requirements.',
      accent: '#2E7D32',
      action: onMyOffers
    },
    {
      id: 'buyerOrders',
      icon: ShoppingBag,
      title: isTamil ? 'எனது ஆர்டர்கள்' : 'My Orders',
      desc: isTamil
        ? 'ஆர்டர் உறுதி நிலை, போக்குவரத்து மற்றும் டெலிவரியைக் கண்காணிக்கவும்.'
        : 'Track order approval, preparation, dispatch, delivery, and payments.',
      accent: '#2E7D32',
      action: onOrders
    },
    {
      id: 'buyerNotifications',
      icon: Bell,
      title: isTamil ? 'அறிவிப்புகள்' : 'Notifications',
      desc: isTamil
        ? 'விவசாயி பதில்கள் மற்றும் ஆர்டர் புதுப்பிப்புகளை உடனுக்குடன் காண்க.'
        : 'Check responses from farmers, offer updates, and delivery notifications.',
      accent: '#2E7D32',
      action: onNotifications
    },
    {
      id: 'buyerProfile',
      icon: User,
      title: isTamil ? 'என் சுயவிவரம்' : 'Buyer Profile',
      desc: isTamil
        ? 'வணிக விவரம், டெலிவரி முகவரி, புகைப்படம் மற்றும் கடவுச்சொல்லை நிர்வகிக்கவும்.'
        : 'Update your business details, delivery address, photo, and account password.',
      accent: '#2E7D32',
      action: onProfile
    }
  ]

  return (
    <div className="fd-root">
      {/* Clean Welcome Greeting (Large Banner Removed) */}
      <section className="fd-welcome-card">
        <div className="fd-welcome-top">
          <div>
            <h1 className="fd-welcome-title">
              {isTamil
                ? `வணக்கம்${buyerName ? `, ${buyerName}` : ''}!`
                : `Welcome${buyerName ? `, ${buyerName}` : ''}!`}
            </h1>
            <p className="fd-welcome-subtitle">
              {isTamil
                ? 'விவசாயிகளிடமிருந்து நேரடியாக புதிய விளைபொருட்களை வாங்குங்கள்.'
                : 'Source fresh farm produce directly from verified farmers across Tamil Nadu.'}
            </p>
          </div>
        </div>
      </section>

      <div className="fd-section-header">
        <h2>{isTamil ? 'இன்று நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?' : 'What would you like to do today?'}</h2>
        <span>
          {isTamil
            ? 'விவசாயிகளிடம் இருந்து நேரடியாக கொள்முதல் செய்வதற்கான எளிய கருவிகள்'
            : 'Simple tools for browsing harvests, posting demand, and managing orders'}
        </span>
      </div>

      <div className="fd-primary-grid">
        {activities.map((item) => {
          const IconComponent = item.icon
          return (
            <button
              key={item.id}
              type="button"
              className="fd-action-card"
              style={{ borderTop: `3px solid ${item.accent}` }}
              onClick={item.action}
            >
              <div className="fd-action-card-top">
                <div className="fd-action-icon">
                  <IconComponent size={22} />
                </div>
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <span className="fd-action-link">
                {isTamil ? 'திறக்கவும்' : 'Open'} <ArrowRight size={15} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default BuyerDashboard
