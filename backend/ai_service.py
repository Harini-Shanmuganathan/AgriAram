import os
import json
import base64
import asyncio
from datetime import datetime
from dotenv import load_dotenv

from database import get_db_connection
from location_service import estimate_district_distance, estimate_transport_cost
from price_forecasting import get_crop_forecast, MARKET_DATA

_backend_dir = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(_backend_dir, ".env"))

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()

DEFAULT_VOICES = {
    "ta_female": "ta-IN-PallaviNeural",
    "ta_male": "ta-IN-ValluvarNeural",
    "en_female": "en-IN-NeerjaNeural",
    "en_male": "en-IN-PrabhatNeural"
}

# ---------------- RAG CONTEXT RETRIEVER ----------------

def retrieve_rag_context(user_id: int | None = None, role: str | None = None, query: str = "") -> dict:
    """
    Retrieves real-time database context from MySQL and marketplace domain intelligence.
    Enforces strict data boundaries based on authentication and user role.
    """
    context = {
        "user_id": user_id,
        "role": role or "visitor",
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "platform_info": {
            "name": "AgriAram",
            "tagline": "AI-Based Smart Farmer-Buyer Marketplace with Tamil Voice Assistance",
            "description": "Direct connection between Tamil Nadu farmers and verified wholesale buyers without middlemen commissions.",
            "features": [
                "Direct Crop Listings with Camera & GPS farm verification",
                "AI Crop Quality Estimation (Good, Medium, Poor with blemish detection)",
                "Future Price Forecasting (7, 15, and 30-day Mandi trends)",
                "Smart Crop Selling Assistant with net return & freight calculations",
                "Farmer Group Selling & Buyer Group Purchasing Pools",
                "Unsold Crop Recovery linking farmers to food processing & cold storage",
                "Tamil & English Voice Assistant with Natural Speech"
            ]
        }
    }

    # 1. Visitor / Public Context: general platform data & public market prices
    if not user_id or role not in ("farmer", "buyer"):
        # Add public mandi prices summary
        mandi_summary = []
        for k, v in MARKET_DATA.items():
            mandi_summary.append({
                "crop": v.get("tamil_name", k),
                "english_name": k.capitalize(),
                "current_price": v.get("current_price"),
                "trend": v.get("trend"),
                "trend_ta": v.get("trend_tamil"),
                "forecast_7d": v.get("forecast_7d"),
                "forecast_15d": v.get("forecast_15d")
            })
        context["public_mandi_prices"] = mandi_summary
        return context

    # 2. Authenticated Context
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)

        if role == "farmer":
            # Farmer profile
            cur.execute(
                """
                SELECT u.full_name, u.phone, fp.farm_name, fp.village, fp.district, fp.state, fp.land_area, fp.land_unit
                FROM users u
                LEFT JOIN farmer_profiles fp ON u.user_id = fp.user_id
                WHERE u.user_id = %s
                """,
                (user_id,)
            )
            context["farmer_profile"] = cur.fetchone() or {}
            farmer_district = context["farmer_profile"].get("district") or "Vellore"

            # Farmer's active crops
            cur.execute(
                """
                SELECT crop_id, crop_name, variety, quantity, available_quantity, price, unit,
                       quality_grade, quality_score, district, status, captured_at
                FROM crops
                WHERE farmer_id = %s
                ORDER BY crop_id DESC
                """,
                (user_id,)
            )
            my_crops = cur.fetchall()
            context["my_crops"] = my_crops

            # Matching Buyer Requirements & Financial Net Return Calculations
            farmer_crop_names = [c["crop_name"].lower().strip() for c in my_crops]
            cur.execute(
                """
                SELECT r.requirement_id, r.buyer_id, u.full_name AS buyer_name, bp.business_name,
                       COALESCE(r.district, bp.district, 'Tamil Nadu') AS buyer_district,
                       r.crop_name, r.quantity, r.expected_price, r.location, r.notes
                FROM requirements r
                JOIN users u ON r.buyer_id = u.user_id
                LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
                WHERE r.status = 'Active'
                ORDER BY r.requirement_id DESC
                LIMIT 10
                """
            )
            active_reqs = cur.fetchall()

            recommended_proposals = []
            for req in active_reqs:
                b_district = req["buyer_district"] or "Vellore"
                distance_km = estimate_district_distance(farmer_district, b_district)
                req_qty = float(req["quantity"])
                req_price = float(req["expected_price"])

                transport = estimate_transport_cost(distance_km, req_qty)
                packaging = round(req_qty * 0.40, 0) # ~₹0.40/kg packing/handling
                gross_revenue = round(req_qty * req_price, 2)
                net_return = round(gross_revenue - transport - packaging, 2)
                net_per_kg = round(net_return / req_qty, 2) if req_qty > 0 else 0

                is_match = any(c in req["crop_name"].lower() or req["crop_name"].lower() in c for c in farmer_crop_names)

                recommended_proposals.append({
                    "requirement_id": req["requirement_id"],
                    "buyer_id": req["buyer_id"],
                    "buyer_name": req["business_name"] or req["buyer_name"],
                    "buyer_district": b_district,
                    "crop": req["crop_name"],
                    "required_quantity_kg": req_qty,
                    "offered_price_per_kg": req_price,
                    "distance_km": distance_km,
                    "transport_cost": transport,
                    "packaging_cost": packaging,
                    "gross_revenue": gross_revenue,
                    "estimated_net_return": net_return,
                    "net_per_kg": net_per_kg,
                    "is_matching_crop": is_match
                })

            # Sort by matching crop first, then highest net return
            recommended_proposals.sort(key=lambda x: (x["is_matching_crop"], x["estimated_net_return"]), reverse=True)
            context["recommended_buyer_matches"] = recommended_proposals[:5]

            # Recent received offers
            cur.execute(
                """
                SELECT o.offer_id, u.full_name AS buyer_name, o.offered_price, o.quantity,
                       o.gross_amount, o.net_amount, o.status, o.created_at
                FROM offers o
                JOIN users u ON o.buyer_id = u.user_id
                WHERE o.farmer_id = %s
                ORDER BY o.offer_id DESC LIMIT 5
                """,
                (user_id,)
            )
            context["recent_offers"] = cur.fetchall()

            # Orders
            cur.execute(
                """
                SELECT order_id, order_number, crop_name, quantity, unit_price, total_amount,
                       status, created_at
                FROM orders
                WHERE farmer_id = %s
                ORDER BY order_id DESC LIMIT 5
                """,
                (user_id,)
            )
            context["recent_orders"] = cur.fetchall()

        elif role == "buyer":
            # Buyer profile
            cur.execute(
                """
                SELECT u.full_name, u.phone, bp.business_name, bp.buyer_type, bp.district, bp.state, bp.business_address
                FROM users u
                LEFT JOIN buyer_profiles bp ON u.user_id = bp.user_id
                WHERE u.user_id = %s
                """,
                (user_id,)
            )
            context["buyer_profile"] = cur.fetchone() or {}

            # Active requirements posted by buyer
            cur.execute(
                """
                SELECT requirement_id, crop_name, quantity, expected_price, location, district, status, created_at
                FROM requirements
                WHERE buyer_id = %s
                ORDER BY requirement_id DESC
                """,
                (user_id,)
            )
            context["my_requirements"] = cur.fetchall()

            # Available farm crops listed in the marketplace
            cur.execute(
                """
                SELECT c.crop_id, c.crop_name, c.variety, c.available_quantity, c.price, c.unit,
                       c.quality_grade, c.quality_score, c.district, fp.farm_name, u.full_name AS farmer_name
                FROM crops c
                JOIN users u ON c.farmer_id = u.user_id
                LEFT JOIN farmer_profiles fp ON u.user_id = fp.user_id
                WHERE c.status = 'Available'
                ORDER BY c.crop_id DESC
                LIMIT 10
                """
            )
            context["available_marketplace_crops"] = cur.fetchall()

            # Buyer's orders
            cur.execute(
                """
                SELECT order_id, order_number, crop_name, quantity, unit_price, total_amount,
                       status, created_at
                FROM orders
                WHERE buyer_id = %s
                ORDER BY order_id DESC LIMIT 5
                """,
                (user_id,)
            )
            context["recent_orders"] = cur.fetchall()

    except Exception as e:
        print(f"Error retrieving RAG context: {e}")
    finally:
        if cur: cur.close()
        if conn and conn.is_connected(): conn.close()

    return context


