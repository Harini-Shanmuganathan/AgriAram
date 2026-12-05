import React, { useState, useEffect } from 'react'
import { getUnsoldRecovery } from './api'
import { ShieldCheck, MapPin, IndianRupee, CheckCircle2, AlertCircle } from 'lucide-react'

const RECOVERY_CROPS = [
  { key: 'tomato', en: 'Tomato', ta: 'தக்காளி' },
  { key: 'onion', en: 'Onion', ta: 'வெங்காயம்' },
  { key: 'potato', en: 'Potato', ta: 'உருளைக்கிழங்கு' },
  { key: 'banana', en: 'Banana', ta: 'வாழை' }
]

function UnsoldRecoveryPage({ language }) {
  const isTamil = language === 'ta'
  const [crop, setCrop] = useState('tomato')
  const [recoveryData, setRecoveryData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchRecovery = async () => {
      setLoading(true)
      setError('')
      try {
        const data = await getUnsoldRecovery(crop)
        setRecoveryData(data)
      } catch (err) {
        setError(err.message || (isTamil ? 'மீட்பு தகவல்களைப் பெற முடியவில்லை.' : 'Failed to load recovery channels.'))
      } finally {
        setLoading(false)
      }
    }
    fetchRecovery()
  }, [crop])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="agri-card" style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {RECOVERY_CROPS.map((c) => {
          const active = crop === c.key
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setCrop(c.key)}
              style={{
                padding: '9px 18px',
                borderRadius: '25px',
                border: active ? '1px solid #287C3F' : '1px solid var(--agri-border-strong)',
                background: active ? '#287C3F' : '#FFFFFF',
                color: active ? '#FFFFFF' : '#17431F',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer'
              }}
            >
              {isTamil ? c.ta : c.en}
            </button>
          )
        })}
      </div>

      {error && (
        <div className="agri-alert agri-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="agri-loading-state">
          <p>{isTamil ? 'மீட்பு வழிகள் தேடப்படுகின்றன...' : 'Loading unsold crop recovery options...'}</p>
        </div>
      ) : Array.isArray(recoveryData?.recommendations) && recoveryData.recommendations.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {recoveryData.recommendations.map((rec, i) => (
            <div key={i} className="agri-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '4px solid #287C3F' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ background: '#E1F0B0', color: '#17431F', padding: '4px 10px', borderRadius: '14px', fontSize: '12px', fontWeight: 700 }}>
                  {rec.channel}
                </span>
                {rec.distance && (
                  <span style={{ fontSize: '12px', color: 'var(--agri-text-muted)', fontWeight: 600 }}>
                    {rec.distance}
                  </span>
                )}
              </div>

              <h3 style={{ margin: '4px 0 0', fontSize: '17px', color: 'var(--agri-forest-deep)' }}>
                {rec.name}
              </h3>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', color: 'var(--agri-text-muted)' }}>
                <MapPin size={14} />
                <span>{rec.location}</span>
              </div>

              {rec.procurement_rate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: '#287C3F' }}>
                  <IndianRupee size={15} />
                  <span>{rec.procurement_rate}</span>
                </div>
              )}

              {rec.shelf_life_extension && (
                <div style={{ fontSize: '13.5px', color: '#17431F', background: '#F5F8E9', padding: '8px 10px', borderRadius: '8px' }}>
                  {isTamil ? 'சேமிப்பு நீட்டிப்பு:' : 'Shelf-life extension:'} <strong>{rec.shelf_life_extension}</strong>
                  {rec.subsidy ? ` (${rec.subsidy})` : ''}
                </div>
              )}

              {rec.best_for && (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '13px', color: 'var(--agri-text-muted)', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #EDF4E6' }}>
                  <CheckCircle2 size={15} color="#287C3F" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{rec.best_for}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="agri-empty-state">
          <ShieldCheck size={34} color="#287C3F" />
          <p>{isTamil ? 'தற்போது மீட்பு தகவல்கள் இல்லை.' : 'No recovery channels available right now.'}</p>
        </div>
      )}
    </div>
  )
}

export default UnsoldRecoveryPage
