from config import (SMTP_HOST  ,SMTP_PORT   ,SMTP_USER  ,SMTP_PASS    ,NOTIFY_TO_EMAIL ,TEAMS_WEBHOOK )  
import requests
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def notify(subject: str, message: str):
    """Send email + Teams webhook. Silently skips if credentials not set."""

    print(f"  [NOTIFY] {subject}")

    # Email
    if SMTP_USER and NOTIFY_TO_EMAIL:
        try:
            msg = MIMEMultipart()
            msg["From"]    = SMTP_USER
            msg["To"]      = NOTIFY_TO_EMAIL
            msg["Subject"] = subject
            msg.attach(MIMEText(message, "plain"))
            with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as s:
                s.ehlo()
                s.starttls()
                s.login(SMTP_USER, SMTP_PASS)
                s.send_message(msg)
            print(f"    Email sent to {NOTIFY_TO_EMAIL}")
        except Exception as e:
            print(f"    Email failed: {e}")

    # MS Teams
    if TEAMS_WEBHOOK:
        try:
            payload = {
                "@type": "MessageCard",
                "@context": "http://schema.org/extensions",
                "themeColor": "0078D4",
                "summary": subject,
                "sections": [{"activityTitle": subject, "activityText": message}]
            }
            requests.post(TEAMS_WEBHOOK, json=payload, timeout=10)
            print("    Teams webhook sent.")
        except Exception as e:
            print(f"    Teams webhook failed: {e}")