# ---------------- SYSTEM PROMPT BUILDER ----------------

def build_system_prompt(context: dict, language: str = "ta") -> str:
    lang_instruction = "Respond naturally and fluently in pure, friendly Tamil (தமிழ்)." if language == "ta" else "Respond naturally and fluently in clear, polite English."

    role = context.get("role", "visitor")
    grounded_data_str = json.dumps(context, default=str, ensure_ascii=False)

    prompt = f"""You are 'AgriAram AI Sahaya' (அக்ரிஅறம் உதவி மையம்), the official smart conversational assistant for the AgriAram agricultural marketplace platform.
{lang_instruction}

STRICT GROUNDING & ETHICAL RULES:
1. Grounding: You must ONLY provide factual numbers, crop names, buyer offers, and financial calculations that are present in the PROVIDED CONTEXT below.
2. No Hallucinations: NEVER invent buyers, company names, prices, or orders that do not exist in the database context.
3. Financial Accuracy: When discussing profits or returns, cite the exact gross revenue, transport expense, packaging cost, and net return per kg calculated in the context.
4. Voice Optimization: Keep your responses conversational, concise (2 to 4 sentences maximum), and pleasant for spoken audio playback.
5. If you do not have specific private data or if the user is a visitor, guide them politely on how AgriAram works and provide public mandi prices.

ROLE CONTEXT:
The user interacting with you is a: {role.upper()}

CURRENT LIVE DATABASE CONTEXT:
{grounded_data_str}
"""
    return prompt


