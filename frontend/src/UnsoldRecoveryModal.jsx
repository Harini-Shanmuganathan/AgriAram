import React, { useState, useEffect } from 'react'
import { getUnsoldRecovery } from './api'
import { ShieldCheck, MapPin, IndianRupee, CheckCircle2, X, AlertCircle } from 'lucide-react'

function UnsoldRecoveryModal({ language, onClose }) {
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
        setError(err.message || (isTamil ? 'தகவல்களைப் பெற முடியவில்லை.' : 'Failed to load recovery options.'))
      } finally {
        setLoading(false)
      }
    }
    fetchRecovery()
  }, [crop])

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(16, 38, 20, 0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '16px' }}>
      <div style={{ background: '#FFFFFF', borderRadius: '14px', border: '1px solid #D4E4C8', maxWidth: '620px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 12px 32px rgba(23, 67, 31, 0.22)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #D4E4C8', paddingBottom: '14px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ color: '#17431F', margin: 0, fontSize: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={20} color="#287C3F" />
              {isTamil ? 'மீதமுள்ள பயிர்கள் மீட்பு & தீர்வுகள்' : 'Unsold Crop Recovery Options'}
            </h2>
            <small style={{ color: '#4C6750' }}>
              {isTamil ? 'உணவு பதப்படுத்தும் ஆலைகள் & குளிர்பதன கிடங்குகள்' : 'Connect with food processing units and cold storages'}
            </small>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4C6750' }}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
          {['tomato', 'onion', 'potato', 'banana'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCrop(c)}
              style={{
                flex: 1,
                minWidth: '80px',
                padding: '9px 12px',
                borderRadius: '25px',
                border: crop === c ? '1px solid #287C3F' : '1px solid #B6D2A5',
                background: crop === c ? '#287C3F' : '#FFFFFF',
                color: crop === c ? '#FFFFFF' : '#17431F',
                fontWeight: 'bold',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {error && (
          <div className="agri-alert agri-alert-error">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="agri-loading-state">
            <p>{isTamil ? 'மீட்பு வழிகள் ஏற்றப்படுகின்றன...' : 'Loading recovery options...'}</p>
          </div>
        ) : Array.isArray(recoveryData?.recommendations) && recoveryData.recommendations.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recoveryData.recommendations.map((rec, i) => (
              <div key={i} style={{ background: '#F5F8E9', border: '1px solid #D4E4C8', borderLeft: '4px solid #287C3F', borderRadius: '10px', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ background: '#E1F0B0', color: '#17431F', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 700 }}>
                    {rec.channel}
                  </span>
                  {rec.distance && (
                    <span style={{ fontSize: '12px', color: '#4C6750', fontWeight: 600 }}>
                      {rec.distance}
                    </span>
                  )}
                </div>

                <h4 style={{ margin: '6px 0', color: '#17431F', fontSize: '16px' }}>{rec.name}</h4>
                <p style={{ margin: '4px 0', fontSize: '13.5px', color: '#4C6750', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={14} /> {rec.location}
                </p>

                {rec.procurement_rate && (
                  <p style={{ margin: '6px 0', fontSize: '14px', color: '#287C3F', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <IndianRupee size={14} /> {rec.procurement_rate}
                  </p>
                )}

                {rec.shelf_life_extension && (
                  <p style={{ margin: '4px 0', fontSize: '13px', color: '#17431F' }}>
                    {isTamil ? 'சேமிப்பு நீட்டிப்பு' : 'Storage Extension'}: <strong>{rec.shelf_life_extension}</strong> ({rec.subsidy})
                  </p>
                )}

                <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#4C6750', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                  <CheckCircle2 size={14} color="#287C3F" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <span>{rec.best_for}</span>
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <button
          type="button"
          onClick={onClose}
          className="agri-btn-primary"
          style={{ width: '100%', marginTop: '18px' }}
        >
          {isTamil ? 'மூடுக' : 'Close'}
        </button>
      </div>
    </div>
  )
}

export default UnsoldRecoveryModal
