import React from 'react'
import { Info, MapPin, Calendar } from 'lucide-react'

/**
 * Reusable AgriAram Form Field wrapper ensuring identical typography, spacing, and labels.
 * Per design spec: "* Required fields" is displayed once below the section title rather than next to every label.
 */
export function AgriFormField({ label, hint = '', error = '', children }) {
  return (
    <div className="agri-field">
      {label && (
        <label className="agri-label">
          <span>{label}</span>
        </label>
      )}
      {children}
      {hint && <span className="agri-field-hint">{hint}</span>}
      {error && <span className="agri-field-error">{error}</span>}
    </div>
  )
}

/**
 * Simple, farmer-friendly Market Price Comparison Card.
 * Answers: What was yesterday's price, what is today's price, what may tomorrow's price be,
 * and what selling price range should I consider?
 * Contains ZERO transport/delivery/profit calculations and NEVER fabricates missing data.
 */
export function SimpleMarketPriceCard({ language = 'en', forecastData = null }) {
  const isTamil = language === 'ta'
  const isAvailable = Boolean(forecastData?.available && forecastData?.data?.current_price)
  const d = forecastData?.data || {}

  if (!isAvailable) {
    return (
      <div className="agri-empty-state" style={{ padding: '28px 20px' }}>
        <Info size={32} color="#668343" />
        <h3 style={{ margin: '6px 0 4px' }}>
          {isTamil ? 'சந்தை விலை தகவல் தற்போது இல்லை' : 'Market Price Data Unavailable'}
        </h3>
        <p style={{ margin: 0, maxWidth: '520px' }}>
          {(isTamil ? forecastData?.message_ta : forecastData?.message) ||
            (isTamil
              ? 'இந்தப் பயிருக்கு சரிபார்க்கப்பட்ட சந்தை விலை தரவு தற்போது இல்லை. உங்கள் உள்ளூர் மண்டி விலைக்கு ஏற்ப விற்பனை விலையைத் தேர்வு செய்யவும்.'
              : 'Verified market price data is currently unavailable for this crop. You can decide your selling price based on local market rates.')}
        </p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Crop Name, Selected Market, Source & Date */}
      <div style={{ background: '#F1E8D2', border: '1px solid #D9CBA8', borderRadius: '12px', padding: '18px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: '20px', color: '#294B2D' }}>
              {isTamil ? forecastData.tamil_name : forecastData.crop_name}
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', fontSize: '13px', color: '#52634F' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <MapPin size={14} color="#294B2D" /> {d.reference_market}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={14} color="#294B2D" /> {d.price_date}
              </span>
              <span>{d.data_source}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Simple Visual Comparison: Yesterday | Today | Tomorrow */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
        {d.yesterday_price !== null && d.yesterday_price !== undefined && (
          <div style={{ background: '#FFFFFF', border: '1px solid var(--agri-border)', borderRadius: '12px', padding: '16px' }}>
            <span style={{ fontSize: '12.5px', color: '#52634F', display: 'block', fontWeight: 600 }}>
              {isTamil ? 'நேற்றைய சந்தை விலை' : "Yesterday's Market Price"}
            </span>
            <strong style={{ fontSize: '24px', color: '#52634F', display: 'block', margin: '4px 0' }}>
              ₹{d.yesterday_price} / kg
            </strong>
            <span style={{ fontSize: '11.5px', color: '#6B7867' }}>{d.yesterday_date}</span>
          </div>
        )}

        <div style={{ background: '#FFFFFF', border: '2px solid #294B2D', borderRadius: '12px', padding: '16px' }}>
          <span style={{ fontSize: '12.5px', color: '#294B2D', display: 'block', fontWeight: 700 }}>
            {isTamil ? 'இன்றைய சமீபத்திய சந்தை விலை' : "Today's Latest Reference Price"}
          </span>
          <strong style={{ fontSize: '27px', color: '#294B2D', display: 'block', margin: '4px 0' }}>
            ₹{d.current_price} / kg
          </strong>
          <span style={{ fontSize: '11.5px', color: '#668343', fontWeight: 600 }}>
            {d.price_date}
          </span>
        </div>

        {d.tomorrow_estimate !== null && d.tomorrow_estimate !== undefined ? (
          <div style={{ background: '#FAF8F0', border: '1.5px dashed #A66B3F', borderRadius: '12px', padding: '16px' }}>
            <span style={{ fontSize: '12.5px', color: '#A66B3F', display: 'block', fontWeight: 700 }}>
              {isTamil ? 'நாளைய மதிப்பிடப்பட்ட விலை' : "Tomorrow's Estimated Price"}
            </span>
            <strong style={{ fontSize: '24px', color: '#A66B3F', display: 'block', margin: '4px 0' }}>
              ₹{d.tomorrow_estimate} / kg
            </strong>
            <span style={{ fontSize: '11.5px', color: '#92400E' }}>
              {isTamil ? 'கணிப்பு மட்டுமே (உறுதியல்ல)' : 'Forecast only (not guaranteed)'}
            </span>
          </div>
        ) : (
          <div style={{ background: '#FAF8F0', border: '1px solid var(--agri-border)', borderRadius: '12px', padding: '16px' }}>
            <span style={{ fontSize: '12.5px', color: '#52634F', display: 'block', fontWeight: 700 }}>
              {isTamil ? 'நாளைய விலை கணிப்பு' : "Tomorrow's Estimate"}
            </span>
            <p style={{ margin: '6px 0 0', fontSize: '12.5px', color: '#52634F' }}>
              {isTamil
                ? 'வரலாற்றுத் தரவு போதாததால் நாளைய கணிப்பு இல்லை.'
                : 'Unavailable due to insufficient multi-day history.'}
            </p>
          </div>
        )}
      </div>

      {/* Suggested Selling Price Range */}
      {d.suggested_low && d.suggested_high && (
        <div style={{ background: '#DCE8B9', border: '1.5px solid #668343', borderRadius: '12px', padding: '16px 18px' }}>
          <span style={{ fontSize: '12.5px', color: '#294B2D', fontWeight: 700, display: 'block' }}>
            {isTamil ? 'பரிந்துரைக்கப்படும் விற்பனை விலை வரம்பு (வழிகாட்டல் மட்டும்)' : 'Suggested Selling Price Range (Guidance Only)'}
          </span>
          <strong style={{ fontSize: '22px', color: '#294B2D', display: 'block', marginTop: '4px' }}>
            ₹{d.suggested_low} – ₹{d.suggested_high} / kg
          </strong>
        </div>
      )}

      {/* Simple Tamil & English Farmer Explanations */}
      <div className="agri-alert agri-alert-info" style={{ marginBottom: 0 }}>
        <Info size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
        <div style={{ fontSize: '13.5px', lineHeight: 1.55, display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span>
            {isTamil
              ? '• இது சந்தையில் கிடைத்துள்ள சமீபத்திய விலை. வாங்குபவர் உறுதியாக வழங்கும் விலை அல்ல.'
              : '• This is the latest available market reference price, not a confirmed buyer offer.'}
          </span>
          <span>
            {isTamil
              ? '• நாளைய விலை கணிப்பு மட்டுமே. வானிலை மற்றும் வரத்து மாற்றங்களால் சந்தை விலை மாறலாம்.'
              : "• Tomorrow's price is only an estimate. Actual market prices may change."}
          </span>
          <span>
            {isTamil
              ? '• உங்கள் பயிரின் தரத்திற்கு ஏற்ப நீங்களே உங்கள் விற்பனை விலையைத் தேர்வு செய்யலாம்.'
              : '• The suggested selling range is guidance only — you choose your own selling price.'}
          </span>
        </div>
      </div>
    </div>
  )
}
