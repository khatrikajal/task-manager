from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from app.database import get_db
from app.models import Project, ProjectMember, Task, User, RoleEnum
from app.schemas import ProjectCreate, ProjectUpdate, ProjectMemberAdd, ProjectOut
from app.auth.utils import get_current_user, require_role

router = APIRouter(prefix="/api/projects", tags=["Projects"])

def project_out(project: Project) -> dict:
    tasks = project.tasks or []
    completed = sum(1 for t in tasks if t.status == "done")
    data = {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "deadline": project.deadline,
        "priority": project.priority,
        "status": project.status,
        "created_by": project.created_by,
        "created_at": project.created_at,
        "members": [
            {"id": m.id, "user_id": m.user_id, "role": m.role, "user": {
                "id": m.user.id, "name": m.user.name, "email": m.user.email,
                "role": m.user.role, "is_active": m.user.is_active, "created_at": m.user.created_at
            }} for m in project.members if m.user
        ],
        "task_count": len(tasks),
        "completed_task_count": completed
    }
    return data

@router.post("/", status_code=201)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleEnum.manager))
):
    project = Project(**data.model_dump(), created_by=current_user.id)
    db.add(project)
    db.commit()
    db.refresh(project)
    return {"message": "Project created", "project_id": project.id}

@router.get("/")
def get_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    query = db.query(Project).options(
        joinedload(Project.members).joinedload(ProjectMember.user),
        joinedload(Project.tasks)
    )
    if current_user.role == RoleEnum.manager:
        projects = query.filter(Project.created_by == current_user.id).all()
    else:
        member_project_ids = db.query(ProjectMember.project_id).filter(
            ProjectMember.user_id == current_user.id
        ).all()
        ids = [p[0] for p in member_project_ids]
        projects = query.filter(Project.id.in_(ids)).all()
    return [project_out(p) for p in projects]

@router.get("/{project_id}")
def get_project(project_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    project = db.query(Project).options(
        joinedload(Project.members).joinedload(ProjectMember.user),
        joinedload(Project.tasks)
    ).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project_out(project)

@router.put("/{project_id}")
def update_project(
    project_id: int,
    data: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleEnum.manager))
):
    project = db.query(Project).filter(Project.id == project_id, Project.created_by == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    for key, value in data.model_dump(exclude_none=True).items():
        setattr(project, key, value)
    db.commit()
    return {"message": "Project updated"}

@router.delete("/{project_id}")
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleEnum.manager))
):
    project = db.query(Project).filter(Project.id == project_id, Project.created_by == current_user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()
    return {"message": "Project deleted"}

@router.post("/{project_id}/members")
def add_member(
    project_id: int,
    data: ProjectMemberAdd,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleEnum.manager))
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    existing = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == data.user_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="User already in project")
    member = ProjectMember(project_id=project_id, user_id=data.user_id, role=data.role)
    db.add(member)
    db.commit()
    return {"message": "Member added"}

@router.delete("/{project_id}/members/{user_id}")
def remove_member(
    project_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role(RoleEnum.manager))
):
    member = db.query(ProjectMember).filter(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user_id
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(member)
    db.commit()
    return {"message": "Member removed"}
