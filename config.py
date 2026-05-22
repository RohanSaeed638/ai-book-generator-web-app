from dotenv import load_dotenv
import os

load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

SMTP_HOST        = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT        = int(os.getenv("SMTP_PORT", 587))
SMTP_USER        = os.getenv("SMTP_USER", "")
SMTP_PASS        = os.getenv("SMTP_PASS", "")
NOTIFY_TO_EMAIL  = os.getenv("NOTIFY_TO_EMAIL", "")
TEAMS_WEBHOOK    = os.getenv("TEAMS_WEBHOOK_URL", "")

POLL_INTERVAL    = int(os.getenv("POLL_INTERVAL_SECONDS", 30))   # seconds between DB checks
MAX_POLLS        = int(os.getenv("MAX_POLLS", 120))               # give up after N polls
