from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import models, schemas, seed
from auth import authenticate_user, create_access_token, get_current_user, require_admin
from database import SessionLocal, engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Data Form System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    db = SessionLocal()
    try:
        seed.seed_data(db)
    finally:
        db.close()

@app.post("/api/auth/login", response_model=schemas.LoginResponse)
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = authenticate_user(db, payload.username, payload.password)
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect username or password")

    token = create_access_token(user)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user,
    }

@app.get("/api/auth/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@app.get("/api/forms", response_model=List[schemas.FormResponse])
def get_forms(
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    return db.query(models.Form).all()

@app.get("/api/forms/{form_id}", response_model=schemas.FormResponse)
def get_form(
    form_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    form = db.query(models.Form).filter(models.Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    return form

@app.post("/api/forms", response_model=schemas.FormResponse)
def create_form(
    form: schemas.FormCreate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(require_admin),
):
    db_form = models.Form(**form.model_dump())
    db.add(db_form)
    db.commit()
    db.refresh(db_form)
    return db_form

@app.delete("/api/forms/{form_id}")
def delete_form(
    form_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(require_admin),
):
    form = db.query(models.Form).filter(models.Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    db.delete(form)
    db.commit()
    return {"message": "Deleted successfully"}

@app.post("/api/forms/{form_id}/submissions", response_model=schemas.SubmissionResponse)
def create_submission(
    form_id: int,
    submission: schemas.SubmissionCreate,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    form = db.query(models.Form).filter(models.Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")

    db_submission = models.Submission(form_id=form_id, data=submission.data)
    db.add(db_submission)
    db.commit()
    db.refresh(db_submission)
    return db_submission

@app.get("/api/forms/{form_id}/submissions", response_model=List[schemas.SubmissionResponse])
def get_submissions(
    form_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    return db.query(models.Submission).filter(models.Submission.form_id == form_id).all()

@app.get("/api/forms/{form_id}/analytics")
def get_analytics(
    form_id: int,
    db: Session = Depends(get_db),
    _current_user: models.User = Depends(get_current_user),
):
    submissions = db.query(models.Submission).filter(models.Submission.form_id == form_id).all()
    form = db.query(models.Form).filter(models.Form.id == form_id).first()
    if not form:
        raise HTTPException(status_code=404, detail="Form not found")
    
    total = len(submissions)
    
    # Very basic stats
    field_stats = {}
    if form and form.fields:
        for f in form.fields:
            field_key = f.get("name") or f.get("id")
            if not field_key:
                continue
            if f['type'] == 'number' or f['type'] == 'calculation':
                field_stats[field_key] = {'sum': 0, 'count': 0, 'label': f['label']}
                
    for sub in submissions:
        for f_id, value in sub.data.items():
            if f_id in field_stats and value is not None:
                try:
                    field_stats[f_id]['sum'] += float(value)
                    field_stats[f_id]['count'] += 1
                except (ValueError, TypeError):
                    pass
                    
    for f_id in field_stats:
        if field_stats[f_id]['count'] > 0:
            field_stats[f_id]['avg'] = field_stats[f_id]['sum'] / field_stats[f_id]['count']
        else:
            field_stats[f_id]['avg'] = 0

    return {
        "total_submissions": total,
        "field_stats": field_stats
    }
