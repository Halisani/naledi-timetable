from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

JWT_SECRET = os.environ.get('JWT_SECRET', 'naledi-high-school-secret-key-2025')
JWT_ALGORITHM = 'HS256'

class Admin(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AdminCreate(BaseModel):
    email: EmailStr
    password: str
    name: str

class AdminLogin(BaseModel):
    email: EmailStr
    password: str

class Grade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GradeCreate(BaseModel):
    name: str

class Class(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    grade_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ClassCreate(BaseModel):
    name: str
    grade_id: str

class Subject(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    color: str = "blue"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SubjectCreate(BaseModel):
    name: str
    color: str = "blue"

class Teacher(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    subjects: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TeacherCreate(BaseModel):
    name: str
    email: EmailStr
    subjects: List[str] = []

class TimetableEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    class_id: str
    subject_id: str
    teacher_id: str
    day: str
    period: int
    time_slot: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TimetableEntryCreate(BaseModel):
    class_id: str
    subject_id: str
    teacher_id: str
    day: str
    period: int
    time_slot: str

def create_token(user_id: str) -> str:
    payload = {
        'user_id': user_id,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload['user_id']
    except:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

@api_router.post("/auth/register")
async def register(admin: AdminCreate):
    existing = await db.admins.find_one({"email": admin.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = bcrypt.hashpw(admin.password.encode('utf-8'), bcrypt.gensalt())
    admin_obj = Admin(email=admin.email, name=admin.name)
    doc = admin_obj.model_dump()
    doc['password'] = hashed.decode('utf-8')
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.admins.insert_one(doc)
    token = create_token(admin_obj.id)
    return {"token": token, "admin": admin_obj}

@api_router.post("/auth/login")
async def login(credentials: AdminLogin):
    admin = await db.admins.find_one({"email": credentials.email}, {"_id": 0})
    if not admin:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(credentials.password.encode('utf-8'), admin['password'].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(admin['id'])
    admin.pop('password')
    return {"token": token, "admin": admin}

@api_router.get("/grades", response_model=List[Grade])
async def get_grades(user_id: str = Depends(verify_token)):
    grades = await db.grades.find({}, {"_id": 0}).to_list(1000)
    for grade in grades:
        if isinstance(grade.get('created_at'), str):
            grade['created_at'] = datetime.fromisoformat(grade['created_at'])
    return grades

@api_router.post("/grades", response_model=Grade)
async def create_grade(grade: GradeCreate, user_id: str = Depends(verify_token)):
    grade_obj = Grade(name=grade.name)
    doc = grade_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.grades.insert_one(doc)
    return grade_obj

@api_router.delete("/grades/{grade_id}")
async def delete_grade(grade_id: str, user_id: str = Depends(verify_token)):
    await db.grades.delete_one({"id": grade_id})
    await db.classes.delete_many({"grade_id": grade_id})
    return {"message": "Grade deleted"}

@api_router.get("/classes", response_model=List[Class])
async def get_classes(user_id: str = Depends(verify_token)):
    classes = await db.classes.find({}, {"_id": 0}).to_list(1000)
    for cls in classes:
        if isinstance(cls.get('created_at'), str):
            cls['created_at'] = datetime.fromisoformat(cls['created_at'])
    return classes

@api_router.post("/classes", response_model=Class)
async def create_class(cls: ClassCreate, user_id: str = Depends(verify_token)):
    class_obj = Class(name=cls.name, grade_id=cls.grade_id)
    doc = class_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.classes.insert_one(doc)
    return class_obj

@api_router.delete("/classes/{class_id}")
async def delete_class(class_id: str, user_id: str = Depends(verify_token)):
    await db.classes.delete_one({"id": class_id})
    await db.timetable_entries.delete_many({"class_id": class_id})
    return {"message": "Class deleted"}

@api_router.get("/subjects", response_model=List[Subject])
async def get_subjects(user_id: str = Depends(verify_token)):
    subjects = await db.subjects.find({}, {"_id": 0}).to_list(1000)
    for subj in subjects:
        if isinstance(subj.get('created_at'), str):
            subj['created_at'] = datetime.fromisoformat(subj['created_at'])
    return subjects

@api_router.post("/subjects", response_model=Subject)
async def create_subject(subject: SubjectCreate, user_id: str = Depends(verify_token)):
    subject_obj = Subject(name=subject.name, color=subject.color)
    doc = subject_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.subjects.insert_one(doc)
    return subject_obj

@api_router.delete("/subjects/{subject_id}")
async def delete_subject(subject_id: str, user_id: str = Depends(verify_token)):
    await db.subjects.delete_one({"id": subject_id})
    await db.timetable_entries.delete_many({"subject_id": subject_id})
    return {"message": "Subject deleted"}

@api_router.get("/teachers", response_model=List[Teacher])
async def get_teachers(user_id: str = Depends(verify_token)):
    teachers = await db.teachers.find({}, {"_id": 0}).to_list(1000)
    for teacher in teachers:
        if isinstance(teacher.get('created_at'), str):
            teacher['created_at'] = datetime.fromisoformat(teacher['created_at'])
    return teachers

@api_router.post("/teachers", response_model=Teacher)
async def create_teacher(teacher: TeacherCreate, user_id: str = Depends(verify_token)):
    teacher_obj = Teacher(name=teacher.name, email=teacher.email, subjects=teacher.subjects)
    doc = teacher_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.teachers.insert_one(doc)
    return teacher_obj

@api_router.put("/teachers/{teacher_id}", response_model=Teacher)
async def update_teacher(teacher_id: str, teacher: TeacherCreate, user_id: str = Depends(verify_token)):
    await db.teachers.update_one(
        {"id": teacher_id},
        {"$set": {"name": teacher.name, "email": teacher.email, "subjects": teacher.subjects}}
    )
    updated = await db.teachers.find_one({"id": teacher_id}, {"_id": 0})
    if isinstance(updated.get('created_at'), str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    return updated

@api_router.delete("/teachers/{teacher_id}")
async def delete_teacher(teacher_id: str, user_id: str = Depends(verify_token)):
    await db.teachers.delete_one({"id": teacher_id})
    await db.timetable_entries.delete_many({"teacher_id": teacher_id})
    return {"message": "Teacher deleted"}

@api_router.get("/timetable", response_model=List[TimetableEntry])
async def get_timetable(user_id: str = Depends(verify_token)):
    entries = await db.timetable_entries.find({}, {"_id": 0}).to_list(10000)
    for entry in entries:
        if isinstance(entry.get('created_at'), str):
            entry['created_at'] = datetime.fromisoformat(entry['created_at'])
    return entries

@api_router.post("/timetable", response_model=TimetableEntry)
async def create_timetable_entry(entry: TimetableEntryCreate, user_id: str = Depends(verify_token)):
    conflicts = await db.timetable_entries.find({
        "$or": [
            {"teacher_id": entry.teacher_id, "day": entry.day, "period": entry.period},
            {"class_id": entry.class_id, "day": entry.day, "period": entry.period}
        ]
    }, {"_id": 0}).to_list(100)
    
    if conflicts:
        raise HTTPException(status_code=400, detail="Conflict detected: Teacher or class already scheduled")
    
    entry_obj = TimetableEntry(**entry.model_dump())
    doc = entry_obj.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.timetable_entries.insert_one(doc)
    return entry_obj

@api_router.delete("/timetable/{entry_id}")
async def delete_timetable_entry(entry_id: str, user_id: str = Depends(verify_token)):
    await db.timetable_entries.delete_one({"id": entry_id})
    return {"message": "Entry deleted"}

@api_router.delete("/timetable")
async def clear_timetable(user_id: str = Depends(verify_token)):
    await db.timetable_entries.delete_many({})
    return {"message": "Timetable cleared"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()