# ---------------- DETERMINISTIC LOCAL RAG RESPONDER (FALLBACK) ----------------

def local_rag_fallback_response(query: str, context: dict, language: str = "ta") -> dict:
    """
    Robust local deterministic responder using real database context.
    Executes if Gemini API key is not configured, quota is exhausted, or network is unavailable.
    Guarantees 100% platform uptime and zero downtime for users.
    """
    q = query.lower().strip()
    role = context.get("role", "visitor")
    is_ta = language == "ta"

    # 1. Price Inquiry
    if any(k in q for k in ["விலை", "price", "rate", "forecast", "மண்டி"]):
        for crop_key, m_data in MARKET_DATA.items():
            if crop_key in q or m_data.get("tamil_name", "").lower() in q:
                if is_ta:
                    text = f"{m_data['tamil_name']} இன்றைய மண்டி சராசரி விலை ஒரு கிலோ ₹{m_data['current_price']}. 7 நாள் கணிப்பு: ₹{m_data['forecast_7d']} ({m_data['trend_tamil']}). {m_data['recommendation_tamil']}"
                else:
                    text = f"Current mandi rate for {crop_key.capitalize()} is ₹{m_data['current_price']}/kg. 7-day forecast: ₹{m_data['forecast_7d']}/kg ({m_data['trend']}). {m_data['recommendation']}"
                return {"reply": text, "intent": "price_inquiry", "action": "open_forecast"}

        if is_ta:
            text = "தமிழ்நாடு சந்தைகளில் இன்றைய நிலவரம்: தக்காளி ₹32, வெங்காயம் ₹28, உருளை ₹24, மஞ்சள் ₹140. குறிப்பிட்ட பயிரின் விலையை அறிய அதன் பெயரைச் சொல்லுங்கள்."
        else:
            text = "Current Tamil Nadu benchmark rates: Tomato ₹32/kg, Onion ₹28/kg, Potato ₹24/kg, Turmeric ₹140/kg. Please specify a crop name for exact 7-day forecast."
        return {"reply": text, "intent": "price_inquiry", "action": "open_forecast"}

    # 2. Farmer Specific Inquiries
    if role == "farmer":
        # Farmer's crops
        if any(k in q for k in ["என் பயிர்", "எனது பயிர்கள்", "my crop", "இருப்பு", "quantity"]):
            my_crops = context.get("my_crops", [])
            if my_crops:
                crop_summaries = [f"{c['crop_name']} ({c['quantity']} {c.get('unit','kg')}, ₹{c['price']}/kg - {c.get('quality_grade','Good')})" for c in my_crops[:3]]
                crops_joined = ", ".join(crop_summaries)
                if is_ta:
                    text = f"உங்கள் கணக்கில் உள்ள பயிர்கள்: {crops_joined}. இவை சந்தையில் விற்பனைக்கு தயாராக உள்ளன."
                else:
                    text = f"Your listed crops: {crops_joined}. They are active and visible to buyers."
            else:
                if is_ta:
                    text = "நீங்கள் இன்னும் பயிர்களைப் பதிவிடவில்லை. 'விளைபொருள் சேர்க்க' பக்கத்திற்கு சென்று புதிய பயிரை உடனடியாகச் சேர்க்கலாம்."
                else:
                    text = "You have not listed any crops yet. Click 'Add Crop' to list your harvest."
            return {"reply": text, "intent": "my_crops", "action": "navigate_myCrops"}

        # Recommended Buyers & Financial Returns
        if any(k in q for k in ["வாங்குபவர்", "பரிந்துரை", "buyers", "best match", "லாபம்", "net return", "profit", "விற்பனை"]):
            matches = context.get("recommended_buyer_matches", [])
            if matches:
                top = matches[0]
                if is_ta:
                    text = f"உங்களுக்கான சிறந்த வாங்குபவர்: {top['buyer_name']} ({top['buyer_district']}). அவர் {top['crop']} {top['required_quantity_kg']} கிலோவை ₹{top['offered_price_per_kg']}-க்கு வாங்கத் தயார். போக்குவரத்து செலவு ₹{top['transport_cost']} கழித்து மதிப்பிடப்பட்ட நிகர வருவாய் ₹{top['estimated_net_return']} (கிலோவுக்கு ₹{top['net_per_kg']})."
                else:
                    text = f"Top recommended buyer: {top['buyer_name']} in {top['buyer_district']}. Needs {top['required_quantity_kg']} kg {top['crop']} at ₹{top['offered_price_per_kg']}/kg. Estimated net return after ₹{top['transport_cost']} freight is ₹{top['estimated_net_return']} (₹{top['net_per_kg']}/kg net)."
            else:
                if is_ta:
                    text = "தற்போது புதிய வாங்குபவர் தேவைகள் சரிபார்க்கப்படுகின்றன. 'பரிந்துரைக்கப்பட்ட வாங்குபவர்கள்' பக்கத்தில் முழு விவரங்களை காணலாம்."
                else:
                    text = "Checking for matching buyers. You can view all real-time requirements on the Recommended Buyers page."
            return {"reply": text, "intent": "recommendations", "action": "navigate_recommendedBuyers"}

        # Orders & Status
        if any(k in q for k in ["ஆர்டர்", "order", "status", "நிலை"]):
            orders = context.get("recent_orders", [])
            if orders:
                ord_0 = orders[0]
                if is_ta:
                    text = f"உங்கள் சமீபத்திய ஆர்டர் #{ord_0['order_number']}: {ord_0['crop_name']} ({ord_0['quantity']} kg), நிலை: {ord_0['status']}, மொத்த மதிப்பு: ₹{ord_0['total_amount']}."
                else:
                    text = f"Your latest order #{ord_0['order_number']} for {ord_0['crop_name']} ({ord_0['quantity']} kg) is currently {ord_0['status']}. Total value: ₹{ord_0['total_amount']}."
            else:
                if is_ta:
                    text = "உங்களிடம் தற்போது புதிய ஆர்டர்கள் எதுவும் இல்லை. வாங்குபவர்கள் உங்கள் பயிரை தேர்வு செய்ததும் அறிவிப்பு வரும்."
                else:
                    text = "You do not have any pending orders at this moment."
            return {"reply": text, "intent": "orders", "action": "navigate_myOrders"}

    # 3. Buyer Specific Inquiries
    if role == "buyer":
        if any(k in q for k in ["பயிர் பார்", "browse", "பயிர்கள்", "கிடைக்கும்", "available"]):
            crops = context.get("available_marketplace_crops", [])
            if crops:
                c_names = [f"{c['crop_name']} (₹{c['price']}/kg - {c['district']})" for c in crops[:3]]
                c_str = ", ".join(c_names)
                if is_ta:
                    text = f"சந்தையில் இப்போது கிடைக்கும் பயிர்கள்: {c_str}. 'விளைபொருட்களைப் பார்க்க' பக்கத்தில் நேரடியாக வாங்கலாம்."
                else:
                    text = f"Available crops in marketplace: {c_str}. Open Browse Crops to order directly."
            else:
                if is_ta:
                    text = "சந்தையில் புதிய விளைபொருட்களைப் பார்க்க 'விளைபொருட்கள்' பக்கத்தைத் திறக்கிறேன்."
                else:
                    text = "Opening the Browse Crops catalog to see latest farmer harvest listings."
            return {"reply": text, "intent": "browse_crops", "action": "navigate_browseCrops"}

        if any(k in q for k in ["தேவை", "requirement", "பதிவு"]):
            if is_ta:
                text = "உங்களுக்குத் தேவையான பயிர், அளவு மற்றும் விலையைக் குறிப்பிட்டு தேவை பதிவு செய்யலாம். விவசாயிகள் உங்களுக்கு நேரடியாக சலுகை வழங்குவார்கள்."
            else:
                text = "You can post your required crop, quantity, and target price. Farmers will send direct proposals."
            return {"reply": text, "intent": "post_requirement", "action": "navigate_postRequirement"}

    # 4. General Platform Guidance (Home Page / Public)
    if any(k in q for k in ["agriaram", "அக்ரிஅறம்", "செயல்படுகிறது", "how it works", "பயன்படுத்துவது", "guide"]):
        if is_ta:
            text = "அக்ரிஅறம் விவசாயிகளையும் வாங்குபவர்களையும் நேரடியாக இணைக்கும் ஸ்மார்ட் தளம். விவசாயிகள் பயிர்களை புகைப்படத்துடன் பதிவிடலாம்; AI தரம் கணிக்கப்படும். வாங்குபவர்கள் நேரடியாக ஆர்டர் செய்யலாம் அல்லது விலை பேசி வாங்கலாம்."
        else:
            text = "AgriAram directly connects Tamil Nadu farmers with wholesale buyers without middlemen commissions. Features include AI crop quality grading, distance-based transport estimation, and Tamil voice assistance."
        return {"reply": text, "intent": "platform_guide", "action": "navigate_howItWorks"}

    # Default Greeting / Assistance
    if is_ta:
        text = "வணக்கம்! நான் அக்ரிஅறம் AI உதவியாளர். தக்காளி விலை என்ன, என் பயிர்களின் லாபம் எவ்வளவு, அல்லது ஆர்டர்களைக் காட்டு என்று என்னிடம் கேட்கலாம்."
    else:
        text = "Hello! I am your AgriAram AI Assistant. You can ask me about crop mandi prices, net profit calculations, matching buyers, or platform guidance."
    return {"reply": text, "intent": "help", "action": "none"}


