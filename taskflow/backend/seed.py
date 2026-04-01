"""
Seed script — creates default users for testing.
Run: python seed.py
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine
from app import models
from app.auth.utils import hash_password

models.Base.metadata.create_all(bind=engine)

def seed():
    db = SessionLocal()
    try:
        users = [
            {"name": "Admin Manager",   "email": "manager@taskflow.com",  "password": "manager123",  "role": "manager"},
            {"name": "Rahul Team Lead", "email": "lead@taskflow.com",     "password": "lead123",     "role": "team_lead"},
            {"name": "Priya Employee",  "email": "employee@taskflow.com", "password": "employee123", "role": "employee"},
        ]

        created = 0
        for u in users:
            exists = db.query(models.User).filter(models.User.email == u["email"]).first()
            if not exists:
                user = models.User(
                    name=u["name"],
                    email=u["email"],
                    password=hash_password(u["password"]),
                    role=u["role"],
                    is_active=True
                )
                db.add(user)
                created += 1
                print(f"  ✅ Created: {u['name']} ({u['role']}) — {u['email']} / {u['password']}")
            else:
                print(f"  ⚠️  Already exists: {u['email']}")

        db.commit()
        print(f"\n✅ Seed complete — {created} user(s) created.\n")
        print("Default credentials:")
        print("  Manager  → manager@taskflow.com  / manager123")
        print("  Team Lead→ lead@taskflow.com     / lead123")
        print("  Employee → employee@taskflow.com / employee123")

    except Exception as e:
        print(f"❌ Seed failed: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed()
