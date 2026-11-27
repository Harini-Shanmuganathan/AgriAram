import React, { useState, useEffect } from 'react'
import { getUnsoldRecovery } from './api'

function UnsoldRecoveryModal({ language, onClose }) {
  const isTamil = language === 'ta'
  const [crop, setCrop] = useState('tomato')
  const [recoveryData, setRecoveryData] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchRecovery = async () => {
      setLoading(true)
      try {
        const data = await getUnsoldRecovery(crop)
        setRecoveryData(data)
      } catch (err) {
        console.warn('Recovery API error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchRecovery()
  }, [crop])

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '15px' }}>
      <div style={{ background: 'white', borderRadius: '16px', maxWidth: '620px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5eee2', paddingBottom: '14px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ color: '#245c35', margin: 0, fontSize: '21px' }}>
              🛡️ {isTamil ? 'மீதமுள்ள பயிர்கள் மீட்பு & இழப்பு தவிர்ப்பு' : 'Unsold Crop Recovery & Loss Prevention'}
            </h2>
            <small style={{ color: '#666' }}>
              {isTamil ? 'விளைபொருள் வீணாவதைத் தடுக்க உணவு பதப்படுத்துதல் & உடனடி தீர்வுகள்' : 'Connect with food processing hubs, cold storages & bulk flash-sales'}
            </small>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#666' }}
          >
            ✕
          </button>
        </div>

        {/* Crop Selector */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          {['tomato', 'onion', 'potato', 'banana'].map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setCrop(c)}
              style={{
                flex: 1,
                padding: '8px',
                borderRadius: '8px',
                border: 'none',
                background: crop === c ? '#245c35' : '#f0f7ed',
                color: crop === c ? 'white' : '#245c35',
                fontWeight: 'bold',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ textAlign: 'center', padding: '20px' }}>⏳ {isTamil ? 'மீட்பு வழிகள் கணிக்கப்படுகின்றன...' : 'Loading recovery channels...'}</p>
        ) : recoveryData?.recommendations ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {recoveryData.recommendations.map((rec, i) => (
              <div key={i} style={{ background: '#fdfbf7', border: '1px solid #fed7aa', borderRadius: '12px', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <strong style={{ color: '#c2410c', fontSize: '15px' }}>{rec.channel}</strong>
                  {rec.distance && (
                    <span style={{ fontSize: '12px', color: '#7c2d12', background: '#ffedd5', padding: '3px 8px', borderRadius: '10px' }}>
                      📍 {rec.distance}
                    </span>
                  )}
                </div>

                <h4 style={{ margin: '4px 0 8px', color: '#245c35' }}>{rec.name}</h4>
                <p style={{ margin: '4px 0', fontSize: '13px', color: '#555' }}>
                  📍 {rec.location}
                </p>

                {rec.procurement_rate && (
                  <p style={{ margin: '4px 0', fontSize: '14px', color: '#166534', fontWeight: 'bold' }}>
                    💵 {isTamil ? 'கொள்முதல் விலை' : 'Procurement Rate'}: {rec.procurement_rate}
                  </p>
                )}

                {rec.shelf_life_extension && (
                  <p style={{ margin: '4px 0', fontSize: '13px', color: '#0369a1' }}>
                    ❄️ {isTamil ? 'சேமிப்பு ஆயுள் நீட்டிப்பு' : 'Storage Extension'}: {rec.shelf_life_extension} ({rec.subsidy})
                  </p>
                )}

                <p style={{ margin: '6px 0 0', fontSize: '13px', color: '#666', fontStyle: 'italic' }}>
                  ✓ {rec.best_for}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          style={{ width: '100%', marginTop: '20px', padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          {isTamil ? 'சரி' : 'Close'}
        </button>
      </div>
    </div>
  )
}

export default UnsoldRecoveryModal
