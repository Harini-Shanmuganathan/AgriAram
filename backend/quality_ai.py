import os
import io
import json
import base64
import colorsys
import urllib.request
from PIL import Image, ImageStat, ImageFilter

SUPPORTED_CROPS = {
    "tomato": {"ta": "தக்காளி", "profile": "red_produce"},
    "தக்காளி": {"ta": "தக்காளி", "profile": "red_produce"},
    "onion": {"ta": "வெங்காயம்", "profile": "onion_produce"},
    "வெங்காயம்": {"ta": "வெங்காயம்", "profile": "onion_produce"},
    "potato": {"ta": "உருளைக்கிழங்கு", "profile": "earth_produce"},
    "உருளை": {"ta": "உருளைக்கிழங்கு", "profile": "earth_produce"},
    "banana": {"ta": "வாழை", "profile": "yellow_green_produce"},
    "வாழை": {"ta": "வாழை", "profile": "yellow_green_produce"},
    "brinjal": {"ta": "கத்தரிக்காய்", "profile": "purple_green_produce"},
    "கத்தரி": {"ta": "கத்தரிக்காய்", "profile": "purple_green_produce"},
    "chilli": {"ta": "மிளகாய்", "profile": "red_or_green_produce"},
    "மிளகாய்": {"ta": "மிளகாய்", "profile": "red_or_green_produce"},
    "turmeric": {"ta": "மஞ்சள்", "profile": "yellow_earth_produce"},
    "மஞ்சள்": {"ta": "மஞ்சள்", "profile": "yellow_earth_produce"},
    "paddy": {"ta": "நெல்", "profile": "golden_grain"},
    "rice": {"ta": "நெல்", "profile": "golden_grain"},
    "நெல்": {"ta": "நெல்", "profile": "golden_grain"},
    "cabbage": {"ta": "முட்டைக்கோஸ்", "profile": "green_produce"},
    "mango": {"ta": "மாம்பழம்", "profile": "yellow_green_produce"},
    "coconut": {"ta": "தேங்காய்", "profile": "earth_produce"},
}


def _match_supported_crop(crop_name: str):
    c = (crop_name or "").lower().strip()
    if not c:
        return None, None
    for k, meta in SUPPORTED_CROPS.items():
        if k in c or c in k:
            return k, meta
    return None, None


def _try_gemini_vision(image_bytes: bytes, crop_name: str) -> dict | None:
    """
    If GEMINI_API_KEY is configured in backend/.env, uses Gemini multimodal vision
    to verify the photo actually shows the declared crop (rejecting selfies/people/unrelated objects)
    and assess visible surface quality.
    """
    api_key = (os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY") or "").strip()
    if not api_key:
        return None
    try:
        b64 = base64.b64encode(image_bytes).decode("ascii")
        prompt = (
            f"Inspect this image strictly. The user claims it is a photograph of crop '{crop_name}'. "
            "Respond ONLY in compact JSON with keys: "
            "is_crop (boolean: false if it shows a person, selfie, face, document, screen, room, or unrelated object), "
            "rejection_reason (string: 'person_or_selfie', 'unrelated_object', 'blurry_or_unclear', or ''), "
            "confidence (number 0..1), "
            "quality_grade ('Good' | 'Medium' | 'Poor' | null), "
            "reason_en (short plain English explanation), "
            "reason_ta (short plain Tamil explanation)."
        )
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"
        body = json.dumps({
            "contents": [{
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": "image/jpeg", "data": b64}},
                ]
            }]
        }).encode("utf-8")
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=10) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            txt = payload["candidates"][0]["content"]["parts"][0]["text"].strip()
            if "```" in txt:
                txt = txt.split("```")[1].replace("json", "", 1).strip()
            parsed = json.loads(txt)
            if not parsed.get("is_crop"):
                reason = parsed.get("rejection_reason") or "unrelated_object"
                return {
                    "success": False,
                    "is_valid_crop": False,
                    "status": "rejected_non_crop",
                    "rejection_reason": reason,
                    "is_estimate": True,
                    "quality_grade": None,
                    "quality_score": None,
                    "detail": parsed.get("reason_en") or "Please upload a clear photograph of the crop itself, not a selfie or unrelated object.",
                    "detail_ta": parsed.get("reason_ta") or "தயவுசெய்து நபர் புகைப்படம் அல்லாமல், தெளிவான பயிர் புகைப்படத்தைப் பதிவேற்றவும்.",
                }
            if float(parsed.get("confidence", 0)) < 0.55 or parsed.get("quality_grade") not in ("Good", "Medium", "Poor"):
                return {
                    "success": False,
                    "is_valid_crop": False,
                    "status": "low_confidence",
                    "is_estimate": True,
                    "quality_grade": None,
                    "quality_score": None,
                    "detail": "Unable to assess – please upload a clearer crop image.",
                    "detail_ta": "தரத்தை மதிப்பிட முடியவில்லை – தயவுசெய்து தெளிவான பயிர் படத்தைப் பதிவேற்றவும்.",
                }
            grade = parsed["quality_grade"]
            return {
                "success": True,
                "is_valid_crop": True,
                "status": "assessed",
                "is_estimate": True,
                "quality_grade": grade,
                "tamil_grade": "உயர்தரம் (Good)" if grade == "Good" else ("நடுத்தர தரம் (Medium)" if grade == "Medium" else "குறைந்த தரம் (Poor)"),
                "quality_score": None,
                "recommendation": parsed.get("reason_en") or f"Visible surface appearance assessed as {grade}.",
                "tamil_recommendation": parsed.get("reason_ta") or f"படத்தின் அடிப்படையில் தரம் '{grade}' என மதிப்பிடப்பட்டுள்ளது.",
                "disclaimer": "Image-based visual estimate only, not a certified laboratory quality test.",
                "disclaimer_ta": "இது படத்தின் அடிப்படையிலான தோராய மதிப்பீடு மட்டுமே; ஆய்வக தரச் சான்றிதழ் அல்ல.",
            }
    except Exception:
        return None


