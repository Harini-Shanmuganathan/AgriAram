import React, { useState } from 'react'

function SellingAssistantModal({ language, onClose }) {
  const isTamil = language === 'ta'

  const [quantity, setQuantity] = useState('1000')
  const [sellingPrice, setSellingPrice] = useState('32')
  const [distanceKm, setDistanceKm] = useState('25')
  const [vehicleType, setVehicleType] = useState('mini') // auto, mini, truck
  const [packingCostPerKg, setPackingCostPerKg] = useState('0.5')

  const q = Number(quantity) || 0
  const p = Number(sellingPrice) || 0
  const d = Number(distanceKm) || 0
  const packRate = Number(packingCostPerKg) || 0

  // Calculations
  const grossRevenue = q * p

  let transportRate = 12
  let baseCharge = 200
  if (vehicleType === 'auto') {
    transportRate = 10
    baseCharge = 150
  } else if (vehicleType === 'truck') {
    transportRate = 22
    baseCharge = 500
  }
  const transportCost = baseCharge + (d * transportRate)
  const packagingCost = q * packRate
  const totalExpenses = transportCost + packagingCost
  const netReturn = grossRevenue - totalExpenses
  const netPerKg = q > 0 ? (netReturn / q).toFixed(2) : '0'

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1200, padding: '15px' }}>
      <div style={{ background: 'white', borderRadius: '16px', maxWidth: '580px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e5eee2', paddingBottom: '14px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ color: '#245c35', margin: 0, fontSize: '21px' }}>
              🧮 {isTamil ? 'ஸ்மார்ட் விற்பனை வருவாய் கணக்கீடு' : 'Smart Crop Selling Assistant'}
            </h2>
            <small style={{ color: '#666' }}>
              {isTamil ? 'செலவுகளைக் கழித்து உண்மையான நிகர லாபத்தைக் கணக்கிடுங்கள்' : 'Calculate gross revenue, expenses, and net profit'}
            </small>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#666' }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '18px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#245c35', marginBottom: '5px' }}>
              {isTamil ? 'அறுவடை அளவு (கிலோ)' : 'Harvest Quantity (kg)'}
            </label>
            <input
              type="number"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#245c35', marginBottom: '5px' }}>
              {isTamil ? 'விற்பனை விலை (₹/கிலோ)' : 'Offered Price (₹/kg)'}
            </label>
            <input
              type="number"
              value={sellingPrice}
              onChange={e => setSellingPrice(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#245c35', marginBottom: '5px' }}>
              {isTamil ? 'சந்தை தூரம் (கி.மீ)' : 'Mandi Distance (km)'}
            </label>
            <input
              type="number"
              value={distanceKm}
              onChange={e => setDistanceKm(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: '#245c35', marginBottom: '5px' }}>
              {isTamil ? 'வாகன வகை' : 'Vehicle Type'}
            </label>
            <select
              value={vehicleType}
              onChange={e => setVehicleType(e.target.value)}
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
            >
              <option value="auto">Auto / ஆட்டோ (up to 500kg)</option>
              <option value="mini">Mini Van / சிறிய டெம்போ (up to 2000kg)</option>
              <option value="truck">Truck / லாரி (2000kg+)</option>
            </select>
          </div>
        </div>

        {/* Calculation Results Card */}
        <div style={{ background: '#f4fbf3', border: '1px solid #cce8ce', borderRadius: '12px', padding: '18px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2f1e1' }}>
            <span>{isTamil ? 'மொத்த வருவாய் (Gross)' : 'Gross Revenue'}:</span>
            <strong>₹{grossRevenue.toLocaleString('en-IN')}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2f1e1', color: '#c2410c' }}>
            <span>🚚 {isTamil ? 'போக்குவரத்து செலவு' : 'Transport Expense'}:</span>
            <span>- ₹{transportCost.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #e2f1e1', color: '#c2410c' }}>
            <span>📦 {isTamil ? 'பேக்கிங் & ஏற்றுக்கூலி' : 'Packing & Handling'}:</span>
            <span>- ₹{packagingCost.toLocaleString('en-IN')}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', marginTop: '6px' }}>
            <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#245c35' }}>
              💰 {isTamil ? 'மதிப்பிடப்பட்ட நிகர வருவாய்' : 'Estimated Net Return'}:
            </span>
            <strong style={{ fontSize: '22px', color: '#16a34a' }}>
              ₹{netReturn.toLocaleString('en-IN')}
            </strong>
          </div>
          <small style={{ color: '#555', display: 'block', marginTop: '4px' }}>
            {isTamil ? `ஒரு கிலோவிற்கான நிகர வருவாய்: ₹${netPerKg}` : `Net realization per kg: ₹${netPerKg}`}
          </small>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{ width: '100%', padding: '12px', background: '#245c35', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}
        >
          {isTamil ? 'சரி' : 'Close'}
        </button>
      </div>
    </div>
  )
}

export default SellingAssistantModal
