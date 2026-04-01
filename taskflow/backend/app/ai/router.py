from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models import Task, Project, User, RoleEnum, StatusEnum
from app.schemas import AIMessageSchema
from app.auth.utils import get_current_user
import anthropic, os
from dotenv import load_dotenv

load_dotenv()
router = APIRouter(prefix="/api/ai", tags=["AI Assistant"])

def build_context(current_user: User, db: Session) -> str:
    now = datetime.utcnow()
    context = f"Current user: {current_user.name} (Role: {current_user.role}, ID: {current_user.id})\n"
    context += f"Current datetime: {now.strftime('%Y-%m-%d %H:%M')}\n\n"

    if current_user.role == RoleEnum.manager:
        projects = db.query(Project).filter(Project.created_by == current_user.id).all()
        context += f"Projects ({len(projects)} total):\n"
        for p in projects:
            tasks = db.query(Task).filter(Task.project_id == p.id).all()
            done = sum(1 for t in tasks if t.status == StatusEnum.done)
            overdue = sum(1 for t in tasks if t.deadline and t.deadline < now and t.status != StatusEnum.done)
            context += f"  - {p.name} (Status: {p.status}, Tasks: {len(tasks)}, Done: {done}, Overdue: {overdue})\n"

        all_tasks = db.query(Task).join(Project).filter(Project.created_by == current_user.id).all()
        users = db.query(User).filter(User.is_active == True).all()
        context += f"\nAll Tasks Summary ({len(all_tasks)} total):\n"
        for u in users:
            u_tasks = [t for t in all_tasks if t.assigned_to == u.id]
            if u_tasks:
                done = sum(1 for t in u_tasks if t.status == StatusEnum.done)
                overdue = sum(1 for t in u_tasks if t.deadline and t.deadline < now and t.status != StatusEnum.done)
                context += f"  - {u.name} ({u.role}): {len(u_tasks)} tasks, {done} done, {overdue} overdue\n"

    elif current_user.role == RoleEnum.team_lead:
        tasks = db.query(Task).filter(Task.created_by == current_user.id).all()
        context += f"Tasks created by you ({len(tasks)} total):\n"
        for t in tasks:
            assignee = t.assignee.name if t.assignee else "Unassigned"
            overdue = "OVERDUE" if t.deadline and t.deadline < now and t.status != StatusEnum.done else ""
            context += f"  - [{t.priority.upper()}] {t.title} → {assignee} | Status: {t.status} | {overdue}\n"
    else:
        tasks = db.query(Task).filter(Task.assigned_to == current_user.id).all()
        context += f"Your tasks ({len(tasks)} total):\n"
        for t in tasks:
            overdue = "OVERDUE" if t.deadline and t.deadline < now and t.status != StatusEnum.done else ""
            deadline = t.deadline.strftime('%Y-%m-%d') if t.deadline else "No deadline"
            context += f"  - [{t.priority.upper()}] {t.title} | Status: {t.status} | Due: {deadline} {overdue}\n"

    return context

@router.post("/chat")
def ai_chat(
    data: AIMessageSchema,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    context = build_context(current_user, db)
    client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

    system_prompt = f"""You are TaskFlow AI, a smart project management assistant.
You help employees, team leads, and managers understand their work data, tasks, and performance.

Here is the current live data from the system:
{context}

Rules:
- Answer only based on the data provided above
- Be concise, friendly, and professional
- If asked to generate a report or summary, format it clearly
- Suggest actionable next steps when relevant
- If data is not available for a query, say so honestly
"""

    message = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1000,
        system=system_prompt,
        messages=[{"role": "user", "content": data.message}]
    )
    return {"reply": message.content[0].text}