def analyze_crop_image(image_base64: str, crop_name: str = "") -> dict:
    """
    Validates whether the uploaded photo appears to be a clear image of a supported crop
    before producing a Good / Medium / Poor visual estimate.
    Rejects selfies/human skin-tone portraits, blank/low-clarity images, and unrelated objects.
    Never invents scores on failure or unsupported crops.
    """
    try:
        raw_b64 = image_base64.split(",", 1)[1] if "," in image_base64 else image_base64
        image_data = base64.b64decode(raw_b64)
        image = Image.open(io.BytesIO(image_data)).convert("RGB")

        w, h = image.size
        if w < 100 or h < 100:
            return {
                "success": False,
                "is_valid_crop": False,
                "status": "low_confidence",
                "is_estimate": True,
                "quality_grade": None,
                "quality_score": None,
                "detail": "Image resolution is too small. Unable to assess – please upload a clearer crop image.",
                "detail_ta": "படம் மிகவும் சிறியதாக உள்ளது. தெளிவான பயிர் படத்தைப் பதிவேற்றவும்.",
            }

        # 1. Try external multimodal Vision model first if API key is configured
        gemini_result = _try_gemini_vision(image_data, crop_name)
        if gemini_result is not None:
            return gemini_result

        # 2. Check supported crop before heuristic assessment
        crop_key, crop_meta = _match_supported_crop(crop_name)
        if not crop_key:
            return {
                "success": False,
                "is_valid_crop": False,
                "status": "unsupported_crop",
                "is_estimate": True,
                "quality_grade": None,
                "quality_score": None,
                "detail": f"Automated visual quality assessment is not yet trained for '{crop_name or 'this crop'}'. You can continue listing your crop without an AI grade.",
                "detail_ta": f"'{crop_name or 'இந்தப் பயிர்'}' வகைக்கு தானியங்கி தர மதிப்பீடு தற்போது இல்லை. AI தரம் இன்றி பயிரைப் பதிவிடலாம்.",
            }

        # Downsample for pixel analysis
        sample = image.resize((128, 128))
        stat = ImageStat.Stat(sample)
        brightness = sum(stat.mean[:3]) / 3.0
        contrast = sum(stat.stddev[:3]) / 3.0

        # Reject blank, solid-color, pitch-black, or overexposed images
        if contrast < 12 or brightness < 28 or brightness > 242:
            return {
                "success": False,
                "is_valid_crop": False,
                "status": "low_confidence",
                "is_estimate": True,
                "quality_grade": None,
                "quality_score": None,
                "detail": "Unable to assess – please upload a clearer crop image.",
                "detail_ta": "படம் தெளிவாக இல்லை – தயவுசெய்து தெளிவான பயிர் படத்தைப் பதிவேற்றவும்.",
            }

        # 3. Inspect pixel distributions (YCbCr skin-tone detection + HSV crop-color matching)
        pixels = list(sample.getdata())
        total_px = len(pixels)
        skin_px = 0
        center_skin_px = 0
        center_total = 0

        red_px = 0
        green_px = 0
        yellow_px = 0
        purple_px = 0
        earth_px = 0
        onion_px = 0
        neutral_grey_px = 0
        blue_px = 0

        for idx, (r, g, b) in enumerate(pixels):
            x = idx % 128
            y = idx // 128
            in_center = (24 <= x <= 104) and (16 <= y <= 112)

            # YCbCr human skin-tone cluster
            cb = 128.0 - 0.168736 * r - 0.331264 * g + 0.5 * b
            cr = 128.0 + 0.5 * r - 0.418688 * g - 0.081312 * b
            y_luma = 0.299 * r + 0.587 * g + 0.114 * b
            is_skin = (y_luma > 60) and (77 <= cb <= 127) and (133 <= cr <= 173) and (r > g > b)
            if is_skin:
                skin_px += 1
                if in_center:
                    center_skin_px += 1
            if in_center:
                center_total += 1

            h_val, s_val, v_val = colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)
            deg = h_val * 360.0

            if s_val < 0.16 or v_val < 0.14:
                neutral_grey_px += 1
                continue

            if (deg <= 20 or deg >= 342) and s_val >= 0.35 and v_val >= 0.22:
                red_px += 1
            elif 20 < deg <= 45 and s_val >= 0.25 and v_val >= 0.25:
                earth_px += 1
            elif 42 <= deg <= 70 and s_val >= 0.28 and v_val >= 0.28:
                yellow_px += 1
            elif 70 < deg <= 165 and s_val >= 0.22 and v_val >= 0.18:
                green_px += 1
            elif 185 <= deg <= 255 and s_val >= 0.22:
                blue_px += 1
            elif 265 <= deg <= 340 and s_val >= 0.20:
                purple_px += 1

            if (deg <= 25 or deg >= 315) and 0.18 <= s_val <= 0.65 and v_val >= 0.22:
                onion_px += 1

        skin_ratio = skin_px / total_px
        center_skin_ratio = center_skin_px / max(1, center_total)
        green_ratio = green_px / total_px
        blue_ratio = blue_px / total_px
        grey_ratio = neutral_grey_px / total_px

        profile = crop_meta["profile"]

        # Reject selfies / human portraits:
        # Note: skin tones overlap slightly with pale onions/potatoes, so we check center portrait dominance
        # AND lack of strong crop saturation / earthy matte texture.
        edges = sample.filter(ImageFilter.FIND_EDGES).convert("L")
        edge_intensity = ImageStat.Stat(edges).mean[0]

        if center_skin_ratio > 0.24 and green_ratio < 0.08:
            if profile not in ("onion_produce", "earth_produce") or (skin_ratio > 0.28 and edge_intensity < 26):
                return {
                    "success": False,
                    "is_valid_crop": False,
                    "status": "rejected_non_crop",
                    "rejection_reason": "person_or_selfie",
                    "is_estimate": True,
                    "quality_grade": None,
                    "quality_score": None,
                    "detail": "This looks like a person or selfie rather than a crop photograph. Please upload a clear close-up photo of your crop.",
                    "detail_ta": "இது பயிர் புகைப்படமாகத் தெரியவில்லை (நபர்/செல்ஃபி போல் உள்ளது). தயவுசெய்து தெளிவான பயிர் புகைப்படத்தை மட்டும் பதிவேற்றவும்.",
                }

        # Reject predominantly blue/grey unrelated objects (e.g. screens, sky, paper, walls, keyboards)
        if blue_ratio > 0.30 or grey_ratio > 0.72:
            return {
                "success": False,
                "is_valid_crop": False,
                "status": "low_confidence",
                "is_estimate": True,
                "quality_grade": None,
                "quality_score": None,
                "detail": "Unable to assess – please upload a clearer crop image.",
                "detail_ta": "பயிர் தெளிவாக அடையாளம் காண முடியவில்லை – தயவுசெய்து தெளிவான பயிர் படத்தைப் பதிவேற்றவும்.",
            }

        # 4. Crop-specific visual profile validation
        crop_match_ratio = 0.0
        if profile == "red_produce":
            crop_match_ratio = (red_px + green_px * 0.5) / total_px
        elif profile == "onion_produce":
            crop_match_ratio = (onion_px + purple_px + earth_px * 0.6) / total_px
        elif profile == "earth_produce":
            crop_match_ratio = (earth_px + yellow_px * 0.4 + green_px * 0.2) / total_px
        elif profile == "yellow_green_produce":
            crop_match_ratio = (yellow_px + green_px) / total_px
        elif profile == "purple_green_produce":
            crop_match_ratio = (purple_px + green_px) / total_px
        elif profile == "red_or_green_produce":
            crop_match_ratio = (red_px + green_px) / total_px
        elif profile == "yellow_earth_produce":
            crop_match_ratio = (yellow_px + earth_px) / total_px
        elif profile == "golden_grain":
            crop_match_ratio = (yellow_px + earth_px) / total_px
        elif profile == "green_produce":
            crop_match_ratio = green_px / total_px

        if crop_match_ratio < 0.18:
            return {
                "success": False,
                "is_valid_crop": False,
                "status": "low_confidence",
                "is_estimate": True,
                "quality_grade": None,
                "quality_score": None,
                "detail": "Unable to assess – please upload a clearer crop image matching the selected crop.",
                "detail_ta": "தேர்ந்தெடுத்த பயிருடன் படம் பொருந்தவில்லை அல்லது தெளிவாக இல்லை – தெளிவான பயிர் படத்தைப் பதிவேற்றவும்.",
            }

        # 5. Honest Surface Quality Assessment (no inflated base score)
        score = 50 + min(22, int(crop_match_ratio * 35))
        reasons_en = []
        reasons_ta = []

        if edge_intensity <= 20:
            score += 14
            reasons_en.append("Smooth, uniform surface with low visible blemish edges")
            reasons_ta.append("பயிரின் மேற்பரப்பு சீராகவும் கறைகள் குறைவாகவும் உள்ளது")
        elif edge_intensity <= 32:
            score += 4
            reasons_en.append("Moderate surface texture variations visible")
            reasons_ta.append("மேற்பரப்பில் சிறிய அளவு தரம் வேறுபாடுகள் தெரிகின்றன")
        else:
            score -= 14
            reasons_en.append("High surface roughness or spot irregularities detected")
            reasons_ta.append("மேற்பரப்பில் அதிக கறைகள் அல்லது சீரற்ற தன்மை தெரிகிறது")

        if 65 <= brightness <= 205:
            score += 8
            reasons_en.append("Clear natural lighting")
            reasons_ta.append("நல்ல வெளிச்சத்தில் தெளிவாக உள்ளது")
        else:
            score -= 8
            reasons_en.append("Dim or harsh lighting affects surface clarity")
            reasons_ta.append("வெளிச்சம் குறைவாகவோ அதிகமாகவோ உள்ளது")

        if profile == "earth_produce" and green_ratio > 0.25:
            score -= 18
            reasons_en.append("Green tint detected on surface")
            reasons_ta.append("மேற்பரப்பில் பச்சை நிறம் அதிகமாக உள்ளது")

        final_score = max(25, min(92, int(score)))
        if final_score >= 74:
            grade = "Good"
            tamil_grade = "உயர்தரம் (Good)"
        elif final_score >= 54:
            grade = "Medium"
            tamil_grade = "நடுத்தர தரம் (Medium)"
        else:
            grade = "Poor"
            tamil_grade = "குறைந்த தரம் (Poor)"

        return {
            "success": True,
            "is_valid_crop": True,
            "status": "assessed",
            "is_estimate": True,
            "quality_grade": grade,
            "tamil_grade": tamil_grade,
            "quality_score": final_score,
            "confidence": round(min(0.95, 0.45 + crop_match_ratio * 0.6), 2),
            "features": reasons_en,
            "recommendation": "; ".join(reasons_en) + ".",
            "tamil_recommendation": "; ".join(reasons_ta) + ".",
            "disclaimer": "Image-based visual estimate only, not a laboratory quality test.",
            "disclaimer_ta": "இது படத்தின் அடிப்படையிலான தோராய மதிப்பீடு மட்டுமே; ஆய்வக தரச் சான்றிதழ் அல்ல.",
        }

    except Exception as e:
        return {
            "success": False,
            "is_valid_crop": False,
            "status": "error",
            "is_estimate": True,
            "quality_grade": None,
            "quality_score": None,
            "detail": f"Unable to assess – please upload a clearer crop image ({str(e)}).",
            "detail_ta": "படத்தைச் சரிபார்க்க முடியவில்லை – தெளிவான பயிர் படத்தைப் பதிவேற்றவும்.",
        }
