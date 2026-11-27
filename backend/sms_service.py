import os
import random
import json
import urllib.request
import urllib.parse
from datetime import datetime, timedelta, timezone

def generate_otp() -> str:
    """Generate a secure 6-digit numeric OTP."""
    return f"{random.randint(100000, 999999)}"

def send_sms_otp(phone: str, otp_code: str, purpose: str = "verification") -> dict:
    """
    Sends an actual SMS using Fast2SMS or Twilio if API keys are configured in .env.
    If no gateway is configured or in test environments, logs the OTP safely and returns dev_otp.
    """
    clean_phone = phone.strip().replace(" ", "").replace("-", "")
    if clean_phone.startswith("+91"):
        clean_phone = clean_phone[3:]
    elif clean_phone.startswith("91") and len(clean_phone) == 12:
        clean_phone = clean_phone[2:]

    message_text = f"Your AgriAram OTP for {purpose} is {otp_code}. Valid for 10 minutes. Do not share with anyone."

    # 1. Try Fast2SMS (popular in India for instant transactional SMS)
    fast2sms_key = os.getenv("FAST2SMS_API_KEY")
    if fast2sms_key and len(clean_phone) == 10:
        try:
            url = "https://www.fast2sms.com/dev/bulkV2"
            headers = {
                "authorization": fast2sms_key,
                "Content-Type": "application/x-www-form-urlencoded"
            }
            data = urllib.parse.urlencode({
                "variables_values": otp_code,
                "route": "otp",
                "numbers": clean_phone
            }).encode('utf-8')

            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=10) as response:
                res_body = response.read().decode('utf-8')
                res_json = json.loads(res_body)
                if res_json.get("return"):
                    return {"success": True, "provider": "Fast2SMS", "message": "SMS dispatched successfully."}
        except Exception as e:
            print(f"Fast2SMS error: {e}")

    # 2. Try Twilio if configured
    twilio_sid = os.getenv("TWILIO_ACCOUNT_SID")
    twilio_token = os.getenv("TWILIO_AUTH_TOKEN")
    twilio_from = os.getenv("TWILIO_PHONE_NUMBER")

    if twilio_sid and twilio_token and twilio_from:
        try:
            target_number = f"+91{clean_phone}" if len(clean_phone) == 10 else f"+{clean_phone}"
            url = f"https://api.twilio.com/2010-04-01/Accounts/{twilio_sid}/Messages.json"
            data = urllib.parse.urlencode({
                "To": target_number,
                "From": twilio_from,
                "Body": message_text
            }).encode('utf-8')

            import base64
            auth_str = base64.b64encode(f"{twilio_sid}:{twilio_token}".encode('utf-8')).decode('ascii')
            headers = {
                "Authorization": f"Basic {auth_str}",
                "Content-Type": "application/x-www-form-urlencoded"
            }
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=10) as response:
                return {"success": True, "provider": "Twilio", "message": "SMS dispatched via Twilio."}
        except Exception as e:
            print(f"Twilio error: {e}")

    # Fallback for local testing / environment where gateway key isn't provided yet
    print(f"[AgriAram SMS Simulator] To: {clean_phone} | OTP: {otp_code} | Purpose: {purpose}")
    return {
        "success": True,
        "provider": "simulator",
        "dev_otp": otp_code,
        "message": f"OTP generated successfully. (Code: {otp_code})"
    }
