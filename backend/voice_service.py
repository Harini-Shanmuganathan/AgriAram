def process_voice_query(query: str, role: str = "farmer") -> dict:
    """
    Intelligent Tamil & English NLU command processor for AgriAram.
    Maps voice transcripts into actionable intents and generates natural Tamil spoken audio responses.
    """
    q = query.lower().strip()
    is_farmer = role.lower() == "farmer"

    # Price inquiry
    if any(k in q for k in ["விலை", "price", "rate", "forecast", "மண்டி"]):
        crop = "general"
        if any(c in q for c in ["தக்காளி", "tomato"]):
            crop = "tomato"
            voice_ta = "தக்காளி சந்தை விலை ஒரு கிலோ ₹32. அடுத்த 7 நாட்களில் ₹37 வரை உயர வாய்ப்புள்ளது. காத்திருந்து விற்பது நல்லது."
            voice_en = "Current tomato price is ₹32/kg. It is expected to rise to ₹37 in 7 days."
        elif any(c in q for c in ["வெங்காயம்", "onion"]):
            crop = "onion"
            voice_ta = "வெங்காயம் ஒரு கிலோ ₹28. வரத்து அதிகரிப்பதால் உடனடியாக விற்பனை செய்ய பரிந்துரைக்கப்படுகிறது."
            voice_en = "Current onion price is ₹28/kg. It is advisable to sell immediately."
        elif any(c in q for c in ["உருளை", "potato"]):
            crop = "potato"
            voice_ta = "உருளைக்கிழங்கு விலை ஒரு கிலோ ₹24. சந்தை சீராக உள்ளது."
            voice_en = "Current potato price is ₹24/kg with steady demand."
        elif any(c in q for c in ["நெல்", "paddy", "rice"]):
            crop = "paddy"
            voice_ta = "நெல் விலை ஒரு கிலோ ₹22.50. அரசு கொள்முதல் நிலையங்கள் மூலம் நல்ல விலை கிடைக்கிறது."
            voice_en = "Current paddy price is ₹22.50/kg with steady procurement."
        elif any(c in q for c in ["மஞ்சள்", "turmeric"]):
            crop = "turmeric"
            voice_ta = "மஞ்சள் விலை ஒரு கிலோ ₹140. ஏற்றுமதி தேவை அதிகமாக இருப்பதால் விலை மேலும் உயரும்."
            voice_en = "Current turmeric price is ₹140/kg with strong export demand."
        else:
            voice_ta = "முக்கிய சந்தைகளில் தக்காளி ₹32, வெங்காயம் ₹28, உருளை ₹24 ஆக விற்பனையாகிறது."
            voice_en = "Current market rates: Tomato ₹32/kg, Onion ₹28/kg, Potato ₹24/kg."

        return {
            "intent": "price_inquiry",
            "action": "open_forecast",
            "crop": crop,
            "spoken_ta": voice_ta,
            "spoken_en": voice_en,
            "text_response": voice_ta
        }

    # Navigation for Farmer
    if is_farmer:
        if any(k in q for k in ["விளைபொருள் சேர்", "பயிர் சேர்", "add crop", "புதிய பயிர்"]):
            return {
                "intent": "add_crop",
                "action": "navigate_addCrop",
                "spoken_ta": "விளைபொருள் சேர்க்கும் பக்கத்திற்கு அழைத்துச் செல்கிறேன்.",
                "spoken_en": "Opening Add Crop page.",
                "text_response": "விளைபொருள் சேர்க்கும் பக்கத்திற்கு அழைத்துச் செல்கிறேன்."
            }
        if any(k in q for k in ["எனது பயிர்கள்", "பயிர் பட்டியல்", "my crops"]):
            return {
                "intent": "my_crops",
                "action": "navigate_myCrops",
                "spoken_ta": "உங்கள் விளைபொருட்களின் பட்டியலைத் திறக்கிறேன்.",
                "spoken_en": "Opening My Crops page.",
                "text_response": "உங்கள் விளைபொருட்களின் பட்டியலைத் திறக்கிறேன்."
            }
        if any(k in q for k in ["சலுகை", "offers", "வாங்குபவர் சலுகை"]):
            return {
                "intent": "buyer_offers",
                "action": "navigate_buyerOffers",
                "spoken_ta": "வாங்குபவர்களின் சலுகைகளைத் திறக்கிறேன்.",
                "spoken_en": "Opening Buyer Offers page.",
                "text_response": "வாங்குபவர்களின் சலுகைகளைத் திறக்கிறேன்."
            }
        if any(k in q for k in ["பரிந்துரை", "வாங்குபவர்கள்", "recommended", "buyers"]):
            return {
                "intent": "recommendations",
                "action": "navigate_recommendedBuyers",
                "spoken_ta": "உங்களுக்கான சிறந்த வாங்குபவர் பரிந்துரைகள் இதோ.",
                "spoken_en": "Opening Recommended Buyers page.",
                "text_response": "உங்களுக்கான சிறந்த வாங்குபவர் பரிந்துரைகள் இதோ."
            }
        if any(k in q for k in ["ஆர்டர்", "orders", "நிலை"]):
            return {
                "intent": "my_orders",
                "action": "navigate_myOrders",
                "spoken_ta": "உங்கள் ஆர்டர்களைத் திறக்கிறேன்.",
                "spoken_en": "Opening My Orders page.",
                "text_response": "உங்கள் ஆர்டர்களைத் திறக்கிறேன்."
            }
        if any(k in q for k in ["அறிவிப்பு", "notifications", "செய்தி"]):
            return {
                "intent": "notifications",
                "action": "navigate_notifications",
                "spoken_ta": "உங்கள் புதிய அறிவிப்புகளைப் பார்க்கலாம்.",
                "spoken_en": "Opening Notifications page.",
                "text_response": "உங்கள் புதிய அறிவிப்புகளைப் பார்க்கலாம்."
            }

    # Navigation for Buyer
    else:
        if any(k in q for k in ["பயிர் பார்", "browse", "பயிர்கள்", "crops"]):
            return {
                "intent": "browse_crops",
                "action": "navigate_browseCrops",
                "spoken_ta": "விற்பனைக்கு உள்ள விளைபொருட்களைக் காட்டுகிறேன்.",
                "spoken_en": "Opening Browse Crops page.",
                "text_response": "விற்பனைக்கு உள்ள விளைபொருட்களைக் காட்டுகிறேன்."
            }
        if any(k in q for k in ["தேவை", "requirement", "பதிவு செய்"]):
            return {
                "intent": "post_requirement",
                "action": "navigate_postRequirement",
                "spoken_ta": "புதிய தேவை பதிவு செய்யும் பக்கத்தைத் திறக்கிறேன்.",
                "spoken_en": "Opening Post Requirement page.",
                "text_response": "புதிய தேவை பதிவு செய்யும் பக்கத்தைத் திறக்கிறேன்."
            }
        if any(k in q for k in ["சலுகைகள்", "என் தேவைகள்", "my offers"]):
            return {
                "intent": "my_offers",
                "action": "navigate_myBuyerOffers",
                "spoken_ta": "உங்கள் தேவைகள் மற்றும் சலுகைகளைத் திறக்கிறேன்.",
                "spoken_en": "Opening My Offers page.",
                "text_response": "உங்கள் தேவைகள் மற்றும் சலுகைகளைத் திறக்கிறேன்."
            }
        if any(k in q for k in ["ஆர்டர்", "orders"]):
            return {
                "intent": "buyer_orders",
                "action": "navigate_buyerOrders",
                "spoken_ta": "உங்கள் வாங்குதல் ஆர்டர்களைத் திறக்கிறேன்.",
                "spoken_en": "Opening Buyer Orders page.",
                "text_response": "உங்கள் வாங்குதல் ஆர்டர்களைத் திறக்கிறேன்."
            }
        if any(k in q for k in ["அறிவிப்பு", "notifications"]):
            return {
                "intent": "buyer_notifications",
                "action": "navigate_buyerNotifications",
                "spoken_ta": "உங்கள் அறிவிப்புகளைத் திறக்கிறேன்.",
                "spoken_en": "Opening Notifications page.",
                "text_response": "உங்கள் அறிவிப்புகளைத் திறக்கிறேன்."
            }

    # Help / Fallback
    return {
        "intent": "help",
        "action": "none",
        "spoken_ta": "வணக்கம்! நீங்கள் தக்காளி விலை என்ன, விளைபொருள் சேர்க்க, என் ஆர்டர்கள் அல்லது சலுகைகள் என்று பேசலாம்.",
        "spoken_en": "Hello! You can ask for crop prices, navigate to add crops, check orders, or view offers.",
        "text_response": "வணக்கம்! நீங்கள் 'தக்காளி விலை என்ன?', 'விளைபொருள் சேர்க்க', 'என் ஆர்டர்கள்' அல்லது 'சலுகைகள்' என்று பேசலாம்."
    }
