from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import datetime

class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class FormCreate(BaseModel):
    title: str
    description: Optional[str] = None
    fields: List[Dict[str, Any]]

class FormResponse(FormCreate):
    id: int
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class SubmissionCreate(BaseModel):
    data: Dict[str, Any]

class SubmissionResponse(SubmissionCreate):
    id: int
    form_id: int
    submitted_at: datetime.datetime

    class Config:
        from_attributes = True

class AnalyticsResponse(BaseModel):
    total_submissions: int
    submissions_by_date: Dict[str, int]
    field_stats: Dict[str, Any]
