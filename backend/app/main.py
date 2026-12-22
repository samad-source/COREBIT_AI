from datetime import datetime, timedelta, timezone
from pathlib import Path
from secrets import token_urlsafe
from hashlib import sha256
import os, uuid, shutil

from fastapi import FastAPI, Depends, HTTPException, Request, Response, UploadFile, File, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import create_engine, String, Integer, Boolean, DateTime, ForeignKey, Text, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker, Session
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

class Settings(BaseSettings):
    database_url: str = "sqlite:///./corebit.db"
    frontend_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    session_cookie_name: str = "corebit_session"
    cookie_secure: bool = False
    prototype_admin_key: str = "change-this-admin-key"
    upload_dir: str = "uploads"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
settings = Settings()

connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}
engine = create_engine(settings.database_url, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
class Base(DeclarativeBase): pass

def now(): return datetime.now(timezone.utc)
class User(Base):
    __tablename__="users"
    id: Mapped[int]=mapped_column(primary_key=True)
    full_name: Mapped[str]=mapped_column(String(120))
    email: Mapped[str]=mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str]=mapped_column(String(255))
    is_active: Mapped[bool]=mapped_column(Boolean, default=True)
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)
class SessionToken(Base):
    __tablename__="sessions"
    id: Mapped[int]=mapped_column(primary_key=True)
    user_id: Mapped[int]=mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    token_hash: Mapped[str]=mapped_column(String(64), unique=True, index=True)
    expires_at: Mapped[datetime]=mapped_column(DateTime(timezone=True))
class OrgRequest(Base):
    __tablename__="organisation_requests"
    id: Mapped[int]=mapped_column(primary_key=True)
    requester_id: Mapped[int]=mapped_column(ForeignKey("users.id"))
    name: Mapped[str]=mapped_column(String(180))
    registration_number: Mapped[str|None]=mapped_column(String(100), nullable=True)
    reason: Mapped[str]=mapped_column(Text, default="")
    status: Mapped[str]=mapped_column(String(30), default="pending")
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)
class Organisation(Base):
    __tablename__="organisations"
    id: Mapped[int]=mapped_column(primary_key=True)
    name: Mapped[str]=mapped_column(String(180))
    owner_id: Mapped[int]=mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)
class Membership(Base):
    __tablename__="memberships"
    id: Mapped[int]=mapped_column(primary_key=True)
    organisation_id: Mapped[int]=mapped_column(ForeignKey("organisations.id"), index=True)
    user_id: Mapped[int]=mapped_column(ForeignKey("users.id"), index=True)
    role: Mapped[str]=mapped_column(String(40), default="engineer")
class Project(Base):
    __tablename__="projects"
    id: Mapped[int]=mapped_column(primary_key=True)
    owner_id: Mapped[int]=mapped_column(ForeignKey("users.id"), index=True)
    organisation_id: Mapped[int|None]=mapped_column(ForeignKey("organisations.id"), nullable=True, index=True)
    name: Mapped[str]=mapped_column(String(180))
    location: Mapped[str]=mapped_column(String(240), default="")
    asset_type: Mapped[str]=mapped_column(String(80), default="Building")
    status: Mapped[str]=mapped_column(String(40), default="Active")
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)
class Record(Base):
    __tablename__="records"
    id: Mapped[int]=mapped_column(primary_key=True)
    owner_id: Mapped[int]=mapped_column(ForeignKey("users.id"), index=True)
    project_id: Mapped[int|None]=mapped_column(ForeignKey("projects.id"), nullable=True, index=True)
    kind: Mapped[str]=mapped_column(String(40), index=True)
    title: Mapped[str]=mapped_column(String(220))
    status: Mapped[str]=mapped_column(String(60), default="Open")
    details: Mapped[str]=mapped_column(Text, default="")
    file_path: Mapped[str|None]=mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime]=mapped_column(DateTime(timezone=True), default=now)

