import React, { useState, useEffect } from 'react'
import { getGroupDeals, joinGroupDeal, createGroupDeal } from './api'

function GroupDealsModal({ language, role, onClose }) {
  const isTamil = language === 'ta'
  const isFarmer = role === 'Farmer'
  const defaultDealType = isFarmer ? 'selling_pool' : 'buying_pool'

  const [deals, setDeals] = useState([])
  const [loading, setLoading] = useState(false)
  const [joiningDealId, setJoiningDealId] = useState(null)
  const [joinQty, setJoinQty] = useState('')

  // Create pool
  const [showCreate, setShowCreate] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newCrop, setNewCrop] = useState('Tomato')
  const [newTargetQty, setNewTargetQty] = useState('5000')
  const [newPrice, setNewPrice] = useState('30')

  const fetchDeals = async () => {
    setLoading(true)
    try {
      const data = await getGroupDeals(defaultDealType)
      if (Array.isArray(data)) setDeals(data)
    } catch (err) {
      console.warn('Group deals API error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDeals()
  }, [])

  const handleJoin = async (dealId) => {
    if (!joinQty || Number(joinQty) <= 0) {
      alert(isTamil ? 'சரியான அளவை உள்ளிடவும்.' : 'Please enter a valid quantity.')
      return
    }

    try {
      await joinGroupDeal(dealId, Number(joinQty))
      alert(isTamil ? 'குழுவில் வெற்றிகரமாக இணைந்தீர்கள்!' : 'Successfully joined the group pool!')
      setJoiningDealId(null)
      setJoinQty('')
      fetchDeals()
    } catch (err) {
      alert(err.message || 'Failed to join group deal.')
    }
  }

  const handleCreatePool = async (e) => {
    e.preventDefault()
    if (!newTitle.trim() || Number(newTargetQty) <= 0 || Number(newPrice) <= 0) return

    try {
      await createGroupDeal({
        deal_type: defaultDealType,
        title: newTitle.trim(),
        crop_name: newCrop,
        target_quantity: Number(newTargetQty),
        target_price: Number(newPrice)
      })
      alert(isTamil ? 'புதிய குழு உருவாக்கப்பட்டது!' : 'Group pool created successfully!')
      setShowCreate(false)
      setNewTitle('')
      fetchDeals()
    } catch (err) {
      alert(err.message || 'Failed to create pool.')
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '15px' }}>
      <div style={{ background: 'white', borderRadius: '16px', maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5eee2', paddingBottom: '14px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ color: '#245c35', margin: 0, fontSize: '21px' }}>
              👥 {isFarmer ? (isTamil ? 'விவசாயிகள் குழு விற்பனை' : 'Farmer Group Selling') : (isTamil ? 'வாங்குபவர் மொத்த குழு கொள்முதல்' : 'Buyer Group Purchasing')}
            </h2>
            <small style={{ color: '#666' }}>
              {isFarmer
                ? (isTamil ? 'விளைபொருட்களை ஒன்றிணைத்து மொத்த ஆர்டர்களைப் பூர்த்தி செய்து கூடுதல் வருமானம் பெறுங்கள்' : 'Pool harvest volumes together to fulfill wholesale orders at higher rates')
                : (isTamil ? 'மற்ற வாங்குபவர்களுடன் இணைந்து மொத்த கொள்முதல் தள்ளுபடி பெறுங்கள்' : 'Pool purchase demand with other buyers for wholesale farm discounts')}
            </small>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#666' }}
          >
            ✕
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          style={{ width: '100%', padding: '11px', background: '#e8f3e9', color: '#245c35', border: '1px dashed #245c35', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginBottom: '16px' }}
        >
          {showCreate ? (isTamil ? 'ரத்து' : 'Cancel') : (isTamil ? '➕ புதிய குழுவை உருவாக்கு' : '➕ Create New Group Pool')}
        </button>

        {showCreate && (
          <form onSubmit={handleCreatePool} style={{ background: '#f8faf7', border: '1px solid #cce8ce', borderRadius: '10px', padding: '16px', marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>
              {isTamil ? 'குழுவின் தலைப்பு' : 'Pool Title'}
            </label>
            <input
              type="text"
              placeholder={isTamil ? 'உதா: வேலூர் தக்காளி விற்பனைக் குழு' : 'e.g. Vellore Tomato Farmer Bulk Pool'}
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              style={{ width: '100%', padding: '9px', borderRadius: '6px', border: '1px solid #ccc', marginBottom: '10px', boxSizing: 'border-box' }}
              required
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold' }}>{isTamil ? 'பயிர்' : 'Crop'}</label>
                <select value={newCrop} onChange={e => setNewCrop(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}>
                  <option value="Tomato">Tomato</option>
                  <option value="Onion">Onion</option>
                  <option value="Potato">Potato</option>
                  <option value="Paddy">Paddy</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold' }}>{isTamil ? 'இலக்கு அளவு (kg)' : 'Target (kg)'}</label>
                <input type="number" min="100" value={newTargetQty} onChange={e => setNewTargetQty(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 'bold' }}>{isTamil ? 'இலக்கு விலை (₹/kg)' : 'Target (₹/kg)'}</label>
                <input type="number" min="1" value={newPrice} onChange={e => setNewPrice(e.target.value)} style={{ width: '100%', padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }} required />
              </div>
            </div>

            <button type="submit" style={{ width: '100%', padding: '10px', background: '#245c35', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
              {isTamil ? 'உருவாக்குக' : 'Submit Pool'}
            </button>
          </form>
        )}

        {loading ? (
          <p style={{ textAlign: 'center', padding: '20px' }}>⏳ {isTamil ? 'ஏற்றப்படுகிறது...' : 'Loading pools...'}</p>
        ) : deals.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#666' }}>{isTamil ? 'குழுக்கள் எதுவும் இல்லை.' : 'No active group pools available.'}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {deals.map(deal => {
              const current = Number(deal.current_quantity || 0)
              const target = Number(deal.target_quantity || 1)
              const percent = Math.min(100, Math.round((current / target) * 100))

              return (
                <div key={deal.group_id} style={{ background: '#fcfdfa', border: '1px solid #e1efe0', borderRadius: '12px', padding: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, color: '#245c35', fontSize: '17px' }}>{deal.title}</h3>
                    <span style={{ background: '#dcfce7', color: '#166534', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>
                      {deal.status}
                    </span>
                  </div>

                  <p style={{ margin: '8px 0', fontSize: '13px', color: '#555' }}>
                    🌾 <strong>{deal.crop_name}</strong> | 💰 <strong>₹{deal.target_price}/kg</strong> | 📍 {deal.district || 'Tamil Nadu'}
                  </p>

                  <div style={{ marginTop: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#666', marginBottom: '4px' }}>
                      <span>{isTamil ? 'சேகரிக்கப்பட்டது' : 'Progress'}: {current} / {target} kg</span>
                      <span>{percent}%</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${percent}%`, height: '100%', background: '#22c55e' }}></div>
                    </div>
                  </div>

                  {joiningDealId === deal.group_id ? (
                    <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
                      <input
                        type="number"
                        min="1"
                        placeholder={isTamil ? 'உங்கள் பங்களிப்பு (kg)' : 'Your quantity (kg)'}
                        value={joinQty}
                        onChange={e => setJoinQty(e.target.value)}
                        style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', border: '1px solid #ccc' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleJoin(deal.group_id)}
                        style={{ padding: '8px 14px', background: '#245c35', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                      >
                        {isTamil ? 'சேர்' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setJoiningDealId(null)}
                        style={{ padding: '8px 10px', background: '#e5e7eb', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setJoiningDealId(deal.group_id)}
                      style={{ marginTop: '14px', width: '100%', padding: '10px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', fontSize: '13px' }}
                    >
                      🤝 {isFarmer ? (isTamil ? 'எனது விளைபொருளை இந்த குழுவில் சேர்க்க' : 'Add My Harvest to Pool') : (isTamil ? 'இந்த கொள்முதல் குழுவில் இணைய' : 'Join Bulk Purchase')}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          style={{ width: '100%', marginTop: '20px', padding: '12px', background: '#e5e7eb', color: '#333', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          {isTamil ? 'மூடுக' : 'Close'}
        </button>
      </div>
    </div>
  )
}

export default GroupDealsModal
