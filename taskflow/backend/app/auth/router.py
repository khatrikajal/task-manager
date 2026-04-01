from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.auth.change_password import ChangePasswordSchema
from app.auth.utils import (
    NEW_USER_SETUP_EXPIRE_HOURS,
    OTP_TOKEN_EXPIRE_MINUTES,
    RESET_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    create_login_otp_token,
    create_signup_otp_token,
    decode_login_otp_token,
    decode_signup_otp_token,
    generate_otp_code,
    generate_reset_token,
    generate_temporary_password,
    get_current_user,
    hash_otp_code,
    hash_password,
    send_account_credentials_email,
    send_login_otp_email,
    send_reset_email,
    send_signup_otp_email,
    verify_password,
)
from app.database import get_db
from app.models import RoleEnum, User
from app.schemas import (
    ForgotPasswordSchema,
    LoginSchema,
    ProvisionUserSchema,
    ResetPasswordSchema,
    SignupSchema,
    TokenSchema,
    UpdateUserRoleSchema,
    UserOut,
    VerifyLoginOTPSchema,
    VerifySignupOTPSchema,
)

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _token_user_payload(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role.value}


@router.post("/signup")
def signup(data: SignupSchema, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_count = db.query(User).count()
    if user_count > 0:
        raise HTTPException(
            status_code=403,
            detail="Public signup is disabled. Ask your manager to create your account.",
        )

    otp_code = generate_otp_code()
    signup_token = create_signup_otp_token(
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        otp_code=otp_code,
    )
    send_signup_otp_email(data.email, data.name, otp_code)

    return {
        "message": "Verification OTP sent to your email",
        "signup_token": signup_token,
        "otp_expires_in_minutes": OTP_TOKEN_EXPIRE_MINUTES,
    }


@router.post("/signup/verify", status_code=201)
def verify_signup(data: VerifySignupOTPSchema, db: Session = Depends(get_db)):
    payload = decode_signup_otp_token(data.signup_token)
    if hash_otp_code(data.otp_code) != payload.get("otp_hash"):
        raise HTTPException(status_code=401, detail="Invalid OTP code")

    existing = db.query(User).filter(User.email == payload.get("email")).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_count = db.query(User).count()
    if user_count > 0:
        raise HTTPException(
            status_code=403,
            detail="Public signup is disabled. Ask your manager to create your account.",
        )

    user = User(
        name=payload.get("name"),
        email=payload.get("email"),
        password=payload.get("password_hash"),
        role=RoleEnum.manager,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "message": "Email verified. First manager account created successfully",
        "user_id": user.id,
    }


@router.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    if user.role == RoleEnum.manager:
        otp_code = generate_otp_code()
        otp_token = create_login_otp_token(user.id, otp_code)
        send_login_otp_email(user.email, user.name, otp_code)
        return {
            "requires_otp": True,
            "otp_token": otp_token,
            "otp_expires_in_minutes": OTP_TOKEN_EXPIRE_MINUTES,
            "message": "OTP sent to your registered email",
        }

    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return {
        "requires_otp": False,
        "access_token": token,
        "token_type": "bearer",
        "user": _token_user_payload(user),
    }


@router.post("/verify-login-otp", response_model=TokenSchema)
def verify_login_otp(data: VerifyLoginOTPSchema, db: Session = Depends(get_db)):
    payload = decode_login_otp_token(data.otp_token)
    if hash_otp_code(data.otp_code) != payload.get("otp_hash"):
        raise HTTPException(status_code=401, detail="Invalid OTP code")

    user = db.query(User).filter(User.id == int(payload.get("sub"))).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid account")

    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _token_user_payload(user),
    }


@router.post("/forgot-password")
def forgot_password(data: ForgotPasswordSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        return {"message": "If this email exists, a reset link has been sent"}

    token = generate_reset_token()
    user.reset_token = token
    user.reset_token_expires = datetime.utcnow() + timedelta(minutes=RESET_TOKEN_EXPIRE_MINUTES)
    db.commit()

    send_reset_email(user.email, token, user.name)
    return {"message": "If this email exists, a reset link has been sent"}


@router.post("/reset-password")
def reset_password(data: ResetPasswordSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.reset_token == data.token).first()
    if not user or not user.reset_token_expires:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    if user.reset_token_expires < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Reset token has expired")

    user.password = hash_password(data.new_password)
    user.reset_token = None
    user.reset_token_expires = None
    db.commit()

    return {"message": "Password reset successfully"}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.get("/users", response_model=list[UserOut])
def get_all_users(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role not in [RoleEnum.manager, RoleEnum.team_lead]:
        raise HTTPException(status_code=403, detail="You do not have permission to view team members")
    return db.query(User).filter(User.is_active == True).all()


@router.post("/users", status_code=201)
def create_user_by_role(
    data: ProvisionUserSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role not in [RoleEnum.manager, RoleEnum.team_lead]:
        raise HTTPException(status_code=403, detail="You do not have permission to create users")

    if current_user.role == RoleEnum.team_lead and data.role != RoleEnum.employee:
        raise HTTPException(status_code=403, detail="Team leads can only create employee accounts")

    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    temporary_password = generate_temporary_password()
    setup_token = generate_reset_token()

    new_user = User(
        name=data.name,
        email=data.email,
        password=hash_password(temporary_password),
        role=data.role,
        reset_token=setup_token,
        reset_token_expires=datetime.utcnow() + timedelta(hours=NEW_USER_SETUP_EXPIRE_HOURS),
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    send_account_credentials_email(
        to_email=new_user.email,
        full_name=new_user.name,
        role=new_user.role.value,
        temp_password=temporary_password,
        created_by_name=current_user.name,
        setup_token=setup_token,
    )

    return {
        "message": "User account created and credentials sent to email",
        "user_id": new_user.id,
    }


@router.patch("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    data: UpdateUserRoleSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != RoleEnum.manager:
        raise HTTPException(status_code=403, detail="Only manager can update roles")

    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    if target_user.role == RoleEnum.manager and data.role != RoleEnum.manager:
        manager_count = db.query(User).filter(User.role == RoleEnum.manager, User.is_active == True).count()
        if manager_count <= 1:
            raise HTTPException(status_code=400, detail="At least one manager must remain in the system")

    target_user.role = data.role
    db.commit()

    return {
        "message": "User role updated successfully",
        "user": _token_user_payload(target_user),
    }


@router.post("/change-password")
def change_password(
    data: ChangePasswordSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(data.current_password, current_user.password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    current_user.password = hash_password(data.new_password)
    db.commit()

    return {"message": "Password changed successfully"}