Base.metadata.create_all(engine)
Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
app=FastAPI(title="COREBIT AI API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=[x.strip() for x in settings.frontend_origins.split(",") if x.strip()], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
ph=PasswordHasher()

def db_dep():
    db=SessionLocal()
    try: yield db
    finally: db.close()
def user_dict(u): return {"id":u.id,"full_name":u.full_name,"email":u.email,"created_at":u.created_at.isoformat()}
def current_user(request: Request, db: Session=Depends(db_dep)):
    raw=request.cookies.get(settings.session_cookie_name)
    if not raw: raise HTTPException(401,"Authentication required")
    s=db.scalar(select(SessionToken).where(SessionToken.token_hash==sha256(raw.encode()).hexdigest()))
    if not s or s.expires_at.replace(tzinfo=timezone.utc) < now(): raise HTTPException(401,"Session expired or invalid")
    u=db.get(User,s.user_id)
    if not u or not u.is_active: raise HTTPException(401,"Account unavailable")
    return u
def make_session(u, response, db):
    raw=token_urlsafe(48)
    db.add(SessionToken(user_id=u.id, token_hash=sha256(raw.encode()).hexdigest(), expires_at=now()+timedelta(days=14)))
    response.set_cookie(settings.session_cookie_name,raw,httponly=True,secure=settings.cookie_secure,samesite="lax",max_age=14*86400,path="/")
def require_project_access(project, user, db):
    if project.owner_id==user.id: return
    if project.organisation_id and db.scalar(select(Membership).where(Membership.organisation_id==project.organisation_id, Membership.user_id==user.id)): return
    raise HTTPException(404,"Project not found")

class RegisterIn(BaseModel):
    full_name: str=Field(min_length=2,max_length=120)
    email: EmailStr
    password: str=Field(min_length=10,max_length=128)
class LoginIn(BaseModel):
    email: EmailStr
    password: str
class OrgIn(BaseModel):
    name: str=Field(min_length=2,max_length=180)
    registration_number: str=""
    reason: str=""
class ProjectIn(BaseModel):
    name: str=Field(min_length=2,max_length=180)
    location: str=""
    asset_type: str="Building"
    organisation_id: int|None=None
class RecordIn(BaseModel):
    kind: str
    title: str
    status: str="Open"
    details: str=""
    project_id: int|None=None
class MemberIn(BaseModel):
    email: EmailStr
    role: str="engineer"

@app.get("/health")
def health(): return {"status":"ok","service":"corebit-api","database":"connected","ai_inference":"not_configured","sensor_hardware":"not_connected"}
@app.post("/api/v1/auth/register",status_code=201)
def register(data:RegisterIn,response:Response,db:Session=Depends(db_dep)):
    email=str(data.email).lower().strip()
    if db.scalar(select(User).where(User.email==email)): raise HTTPException(409,"Email already registered")
    u=User(full_name=data.full_name.strip(),email=email,password_hash=ph.hash(data.password))
    db.add(u); db.commit(); db.refresh(u); make_session(u,response,db); db.commit()
    return user_dict(u)
@app.post("/api/v1/auth/login")
def login(data:LoginIn,response:Response,db:Session=Depends(db_dep)):
    u=db.scalar(select(User).where(User.email==str(data.email).lower().strip()))
    try: valid=u and ph.verify(u.password_hash,data.password)
    except VerifyMismatchError: valid=False
    if not valid: raise HTTPException(401,"Email or password is incorrect")
    make_session(u,response,db); db.commit(); return user_dict(u)
@app.post("/api/v1/auth/logout",status_code=204)
def logout(request:Request,response:Response,db:Session=Depends(db_dep)):
    raw=request.cookies.get(settings.session_cookie_name)
    if raw:
        s=db.scalar(select(SessionToken).where(SessionToken.token_hash==sha256(raw.encode()).hexdigest()))
        if s: db.delete(s); db.commit()
    response.delete_cookie(settings.session_cookie_name,path="/",httponly=True,secure=settings.cookie_secure,samesite="lax")
    return response
@app.get("/api/v1/auth/me")
def me(u:User=Depends(current_user)): return user_dict(u)

@app.get("/api/v1/workspace")
def workspace(u:User=Depends(current_user),db:Session=Depends(db_dep)):
    memberships=db.scalars(select(Membership).where(Membership.user_id==u.id)).all()
    orgs=[]
    for m in memberships:
        o=db.get(Organisation,m.organisation_id)
        if o: orgs.append({"id":o.id,"name":o.name,"role":m.role})
    requests=db.scalars(select(OrgRequest).where(OrgRequest.requester_id==u.id).order_by(OrgRequest.id.desc())).all()
    return {"personal":{"owner":u.full_name},"organisations":orgs,"requests":[{"id":r.id,"name":r.name,"status":r.status} for r in requests]}
@app.post("/api/v1/organisations/requests",status_code=201)
def request_org(data:OrgIn,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    r=OrgRequest(requester_id=u.id,name=data.name,registration_number=data.registration_number or None,reason=data.reason)
    db.add(r); db.commit(); db.refresh(r)
    return {"id":r.id,"status":r.status,"message":"Request submitted for COREBIT verification"}
@app.post("/api/v1/admin/organisation-requests/{request_id}/approve")
def approve_org(request_id:int,x_prototype_admin_key:str|None=Header(default=None),db:Session=Depends(db_dep)):
    if x_prototype_admin_key!=settings.prototype_admin_key: raise HTTPException(403,"Invalid prototype admin key")
    r=db.get(OrgRequest,request_id)
    if not r: raise HTTPException(404,"Request not found")
    if r.status!="pending": raise HTTPException(409,"Request already reviewed")
    o=Organisation(name=r.name,owner_id=r.requester_id); db.add(o); db.flush()
    db.add(Membership(organisation_id=o.id,user_id=r.requester_id,role="organisation_admin"))
    r.status="approved"; db.commit()
    return {"status":"approved","organisation_id":o.id}
@app.post("/api/v1/admin/organisation-requests/{request_id}/reject")
def reject_org(request_id:int,x_prototype_admin_key:str|None=Header(default=None),db:Session=Depends(db_dep)):
    if x_prototype_admin_key!=settings.prototype_admin_key: raise HTTPException(403,"Invalid prototype admin key")
    r=db.get(OrgRequest,request_id)
    if not r: raise HTTPException(404,"Request not found")
    r.status="rejected"; db.commit(); return {"status":"rejected"}

@app.get("/api/v1/organisations/{org_id}/members")
def members(org_id:int,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    m=db.scalar(select(Membership).where(Membership.organisation_id==org_id,Membership.user_id==u.id))
    if not m: raise HTTPException(404,"Organisation not found")
    rows=db.scalars(select(Membership).where(Membership.organisation_id==org_id)).all()
    return [{"user_id":x.user_id,"email":db.get(User,x.user_id).email,"full_name":db.get(User,x.user_id).full_name,"role":x.role} for x in rows]
@app.post("/api/v1/organisations/{org_id}/members",status_code=201)
def add_member(org_id:int,data:MemberIn,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    admin=db.scalar(select(Membership).where(Membership.organisation_id==org_id,Membership.user_id==u.id,Membership.role=="organisation_admin"))
    if not admin: raise HTTPException(403,"Organisation admin required")
    target=db.scalar(select(User).where(User.email==str(data.email).lower()))
    if not target: raise HTTPException(404,"User must register before being added")
    if db.scalar(select(Membership).where(Membership.organisation_id==org_id,Membership.user_id==target.id)): raise HTTPException(409,"Already a member")
    if data.role not in ["project_manager","senior_engineer","engineer","viewer"]: raise HTTPException(400,"Unsupported role")
    db.add(Membership(organisation_id=org_id,user_id=target.id,role=data.role)); db.commit()
    return {"status":"added","email":target.email,"role":data.role}

@app.get("/api/v1/projects")
def list_projects(u:User=Depends(current_user),db:Session=Depends(db_dep)):
    memberships=db.scalars(select(Membership).where(Membership.user_id==u.id)).all()
    org_ids=[m.organisation_id for m in memberships]
    q=select(Project).where((Project.owner_id==u.id) | (Project.organisation_id.in_(org_ids) if org_ids else Project.id==-1)).order_by(Project.id.desc())
    return [{"id":p.id,"name":p.name,"location":p.location,"asset_type":p.asset_type,"status":p.status,"organisation_id":p.organisation_id} for p in db.scalars(q).all()]
@app.post("/api/v1/projects",status_code=201)
def create_project(data:ProjectIn,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    if data.organisation_id:
        m=db.scalar(select(Membership).where(Membership.organisation_id==data.organisation_id,Membership.user_id==u.id))
        if not m or m.role not in ["organisation_admin","project_manager"]: raise HTTPException(403,"Not allowed to create organisation project")
    p=Project(owner_id=u.id,organisation_id=data.organisation_id,name=data.name,location=data.location,asset_type=data.asset_type)
    db.add(p); db.commit(); db.refresh(p)
    return {"id":p.id,"name":p.name,"location":p.location,"asset_type":p.asset_type,"status":p.status,"organisation_id":p.organisation_id}
@app.delete("/api/v1/projects/{project_id}",status_code=204)
def delete_project(project_id:int,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    p=db.get(Project,project_id)
    if not p: raise HTTPException(404,"Project not found")
    require_project_access(p,u,db)
    if p.owner_id!=u.id: raise HTTPException(403,"Only project owner can delete")
    db.delete(p); db.commit(); return Response(status_code=204)

@app.get("/api/v1/records")
def list_records(kind:str|None=None,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    q=select(Record).where(Record.owner_id==u.id)
    if kind: q=q.where(Record.kind==kind)
    return [{"id":r.id,"kind":r.kind,"title":r.title,"status":r.status,"details":r.details,"project_id":r.project_id,"created_at":r.created_at.isoformat()} for r in db.scalars(q.order_by(Record.id.desc())).all()]
@app.post("/api/v1/records",status_code=201)
def create_record(data:RecordIn,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    if data.project_id:
        p=db.get(Project,data.project_id)
        if not p: raise HTTPException(404,"Project not found")
        require_project_access(p,u,db)
    if data.kind not in ["inspection","blueprint","monitoring","report","concrete"]: raise HTTPException(400,"Unsupported record type")
    r=Record(owner_id=u.id,project_id=data.project_id,kind=data.kind,title=data.title,status=data.status,details=data.details)
    db.add(r); db.commit(); db.refresh(r)
    return {"id":r.id,"kind":r.kind,"title":r.title,"status":r.status,"details":r.details,"project_id":r.project_id}
@app.post("/api/v1/uploads/{kind}",status_code=201)
async def upload(kind:str,file:UploadFile=File(...),project_id:int|None=None,u:User=Depends(current_user),db:Session=Depends(db_dep)):
    if kind not in ["inspection","blueprint","report","monitoring"]: raise HTTPException(400,"Unsupported upload type")
    allowed={".pdf",".png",".jpg",".jpeg",".webp",".mp4",".mov",".dwg",".dxf",".ifc"}
    suffix=Path(file.filename or "").suffix.lower()
    if suffix not in allowed: raise HTTPException(415,"Unsupported file type")
    if project_id:
        p=db.get(Project,project_id)
        if not p: raise HTTPException(404,"Project not found")
        require_project_access(p,u,db)
    safe=f"{uuid.uuid4().hex}{suffix}"
    target=Path(settings.upload_dir)/safe
    size=0
    with target.open("wb") as out:
        while chunk:=await file.read(1024*1024):
            size+=len(chunk)
            if size>50*1024*1024:
                target.unlink(missing_ok=True); raise HTTPException(413,"File exceeds 50 MB limit")
            out.write(chunk)
    r=Record(owner_id=u.id,project_id=project_id,kind=kind,title=file.filename or safe,status="Uploaded",details=f"Stored file ({size} bytes)",file_path=str(target))
    db.add(r); db.commit(); db.refresh(r)
    return {"id":r.id,"filename":file.filename,"kind":kind,"size_bytes":size,"status":"uploaded","note":"Stored for later engineering interpretation; no CAD/BIM or defect AI parsing is performed."}
@app.post("/api/v1/live/{inspection_id}")
async def live_frame(inspection_id:str,request:Request,u:User=Depends(current_user)):
    data=await request.body()
    if len(data)>8*1024*1024: raise HTTPException(413,"Frame too large")
    return {"type":"frame_received","inspection_id":inspection_id,"bytes_received":len(data),"analysis":"not_configured"}
