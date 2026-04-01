from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from app.models import RoleEnum, PriorityEnum, StatusEnum, ProjectStatusEnum

# ─── Auth Schemas ───────────────────────────────────────────────
class SignupSchema(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: RoleEnum = RoleEnum.employee


class VerifySignupOTPSchema(BaseModel):
    signup_token: str
    otp_code: str

class LoginSchema(BaseModel):
    email: EmailStr
    password: str

class VerifyLoginOTPSchema(BaseModel):
    otp_token: str
    otp_code: str

class ForgotPasswordSchema(BaseModel):
    email: EmailStr

class ResetPasswordSchema(BaseModel):
    token: str
    new_password: str

class ProvisionUserSchema(BaseModel):
    name: str
    email: EmailStr
    role: RoleEnum

class UpdateUserRoleSchema(BaseModel):
    role: RoleEnum

class TokenSchema(BaseModel):
    access_token: str
    token_type: str
    user: dict

# ─── User Schemas ────────────────────────────────────────────────
class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: RoleEnum
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

# ─── Project Schemas ─────────────────────────────────────────────
class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    deadline: Optional[datetime] = None
    priority: PriorityEnum = PriorityEnum.medium

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    deadline: Optional[datetime] = None
    priority: Optional[PriorityEnum] = None
    status: Optional[ProjectStatusEnum] = None

class ProjectMemberAdd(BaseModel):
    user_id: int
    role: str = "member"  # lead or member

class ProjectMemberOut(BaseModel):
    id: int
    user_id: int
    role: str
    user: UserOut

    class Config:
        from_attributes = True

class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    deadline: Optional[datetime]
    priority: PriorityEnum
    status: ProjectStatusEnum
    created_by: int
    created_at: datetime
    members: List[ProjectMemberOut] = []
    task_count: Optional[int] = 0
    completed_task_count: Optional[int] = 0

    class Config:
        from_attributes = True

# ─── Task Schemas ────────────────────────────────────────────────
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    project_id: Optional[int] = None  # Optional for personal/daily tasks
    assigned_to: Optional[int] = None
    priority: PriorityEnum = PriorityEnum.medium
    deadline: Optional[datetime] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_to: Optional[int] = None
    priority: Optional[PriorityEnum] = None
    status: Optional[StatusEnum] = None
    deadline: Optional[datetime] = None

class CommentCreate(BaseModel):
    message: str

class CommentOut(BaseModel):
    id: int
    message: str
    created_at: datetime
    user: UserOut

    class Config:
        from_attributes = True

class TaskOut(BaseModel):
    id: int
    title: str
    description: Optional[str]
    project_id: Optional[int]  # Optional for personal tasks
    assigned_to: Optional[int]
    created_by: int
    priority: PriorityEnum
    status: StatusEnum
    deadline: Optional[datetime]
    completed_at: Optional[datetime]
    created_at: datetime
    assignee: Optional[UserOut]
    creator: UserOut
    comments: List[CommentOut] = []

    class Config:
        from_attributes = True

# ─── Performance Schemas ──────────────────────────────────────────
class PerformanceOut(BaseModel):
    user_id: int
    user_name: str
    user_email: str
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    in_progress_tasks: int
    todo_tasks: int
    completion_rate: float
    on_time_rate: float

# ─── AI Schemas ────────────────────────────────────────────────────
class AIMessageSchema(BaseModel):
    message: str
