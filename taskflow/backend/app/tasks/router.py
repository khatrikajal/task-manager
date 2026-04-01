from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, func, and_
from datetime import datetime, date, timedelta
from app.database import get_db
from app.models import Task, Comment, Project, ProjectMember, User, RoleEnum, StatusEnum
from app.schemas import TaskCreate, TaskUpdate, CommentCreate
from app.auth.utils import get_current_user, require_role

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])

def task_out(task: Task) -> dict:
    return {
        "id": task.id,
        "title": task.title,
        "description": task.description,
        "project_id": task.project_id,
        "assigned_to": task.assigned_to,
        "created_by": task.created_by,
        "priority": task.priority,
        "status": task.status,
        "deadline": task.deadline,
        "completed_at": task.completed_at,
        "created_at": task.created_at,
        "assignee": {"id": task.assignee.id, "name": task.assignee.name, "email": task.assignee.email, "role": task.assignee.role, "is_active": task.assignee.is_active, "created_at": task.assignee.created_at} if task.assignee else None,
        "creator": {"id": task.creator.id, "name": task.creator.name, "email": task.creator.email, "role": task.creator.role, "is_active": task.creator.is_active, "created_at": task.creator.created_at},
        "comments": [
            {"id": c.id, "message": c.message, "created_at": c.created_at,
             "user": {"id": c.user.id, "name": c.user.name, "email": c.user.email, "role": c.user.role, "is_active": c.user.is_active, "created_at": c.user.created_at}}
            for c in task.comments
        ]
    }

@router.post("/", status_code=201)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Employees can create personal tasks (assigned to themselves, no project required)
    if current_user.role == RoleEnum.employee:
        # Employees can only create tasks for themselves (personal tasks)
        if data.project_id:
            raise HTTPException(status_code=403, detail="Employees can only create personal tasks (no project)")
        # Auto-assign to themselves
        task_data = data.model_dump()
        task_data['assigned_to'] = current_user.id
        task = Task(**task_data, created_by=current_user.id)
    else:
        task = Task(**data.model_dump(), created_by=current_user.id)

    db.add(task)
    db.commit()
    db.refresh(task)
    return {"message": "Task created", "task_id": task.id}

