from datetime import datetime, timedelta
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User
from dotenv import load_dotenv
import hashlib
import os
import secrets
import smtplib

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "change-this-secret")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60))
RESET_TOKEN_EXPIRE_MINUTES = int(os.getenv("RESET_TOKEN_EXPIRE_MINUTES", 30))
OTP_TOKEN_EXPIRE_MINUTES = int(os.getenv("OTP_TOKEN_EXPIRE_MINUTES", 10))
NEW_USER_SETUP_EXPIRE_HOURS = int(os.getenv("NEW_USER_SETUP_EXPIRE_HOURS", 24))
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")
APP_NAME = os.getenv("APP_NAME", "TaskFlow AI")
DEFAULT_ACCENT = "#6c63ff"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def create_login_otp_token(user_id: int, otp_code: str) -> str:
    payload = {
        "sub": str(user_id),
        "type": "login_otp",
        "otp_hash": hash_otp_code(otp_code),
        "exp": datetime.utcnow() + timedelta(minutes=OTP_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def create_signup_otp_token(name: str, email: str, password_hash: str, otp_code: str) -> str:
    payload = {
        "type": "signup_otp",
        "name": name,
        "email": email,
        "password_hash": password_hash,
        "otp_hash": hash_otp_code(otp_code),
        "exp": datetime.utcnow() + timedelta(minutes=OTP_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def decode_login_otp_token(otp_token: str) -> dict:
    try:
        payload = jwt.decode(otp_token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired OTP session") from exc
    if payload.get("type") != "login_otp":
        raise HTTPException(status_code=400, detail="Invalid OTP token type")
    if not payload.get("sub") or not payload.get("otp_hash"):
        raise HTTPException(status_code=400, detail="OTP payload is incomplete")
    return payload


def decode_signup_otp_token(signup_token: str) -> dict:
    try:
        payload = jwt.decode(signup_token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired signup session") from exc
    if payload.get("type") != "signup_otp":
        raise HTTPException(status_code=400, detail="Invalid signup token type")
    required_fields = ["name", "email", "password_hash", "otp_hash"]
    if any(not payload.get(key) for key in required_fields):
        raise HTTPException(status_code=400, detail="Signup payload is incomplete")
    return payload


def generate_reset_token() -> str:
    return secrets.token_urlsafe(32)


def generate_otp_code() -> str:
    return "".join(str(secrets.randbelow(10)) for _ in range(6))


def hash_otp_code(otp_code: str) -> str:
    raw = f"{otp_code}:{SECRET_KEY}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def generate_temporary_password(length: int = 12) -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*"
    return "".join(secrets.choice(alphabet) for _ in range(length))


def build_reset_url(token: str) -> str:
    return f"{FRONTEND_URL.rstrip('/')}/reset-password?token={token}"


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: int = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None or not user.is_active:
        raise credentials_exception
    return user


def require_role(*roles):
    def checker(current_user: User = Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required roles: {roles}"
            )
        return current_user

    return checker


def _read_env(*names: str, default: str = "") -> str:
    for name in names:
        value = os.getenv(name)
        if value is not None and value != "":
            return value
    return default


def _smtp_settings() -> dict:
    host = _read_env("SMTP_HOST", "EMAIL_HOST", default="smtp.gmail.com")
    port = int(_read_env("SMTP_PORT", "EMAIL_PORT", default="587"))
    username = _read_env("SMTP_USER", "EMAIL_HOST_USER", default="")
    password = _read_env("SMTP_PASSWORD", "EMAIL_HOST_PASSWORD", default="")
    from_email = _read_env("EMAILS_FROM", "DEFAULT_FROM_EMAIL", default=username)
    return {
        "host": host,
        "port": port,
        "username": username,
        "password": password,
        "from_email": from_email,
    }


def _email_shell(title: str, subtitle: str, body_html: str, action_label: str, action_url: str) -> str:
    return f"""
    <html>
      <body style="margin:0;padding:0;background:#0f1221;font-family:Arial,sans-serif;color:#111827;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px;background:#0f1221;">
          <tr>
            <td align="center">
              <table width="620" cellpadding="0" cellspacing="0" style="max-width:620px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e5e7eb;">
                <tr>
                  <td style="background:linear-gradient(120deg,{DEFAULT_ACCENT},#3b82f6);padding:28px 28px 24px;">
                    <p style="margin:0;color:#f5f3ff;font-size:13px;letter-spacing:0.5px;">{APP_NAME}</p>
                    <h1 style="margin:8px 0 4px;color:#ffffff;font-size:26px;line-height:1.2;">{title}</h1>
                    <p style="margin:0;color:#eef2ff;font-size:14px;">{subtitle}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:26px 28px 6px;">
                    {body_html}
                    <p style="margin:24px 0 0;">
                      <a href="{action_url}" style="display:inline-block;background:{DEFAULT_ACCENT};color:#ffffff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700;">{action_label}</a>
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 28px 28px;color:#6b7280;font-size:12px;border-top:1px solid #f3f4f6;">
                    <p style="margin:0;">If this action was not requested by you, ignore this email and contact your administrator.</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
    """


def send_html_email(to_email: str, subject: str, html: str) -> None:
    smtp = _smtp_settings()
    if not smtp["from_email"] or not smtp["username"] or not smtp["password"]:
        print("[Email Error] SMTP credentials are not configured")
        return

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = smtp["from_email"]
    msg["To"] = to_email
    msg.attach(MIMEText(html, "html"))

    try:
        with smtplib.SMTP(smtp["host"], smtp["port"], timeout=20) as server:
            server.starttls()
            server.login(smtp["username"], smtp["password"])
            server.sendmail(smtp["from_email"], to_email, msg.as_string())
    except Exception as exc:
        print(f"[Email Error] {exc}")


def send_reset_email(to_email: str, token: str, name: str) -> None:
    reset_url = build_reset_url(token)
    body = f"""
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">Hi {name},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">
        We received a request to reset your password. This secure link will expire in {RESET_TOKEN_EXPIRE_MINUTES} minutes.
      </p>
      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;">For security, this link is single-purpose and tied to your account.</p>
    """
    html = _email_shell(
        title="Reset your password",
        subtitle="Use the button below to safely create a new password.",
        body_html=body,
        action_label="Reset Password",
        action_url=reset_url,
    )
    send_html_email(to_email, f"{APP_NAME} | Password reset", html)


def send_login_otp_email(to_email: str, name: str, otp_code: str) -> None:
    body = f"""
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">Hi {name},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">
        A manager login attempt requires one-time verification. Enter this OTP in the app.
      </p>
      <div style="display:inline-block;background:#f3f4f6;border:1px dashed #cbd5e1;border-radius:12px;padding:12px 18px;font-size:30px;font-weight:800;letter-spacing:8px;color:#111827;">
        {otp_code}
      </div>
      <p style="margin:14px 0 6px;font-size:13px;color:#6b7280;">This OTP expires in {OTP_TOKEN_EXPIRE_MINUTES} minutes.</p>
    """
    html = _email_shell(
        title="Manager login verification",
        subtitle="Use this one-time password to finish sign in.",
        body_html=body,
        action_label="Open TaskFlow",
        action_url=FRONTEND_URL,
    )
    send_html_email(to_email, f"{APP_NAME} | Login OTP", html)


def send_signup_otp_email(to_email: str, name: str, otp_code: str) -> None:
    body = f"""
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">Hi {name},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">
        Verify your email to complete account setup. Enter this OTP in the signup screen.
      </p>
      <div style="display:inline-block;background:#f3f4f6;border:1px dashed #cbd5e1;border-radius:12px;padding:12px 18px;font-size:30px;font-weight:800;letter-spacing:8px;color:#111827;">
        {otp_code}
      </div>
      <p style="margin:14px 0 6px;font-size:13px;color:#6b7280;">This OTP expires in {OTP_TOKEN_EXPIRE_MINUTES} minutes.</p>
    """
    html = _email_shell(
        title="Verify your email",
        subtitle="Complete signup securely with one-time verification.",
        body_html=body,
        action_label="Open TaskFlow",
        action_url=FRONTEND_URL,
    )
    send_html_email(to_email, f"{APP_NAME} | Signup verification OTP", html)


def send_account_credentials_email(
    to_email: str,
    full_name: str,
    role: str,
    temp_password: str,
    created_by_name: str,
    setup_token: str,
) -> None:
    setup_url = build_reset_url(setup_token)
    role_label = role.replace("_", " ").title()
    body = f"""
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">Hi {full_name},</p>
      <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#111827;">
        Your account was created by <strong>{created_by_name}</strong>. Use the credentials below and set your own password immediately.
      </p>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 12px;">
        <tr>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;background:#f9fafb;font-size:13px;color:#6b7280;">Role</td>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;font-size:14px;color:#111827;font-weight:600;">{role_label}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;background:#f9fafb;font-size:13px;color:#6b7280;">Email</td>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;font-size:14px;color:#111827;">{to_email}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;background:#f9fafb;font-size:13px;color:#6b7280;">Temporary Password</td>
          <td style="padding:8px 12px;border:1px solid #e5e7eb;font-size:14px;color:#111827;font-weight:700;">{temp_password}</td>
        </tr>
      </table>
      <p style="margin:0 0 6px;font-size:13px;color:#6b7280;">
        Password setup link expires in {NEW_USER_SETUP_EXPIRE_HOURS} hours.
      </p>
    """
    html = _email_shell(
        title="Your account is ready",
        subtitle="Sign in securely and personalize your password.",
        body_html=body,
        action_label="Set New Password",
        action_url=setup_url,
    )
    send_html_email(to_email, f"{APP_NAME} | Your account credentials", html)
