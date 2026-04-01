from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models import Task, User, ProjectMember, RoleEnum, StatusEnum
from app.auth.utils import get_current_user

router = APIRouter(prefix="/api/performance", tags=["Performance"])

def calculate_performance(user: User, tasks: list) -> dict:
    total = len(tasks)
    completed = [t for t in tasks if t.status == StatusEnum.done]
    overdue = [t for t in tasks if t.deadline and t.deadline < datetime.utcnow() and t.status != StatusEnum.done]
    in_progress = [t for t in tasks if t.status == StatusEnum.in_progress]
    todo = [t for t in tasks if t.status == StatusEnum.todo]
    on_time = [t for t in completed if t.deadline and t.completed_at and t.completed_at <= t.deadline]

    return {
        "user_id": user.id,
        "user_name": user.name,
        "user_email": user.email,
        "total_tasks": total,
        "completed_tasks": len(completed),
        "overdue_tasks": len(overdue),
        "in_progress_tasks": len(in_progress),
        "todo_tasks": len(todo),
        "completion_rate": round((len(completed) / total * 100) if total > 0 else 0, 1),
        "on_time_rate": round((len(on_time) / len(completed) * 100) if completed else 0, 1),
    }

@router.get("/")
def get_all_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role == RoleEnum.employee:
        # Only their own
        tasks = db.query(Task).filter(Task.assigned_to == current_user.id).all()
        return [calculate_performance(current_user, tasks)]

    if current_user.role == RoleEnum.team_lead:
        # Team members in lead's projects
        project_ids = [p[0] for p in db.query(ProjectMember.project_id).filter(
            ProjectMember.user_id == current_user.id).all()]
        member_ids = list(set([
            m[0] for m in db.query(ProjectMember.user_id).filter(
                ProjectMember.project_id.in_(project_ids)).all()
        ]))
        users = db.query(User).filter(User.id.in_(member_ids)).all()
    else:
        # Manager sees all
        users = db.query(User).filter(User.is_active == True).all()

    result = []
    for user in users:
        tasks = db.query(Task).filter(Task.assigned_to == user.id).all()
        result.append(calculate_performance(user, tasks))
    return result

@router.get("/me")
def get_my_performance(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tasks = db.query(Task).filter(Task.assigned_to == current_user.id).all()
    return calculate_performance(current_user, tasks)

@router.get("/user/{user_id}")
def get_user_performance(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="User not found")
    tasks = db.query(Task).filter(Task.assigned_to == user_id).all()
    return calculate_performance(user, tasks)