@router.get("/")
def get_tasks(
    project_id: int = None,
    date_filter: str = Query(None, description="Filter by date: today, this_week, upcoming, overdue"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Task).options(
        joinedload(Task.assignee),
        joinedload(Task.creator),
        joinedload(Task.comments).joinedload(Comment.user)
    )

    if project_id:
        query = query.filter(Task.project_id == project_id)

    # Role-based filtering
    if current_user.role == RoleEnum.employee:
        # Employees see their own tasks (assigned or created by them)
        query = query.filter(
            or_(
                Task.assigned_to == current_user.id,
                Task.created_by == current_user.id
            )
        )
    elif current_user.role == RoleEnum.team_lead:
        # Team lead sees tasks in projects they're members of + their personal tasks
        lead_project_ids = db.query(ProjectMember.project_id).filter(
            ProjectMember.user_id == current_user.id
        ).all()
        ids = [p[0] for p in lead_project_ids]
        query = query.filter(
            or_(
                Task.project_id.in_(ids),
                Task.created_by == current_user.id,
                Task.project_id.is_(None)  # Personal tasks
            )
        )

    # Date filtering
    today = date.today()
    if date_filter == "today":
        # Tasks due today OR created today
        query = query.filter(
            or_(
                func.date(Task.deadline) == today,
                func.date(Task.created_at) == today
            )
        )
    elif date_filter == "this_week":
        week_start = today - timedelta(days=today.weekday())
        week_end = week_start + timedelta(days=6)
        query = query.filter(
            or_(
                and_(Task.deadline >= week_start, Task.deadline <= week_end),
                and_(func.date(Task.created_at) >= week_start, func.date(Task.created_at) <= week_end)
            )
        )
    elif date_filter == "upcoming":
        # Tasks due in the next 7 days
        next_week = today + timedelta(days=7)
        query = query.filter(
            Task.deadline >= today,
            Task.deadline <= next_week,
            Task.status != StatusEnum.done
        )
    elif date_filter == "overdue":
        query = query.filter(
            Task.deadline < today,
            Task.status != StatusEnum.done
        )

    tasks = query.order_by(Task.created_at.desc()).all()
    return [task_out(t) for t in tasks]

@router.get("/calendar")
def get_calendar_tasks(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2020, le=2100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get tasks for calendar view, grouped by date"""
    # Calculate month boundaries
    first_day = date(year, month, 1)
    if month == 12:
        last_day = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        last_day = date(year, month + 1, 1) - timedelta(days=1)

    query = db.query(Task).options(
        joinedload(Task.assignee),
        joinedload(Task.creator)
    )

    # Role-based filtering (same as get_tasks)
    if current_user.role == RoleEnum.employee:
        query = query.filter(
            or_(
                Task.assigned_to == current_user.id,
                Task.created_by == current_user.id
            )
        )
    elif current_user.role == RoleEnum.team_lead:
        lead_project_ids = db.query(ProjectMember.project_id).filter(
            ProjectMember.user_id == current_user.id
        ).all()
        ids = [p[0] for p in lead_project_ids]
        query = query.filter(
            or_(
                Task.project_id.in_(ids),
                Task.created_by == current_user.id,
                Task.project_id.is_(None)
            )
        )

    # Filter by date range (deadline or created_at within month)
    query = query.filter(
        or_(
            and_(Task.deadline >= first_day, Task.deadline <= last_day),
            and_(func.date(Task.created_at) >= first_day, func.date(Task.created_at) <= last_day)
        )
    )

    tasks = query.order_by(Task.deadline.asc()).all()

    # Group by date
    calendar_data = {}
    for task in tasks:
        # Use deadline date if exists, otherwise created_at date
        task_date = task.deadline.date() if task.deadline else task.created_at.date()
        date_key = task_date.isoformat()

        if date_key not in calendar_data:
            calendar_data[date_key] = []

        calendar_data[date_key].append({
            "id": task.id,
            "title": task.title,
            "priority": task.priority,
            "status": task.status,
            "deadline": task.deadline,
            "created_at": task.created_at,
            "project_id": task.project_id,
            "assigned_to": task.assigned_to,
            "assignee_name": task.assignee.name if task.assignee else None
        })

    return {
        "month": month,
        "year": year,
        "tasks": calendar_data
    }

@router.get("/my")
def get_my_tasks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    tasks = db.query(Task).options(
        joinedload(Task.assignee), joinedload(Task.creator),
        joinedload(Task.comments).joinedload(Comment.user)
    ).filter(
        or_(
            Task.assigned_to == current_user.id,
            Task.created_by == current_user.id
        )
    ).order_by(Task.deadline.asc()).all()
    return [task_out(t) for t in tasks]

@router.get("/{task_id}")
def get_task(task_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    task = db.query(Task).options(
        joinedload(Task.assignee), joinedload(Task.creator),
        joinedload(Task.comments).joinedload(Comment.user)
    ).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task_out(task)

@router.put("/{task_id}")
def update_task(
    task_id: int,
    data: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Employees can only update status of their own tasks
    if current_user.role == RoleEnum.employee:
        if task.assigned_to != current_user.id and task.created_by != current_user.id:
            raise HTTPException(status_code=403, detail="Not your task")
        if data.status:
            task.status = data.status
            if data.status == StatusEnum.done:
                task.completed_at = datetime.utcnow()
        db.commit()
        return {"message": "Task status updated"}

    for key, value in data.model_dump(exclude_none=True).items():
        setattr(task, key, value)
    if data.status == StatusEnum.done and not task.completed_at:
        task.completed_at = datetime.utcnow()
    db.commit()
    return {"message": "Task updated"}

@router.delete("/{task_id}")
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Employees can delete their own personal tasks (no project)
    if current_user.role == RoleEnum.employee:
        if task.created_by != current_user.id or task.project_id is not None:
            raise HTTPException(status_code=403, detail="You can only delete your own personal tasks")

    db.delete(task)
    db.commit()
    return {"message": "Task deleted"}

@router.post("/{task_id}/comments", status_code=201)
def add_comment(
    task_id: int,
    data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    comment = Comment(task_id=task_id, user_id=current_user.id, message=data.message)
    db.add(comment)
    db.commit()
    return {"message": "Comment added"}

@router.post("/{task_id}/self-assign")
def self_assign(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.assigned_to:
        raise HTTPException(status_code=400, detail="Task already assigned")
    task.assigned_to = current_user.id
    db.commit()
    return {"message": "Task self-assigned"}