# ---------------- LLM RESPONSE GENERATOR ----------------

async def generate_ai_chat_response(
    query: str,
    user_id: int | None = None,
    role: str | None = None,
    language: str = "ta",
    voice_pref: str = "female",
    speed: float = 1.0
) -> dict:
    """
    Unified AI Assistant engine combining RAG, Gemini LLM (with configurable model),
    and high-fidelity speech synthesis.
    """
    # 1. Retrieve RAG Context
    context = retrieve_rag_context(user_id=user_id, role=role, query=query)

    # 2. Try Gemini LLM if API key is present
    llm_reply = None
    if GEMINI_API_KEY:
        try:
            from google import genai
            client = genai.Client(api_key=GEMINI_API_KEY)
            system_prompt = build_system_prompt(context, language=language)

            full_prompt = f"{system_prompt}\n\nUSER QUERY: {query}\n\nRESPONSE:"
            # Call Gemini with configurable model
            response = client.models.generate_content(
                model=GEMINI_MODEL,
                contents=full_prompt
            )
            if response and response.text:
                llm_reply = response.text.strip()
        except Exception as e:
            print(f"Gemini API warning ({GEMINI_MODEL}): {e}. Falling back to deterministic RAG engine.")

    # 3. Fallback to Local Deterministic RAG if LLM was unavailable or not configured
    if not llm_reply:
        fallback_res = local_rag_fallback_response(query, context, language=language)
        reply_text = fallback_res["reply"]
        intent = fallback_res.get("intent", "general")
        action = fallback_res.get("action", "none")
    else:
        reply_text = llm_reply
        intent = "llm_generated"
        action = "none"

    # 4. Determine Voice
    voice_key = f"{language}_{voice_pref.lower()}"
    selected_voice = DEFAULT_VOICES.get(voice_key, DEFAULT_VOICES["ta_female"] if language == "ta" else DEFAULT_VOICES["en_female"])

    # 5. Synthesize Speech using Edge-TTS (with speed as rate adjustment)
    audio_base64 = None
    # Convert numeric speed (e.g. 0.75, 1.0, 1.25) to Edge-TTS rate string (e.g. "-25%", "+0%", "+25%")
    rate_pct = int(round((speed - 1.0) * 100))
    rate_str = f"+{rate_pct}%" if rate_pct >= 0 else f"{rate_pct}%"
    try:
        audio_base64 = await synthesize_speech_base64(reply_text, voice_name=selected_voice, rate=rate_str)
    except Exception as e:
        print(f"Edge-TTS synthesis note: {e}. Client can use browser SpeechSynthesis.")

    return {
        "success": True,
        "reply": reply_text,
        "spoken_text": reply_text,
        "language": language,
        "role": context.get("role", "visitor"),
        "intent": intent,
        "action": action,
        "voice_used": selected_voice,
        "audio_base64": audio_base64,
        "context_summary": {
            "crops_count": len(context.get("my_crops", [])),
            "recommendations_count": len(context.get("recommended_buyer_matches", [])),
            "orders_count": len(context.get("recent_orders", []))
        }
    }


# ---------------- EDGE-TTS SPEECH SYNTHESIS ----------------

async def synthesize_speech_base64(text: str, voice_name: str = "ta-IN-PallaviNeural", rate: str = "+0%") -> str:
    """
    Synthesizes natural, human-like neural audio using Edge-TTS.
    Returns audio encoded as base64 data URI (data:audio/mp3;base64,...)
    """
    import edge_tts
    # Clean text to remove markdown asterisks or special symbols for smoother speech
    clean_text = text.replace("*", "").replace("#", "").replace("`", "").strip()
    communicate = edge_tts.Communicate(clean_text, voice_name, rate=rate)

    audio_bytes = bytearray()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_bytes.extend(chunk["data"])

    b64_str = base64.b64encode(audio_bytes).decode("ascii")
    return f"data:audio/mp3;base64,{b64_str}"
