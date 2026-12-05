import React, { useState } from 'react'
import { Calculator, IndianRupee, Truck, Package, TrendingUp, Info } from 'lucide-react'

function SmartSellingPage({ language }) {
  const isTamil = language === 'ta'

  const [quantity, setQuantity] = useState('1000')
  const [sellingPrice, setSellingPrice] = useState('30')
  const [distanceKm, setDistanceKm] = useState('25')
  const [vehicleType, setVehicleType] = useState('mini')
  const [packingCostPerKg, setPackingCostPerKg] = useState('0.5')
  const [cultivationCost, setCultivationCost] = useState('')

  const q = Math.max(0, Number(quantity) || 0)
  const p = Math.max(0, Number(sellingPrice) || 0)
  const d = Math.max(0, Number(distanceKm) || 0)
  const packRate = Math.max(0, Number(packingCostPerKg) || 0)
  const hasCultivationCost = cultivationCost !== '' && !isNaN(Number(cultivationCost)) && Number(cultivationCost) >= 0
  const cultCost = hasCultivationCost ? Number(cultivationCost) : 0

  const grossSellingAmount = q * p

  let transportRate = 12
  let baseCharge = 200
  if (vehicleType === 'auto') {
    transportRate = 10
    baseCharge = 150
  } else if (vehicleType === 'truck') {
    transportRate = 22
    baseCharge = 500
  }

  const transportCost = q > 0 ? baseCharge + d * transportRate : 0
  const packagingCost = Math.round(q * packRate)
  const totalSellingExpenses = transportCost + packagingCost
  const amountAfterSellingExpenses = grossSellingAmount - totalSellingExpenses
  const estimatedNetPerKg = q > 0 ? (amountAfterSellingExpenses / q).toFixed(2) : '0.00'
  const estimatedProfitAfterCultivation = hasCultivationCost
    ? amountAfterSellingExpenses - cultCost
    : null

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '20px', alignItems: 'start' }}>
      {/* Input Form Card */}
      <div className="agri-card" style={{ padding: '24px' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '18px', color: 'var(--agri-forest-deep)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Calculator size={19} color="#287C3F" />
          {isTamil ? 'விற்பனை & செலவு விவரங்கள்' : 'Sale & Expense Inputs'}
        </h2>
        <p style={{ margin: '0 0 20px', fontSize: '13.5px', color: 'var(--agri-text-muted)' }}>
          {isTamil
            ? 'அறுவடை அளவு, எதிர்பார்க்கும் விலை மற்றும் போக்குவரத்து விவரங்களை உள்ளிடவும்.'
            : 'Enter quantity, expected selling price, and transport distance to evaluate take-home amount.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              {isTamil ? 'பயிர் அளவு (கிலோ)' : 'Quantity (kg)'}
            </label>
            <input
              type="number"
              min="0"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              {isTamil ? 'விற்பனை விலை (₹/கிலோ)' : 'Offered Price (₹/kg)'}
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              {isTamil ? 'தூரம் (கி.மீ)' : 'Distance (km)'}
            </label>
            <input
              type="number"
              min="0"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              {isTamil ? 'வாகன வகை' : 'Transport Vehicle'}
            </label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)', background: '#fff' }}
            >
              <option value="auto">{isTamil ? 'ஆட்டோ (500 kg வரை)' : 'Auto (up to 500 kg)'}</option>
              <option value="mini">{isTamil ? 'மினி வேன் (2000 kg வரை)' : 'Mini Van (up to 2000 kg)'}</option>
              <option value="truck">{isTamil ? 'லாரி (2000 kg+)' : 'Truck (2000 kg+)'}</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              {isTamil ? 'பேக்கிங் / கூலி (₹/கிலோ)' : 'Packing & Handling (₹/kg)'}
            </label>
            <input
              type="number"
              min="0"
              step="0.25"
              value={packingCostPerKg}
              onChange={(e) => setPackingCostPerKg(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
              {isTamil ? 'சாகுபடி செலவு (விருப்பம் ₹)' : 'Cultivation Cost (Optional ₹)'}
            </label>
            <input
              type="number"
              min="0"
              placeholder={isTamil ? 'தெரிந்தால் உள்ளிடவும்' : 'Leave blank if unknown'}
              value={cultivationCost}
              onChange={(e) => setCultivationCost(e.target.value)}
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--agri-border-strong)' }}
            />
          </div>
        </div>
      </div>

      {/* Results Card */}
      <div className="agri-card" style={{ padding: '24px' }}>
        <h2 style={{ margin: '0 0 18px', fontSize: '18px', color: 'var(--agri-forest-deep)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <IndianRupee size={19} color="#287C3F" />
          {isTamil ? 'மதிப்பிடப்பட்ட வருவாய் பிரிப்பு' : 'Estimated Sale Breakdown'}
        </h2>

        <div style={{ background: '#F5F8E9', border: '1px solid var(--agri-border)', borderRadius: '10px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: '1px solid var(--agri-border)' }}>
            <span style={{ fontSize: '14px', color: 'var(--agri-text-muted)' }}>
              {isTamil ? 'மொத்த விற்பனைத் தொகை' : 'Total Selling Amount'}
            </span>
            <strong style={{ fontSize: '16px', color: 'var(--agri-forest-deep)' }}>
              ₹{grossSellingAmount.toLocaleString('en-IN')}
            </strong>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '14px', color: '#92400E' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Truck size={15} />
              {isTamil ? 'மதிப்பிடப்பட்ட போக்குவரத்து செலவு' : 'Estimated Transport Cost'}
            </span>
            <span>- ₹{transportCost.toLocaleString('en-IN')}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: '1px solid var(--agri-border)', fontSize: '14px', color: '#92400E' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Package size={15} />
              {isTamil ? 'பேக்கிங் & இதர விற்பனை செலவுகள்' : 'Other Estimated Selling Expenses'}
            </span>
            <span>- ₹{packagingCost.toLocaleString('en-IN')}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px' }}>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--agri-forest-deep)' }}>
                {isTamil ? 'போக்குவரத்து & விற்பனை செலவுக்குப் பின் கிடைக்கும் தொகை' : 'Amount After Transport & Selling Expenses'}
              </div>
              <small style={{ color: 'var(--agri-text-muted)' }}>
                {isTamil ? `ஒரு கிலோவிற்கு ~₹${estimatedNetPerKg}` : `Approx. ₹${estimatedNetPerKg} per kg realized`}
              </small>
            </div>
            <strong style={{ fontSize: '22px', color: '#287C3F' }}>
              ₹{amountAfterSellingExpenses.toLocaleString('en-IN')}
            </strong>
          </div>

          {estimatedProfitAfterCultivation !== null && (
            <div style={{
              marginTop: '6px',
              paddingTop: '12px',
              borderTop: '1px dashed var(--agri-border-strong)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: 'var(--agri-forest-deep)' }}>
                <TrendingUp size={15} color="#287C3F" />
                {isTamil ? 'சாகுபடி செலவுக்குப் பின் மதிப்பிடப்பட்ட லாபம்' : 'Estimated Profit After Cultivation Expenses'}
              </span>
              <strong style={{
                fontSize: '18px',
                color: estimatedProfitAfterCultivation >= 0 ? '#166534' : '#B91C1C'
              }}>
                ₹{estimatedProfitAfterCultivation.toLocaleString('en-IN')}
              </strong>
            </div>
          )}
        </div>

        <div className="agri-alert agri-alert-info" style={{ marginTop: '16px', marginBottom: 0 }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>
            {isTamil
              ? 'குறிப்பு: இது தோராய மதிப்பீடு மட்டுமே. உண்மையான லாபத்தைக் கணக்கிட சாகுபடி செலவு (விருப்பம்) புலத்தில் உள்ளிடவும்.'
              : 'Note: Estimates help compare buyers. Enter cultivation expenses above if available to view estimated farm profit.'}
          </span>
        </div>
      </div>
    </div>
  )
}

export default SmartSellingPage
