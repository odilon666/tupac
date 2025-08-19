from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="EquipBooker API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# Enums
class UserRole(str, Enum):
    ADMIN = "admin"
    CLIENT = "client"

class EnginStatus(str, Enum):
    AVAILABLE = "available"
    RENTED = "rented"
    MAINTENANCE = "maintenance"

class ReservationStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    COMPLETED = "completed"

class MaintenanceType(str, Enum):
    PREVENTIVE = "preventive"
    CORRECTIVE = "corrective"
    EMERGENCY = "emergency"

class MaintenanceStatus(str, Enum):
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class TicketCategory(str, Enum):
    TECHNICAL = "technical"
    BILLING = "billing"
    GENERAL = "general"
    COMPLAINT = "complaint"

class TicketStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    role: UserRole = UserRole.CLIENT
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None
    address: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Engin(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    type: str  # pelleteuse, grue, tracteur, etc.
    brand: str
    model: str
    daily_rate: float
    image_url: Optional[str] = None
    status: EnginStatus = EnginStatus.AVAILABLE
    location: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EnginCreate(BaseModel):
    name: str
    description: str
    type: str
    brand: str
    model: str
    daily_rate: float
    image_url: Optional[str] = None
    location: Optional[str] = None

class Reservation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    engin_id: str
    start_date: datetime
    end_date: datetime
    total_cost: float
    status: ReservationStatus = ReservationStatus.PENDING
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    notes: Optional[str] = None

class ReservationCreate(BaseModel):
    engin_id: str
    start_date: datetime
    end_date: datetime
    notes: Optional[str] = None

class Maintenance(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    engin_id: str
    type: MaintenanceType
    status: MaintenanceStatus = MaintenanceStatus.SCHEDULED
    scheduled_date: datetime
    completed_date: Optional[datetime] = None
    description: str
    cost: Optional[float] = None
    technician: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MaintenanceCreate(BaseModel):
    engin_id: str
    type: MaintenanceType
    scheduled_date: datetime
    description: str
    cost: Optional[float] = None
    technician: Optional[str] = None
    notes: Optional[str] = None

class SupportTicket(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    category: TicketCategory
    status: TicketStatus = TicketStatus.OPEN
    subject: str
    description: str
    response: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SupportTicketCreate(BaseModel):
    category: TicketCategory
    subject: str
    description: str

class FAQ(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    question: str
    answer: str
    category: str
    order: int = 0
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FAQCreate(BaseModel):
    question: str
    answer: str
    category: str
    order: int = 0

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str, role: str) -> str:
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_admin(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

# Auth routes
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    hashed_password = hash_password(user_data.password)
    user = User(**user_data.dict(exclude={'password'}))
    
    # Store user and password separately for security
    user_dict = user.dict()
    await db.users.insert_one(user_dict)
    await db.user_credentials.insert_one({
        "user_id": user.id,
        "password_hash": hashed_password
    })
    
    token = create_jwt_token(user.id, user.role)
    return {"user": user, "token": token}

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    # Find user
    user = await db.users.find_one({"email": login_data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check password
    creds = await db.user_credentials.find_one({"user_id": user["id"]})
    if not creds or not verify_password(login_data.password, creds["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    user_obj = User(**user)
    token = create_jwt_token(user_obj.id, user_obj.role)
    return {"user": user_obj, "token": token}

@api_router.get("/auth/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

# Engin routes
@api_router.get("/engins", response_model=List[Engin])
async def get_engins(
    type: Optional[str] = None,
    brand: Optional[str] = None,
    status: Optional[EnginStatus] = None,
    search: Optional[str] = None
):
    query = {}
    if type:
        query["type"] = {"$regex": type, "$options": "i"}
    if brand:
        query["brand"] = {"$regex": brand, "$options": "i"}
    if status:
        query["status"] = status
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"type": {"$regex": search, "$options": "i"}},
            {"brand": {"$regex": search, "$options": "i"}}
        ]
    
    engins = await db.engins.find(query).to_list(100)
    return [Engin(**engin) for engin in engins]

@api_router.get("/engins/{engin_id}", response_model=Engin)
async def get_engin(engin_id: str):
    engin = await db.engins.find_one({"id": engin_id})
    if not engin:
        raise HTTPException(status_code=404, detail="Engin not found")
    return Engin(**engin)

@api_router.post("/engins", response_model=Engin)
async def create_engin(engin_data: EnginCreate, admin: User = Depends(require_admin)):
    engin = Engin(**engin_data.dict())
    await db.engins.insert_one(engin.dict())
    return engin

@api_router.put("/engins/{engin_id}", response_model=Engin)
async def update_engin(engin_id: str, engin_data: EnginCreate, admin: User = Depends(require_admin)):
    existing_engin = await db.engins.find_one({"id": engin_id})
    if not existing_engin:
        raise HTTPException(status_code=404, detail="Engin not found")
    
    updated_engin = Engin(id=engin_id, **engin_data.dict())
    updated_engin.created_at = existing_engin["created_at"]
    
    await db.engins.replace_one({"id": engin_id}, updated_engin.dict())
    return updated_engin

@api_router.delete("/engins/{engin_id}")
async def delete_engin(engin_id: str, admin: User = Depends(require_admin)):
    result = await db.engins.delete_one({"id": engin_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Engin not found")
    return {"message": "Engin deleted successfully"}

# Reservation routes
@api_router.get("/reservations", response_model=List[Reservation])
async def get_reservations(current_user: User = Depends(get_current_user)):
    query = {}
    if current_user.role == UserRole.CLIENT:
        query["user_id"] = current_user.id
    
    reservations = await db.reservations.find(query).to_list(100)
    return [Reservation(**reservation) for reservation in reservations]

@api_router.post("/reservations", response_model=Reservation)
async def create_reservation(reservation_data: ReservationCreate, current_user: User = Depends(get_current_user)):
    # Check if engin exists and is available
    engin = await db.engins.find_one({"id": reservation_data.engin_id})
    if not engin:
        raise HTTPException(status_code=404, detail="Engin not found")
    
    if engin["status"] != EnginStatus.AVAILABLE:
        raise HTTPException(status_code=400, detail="Engin not available")
    
    # Check for overlapping reservations
    existing_reservations = await db.reservations.find({
        "engin_id": reservation_data.engin_id,
        "status": {"$in": [ReservationStatus.APPROVED, ReservationStatus.PENDING]},
        "$or": [
            {"start_date": {"$lte": reservation_data.end_date}, "end_date": {"$gte": reservation_data.start_date}}
        ]
    }).to_list(100)
    
    if existing_reservations:
        raise HTTPException(status_code=400, detail="Engin not available for selected dates")
    
    # Calculate total cost
    days = (reservation_data.end_date - reservation_data.start_date).days
    if days <= 0:
        raise HTTPException(status_code=400, detail="End date must be after start date")
    
    total_cost = days * engin["daily_rate"]
    
    # Create reservation
    reservation = Reservation(
        user_id=current_user.id,
        total_cost=total_cost,
        **reservation_data.dict()
    )
    
    await db.reservations.insert_one(reservation.dict())
    return reservation

@api_router.put("/reservations/{reservation_id}/status")
async def update_reservation_status(
    reservation_id: str, 
    status: ReservationStatus,
    admin: User = Depends(require_admin)
):
    reservation = await db.reservations.find_one({"id": reservation_id})
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    
    await db.reservations.update_one(
        {"id": reservation_id},
        {"$set": {"status": status}}
    )
    
    # Update engin status based on reservation status
    if status == ReservationStatus.APPROVED:
        await db.engins.update_one(
            {"id": reservation["engin_id"]},
            {"$set": {"status": EnginStatus.RENTED}}
        )
    elif status in [ReservationStatus.REJECTED, ReservationStatus.COMPLETED]:
        await db.engins.update_one(
            {"id": reservation["engin_id"]},
            {"$set": {"status": EnginStatus.AVAILABLE}}
        )
    
    return {"message": "Reservation status updated"}

# Maintenance routes
@api_router.get("/maintenances", response_model=List[Maintenance])
async def get_maintenances(admin: User = Depends(require_admin)):
    maintenances = await db.maintenances.find().to_list(100)
    return [Maintenance(**maintenance) for maintenance in maintenances]

@api_router.post("/maintenances", response_model=Maintenance)
async def create_maintenance(maintenance_data: MaintenanceCreate, admin: User = Depends(require_admin)):
    # Check if engin exists
    engin = await db.engins.find_one({"id": maintenance_data.engin_id})
    if not engin:
        raise HTTPException(status_code=404, detail="Engin not found")
    
    maintenance = Maintenance(**maintenance_data.dict())
    await db.maintenances.insert_one(maintenance.dict())
    
    # Update engin status to maintenance if scheduled for today or past
    if maintenance.scheduled_date.date() <= datetime.now(timezone.utc).date():
        await db.engins.update_one(
            {"id": maintenance_data.engin_id},
            {"$set": {"status": EnginStatus.MAINTENANCE}}
        )
    
    return maintenance

@api_router.put("/maintenances/{maintenance_id}/complete")
async def complete_maintenance(maintenance_id: str, admin: User = Depends(require_admin)):
    maintenance = await db.maintenances.find_one({"id": maintenance_id})
    if not maintenance:
        raise HTTPException(status_code=404, detail="Maintenance not found")
    
    # Update maintenance status
    await db.maintenances.update_one(
        {"id": maintenance_id},
        {"$set": {
            "status": MaintenanceStatus.COMPLETED,
            "completed_date": datetime.now(timezone.utc)
        }}
    )
    
    # Set engin back to available
    await db.engins.update_one(
        {"id": maintenance["engin_id"]},
        {"$set": {"status": EnginStatus.AVAILABLE}}
    )
    
    return {"message": "Maintenance completed"}

# Support routes
@api_router.get("/support/tickets", response_model=List[SupportTicket])
async def get_support_tickets(current_user: User = Depends(get_current_user)):
    query = {}
    if current_user.role == UserRole.CLIENT:
        query["user_id"] = current_user.id
    
    tickets = await db.support_tickets.find(query).to_list(100)
    return [SupportTicket(**ticket) for ticket in tickets]

@api_router.post("/support/tickets", response_model=SupportTicket)
async def create_support_ticket(ticket_data: SupportTicketCreate, current_user: User = Depends(get_current_user)):
    ticket = SupportTicket(user_id=current_user.id, **ticket_data.dict())
    await db.support_tickets.insert_one(ticket.dict())
    return ticket

@api_router.put("/support/tickets/{ticket_id}/respond")
async def respond_to_ticket(ticket_id: str, response: str, admin: User = Depends(require_admin)):
    result = await db.support_tickets.update_one(
        {"id": ticket_id},
        {"$set": {
            "response": response,
            "status": TicketStatus.RESOLVED,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return {"message": "Response added to ticket"}

# FAQ routes
@api_router.get("/support/faq", response_model=List[FAQ])
async def get_faq():
    faqs = await db.faqs.find({"is_active": True}).sort("order", 1).to_list(100)
    return [FAQ(**faq) for faq in faqs]

@api_router.post("/support/faq", response_model=FAQ)
async def create_faq(faq_data: FAQCreate, admin: User = Depends(require_admin)):
    faq = FAQ(**faq_data.dict())
    await db.faqs.insert_one(faq.dict())
    return faq

# Statistics and Reports routes
@api_router.get("/admin/statistics")
async def get_statistics(admin: User = Depends(require_admin)):
    # Get basic counts
    total_engins = await db.engins.count_documents({})
    total_users = await db.users.count_documents({"role": UserRole.CLIENT})
    total_reservations = await db.reservations.count_documents({})
    
    # Get reservation status breakdown
    reservation_stats = {}
    for status in ReservationStatus:
        count = await db.reservations.count_documents({"status": status})
        reservation_stats[status] = count
    
    # Get engin status breakdown
    engin_stats = {}
    for status in EnginStatus:
        count = await db.engins.count_documents({"status": status})
        engin_stats[status] = count
    
    # Calculate revenue (from approved/completed reservations)
    revenue_pipeline = [
        {"$match": {"status": {"$in": [ReservationStatus.APPROVED, ReservationStatus.COMPLETED]}}},
        {"$group": {"_id": None, "total_revenue": {"$sum": "$total_cost"}}}
    ]
    revenue_result = await db.reservations.aggregate(revenue_pipeline).to_list(1)
    total_revenue = revenue_result[0]["total_revenue"] if revenue_result else 0
    
    # Get monthly revenue (last 6 months)
    monthly_revenue = []
    for i in range(6):
        month_start = datetime.now(timezone.utc).replace(day=1) - timedelta(days=i*30)
        month_end = month_start + timedelta(days=30)
        
        monthly_pipeline = [
            {"$match": {
                "status": {"$in": [ReservationStatus.APPROVED, ReservationStatus.COMPLETED]},
                "created_at": {"$gte": month_start, "$lt": month_end}
            }},
            {"$group": {"_id": None, "revenue": {"$sum": "$total_cost"}}}
        ]
        result = await db.reservations.aggregate(monthly_pipeline).to_list(1)
        revenue = result[0]["revenue"] if result else 0
        monthly_revenue.append({
            "month": month_start.strftime("%Y-%m"),
            "revenue": revenue
        })
    
    return {
        "total_engins": total_engins,
        "total_users": total_users,
        "total_reservations": total_reservations,
        "total_revenue": total_revenue,
        "reservation_stats": reservation_stats,
        "engin_stats": engin_stats,
        "monthly_revenue": list(reversed(monthly_revenue))
    }

# User management routes (admin only)
@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(admin: User = Depends(require_admin)):
    users = await db.users.find().to_list(100)
    return [User(**user) for user in users]

@api_router.put("/admin/users/{user_id}/toggle-active")
async def toggle_user_active(user_id: str, admin: User = Depends(require_admin)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    new_status = not user.get("is_active", True)
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_active": new_status}}
    )
    
    return {"message": f"User {'activated' if new_status else 'deactivated'} successfully"}

# Initialize sample data
@api_router.post("/init-data")
async def initialize_sample_data():
    # Create admin user
    admin_exists = await db.users.find_one({"email": "admin@equipbooker.com"})
    if not admin_exists:
        admin = User(
            email="admin@equipbooker.com",
            name="Administrateur",
            role=UserRole.ADMIN
        )
        admin_password = hash_password("admin123")
        
        await db.users.insert_one(admin.dict())
        await db.user_credentials.insert_one({
            "user_id": admin.id,
            "password_hash": admin_password
        })
    
    # Create sample engins
    sample_engins = [
        {
            "name": "Pelleteuse Caterpillar 320",
            "description": "Pelleteuse hydraulique sur chenilles, idéale pour les travaux de terrassement",
            "type": "pelleteuse",
            "brand": "Caterpillar",
            "model": "320",
            "daily_rate": 350.0,
            "location": "Paris"
        },
        {
            "name": "Grue mobile Liebherr LTM 1030",
            "description": "Grue mobile 30 tonnes, parfaite pour les chantiers de construction",
            "type": "grue",
            "brand": "Liebherr",
            "model": "LTM 1030",
            "daily_rate": 450.0,
            "location": "Lyon"
        },
        {
            "name": "Tracteur John Deere 6120M",
            "description": "Tracteur agricole polyvalent avec cabine climatisée",
            "type": "tracteur",
            "brand": "John Deere",
            "model": "6120M",
            "daily_rate": 280.0,
            "location": "Marseille"
        },
        {
            "name": "Chargeuse Volvo L60H",
            "description": "Chargeuse sur pneus compacte pour manutention",
            "type": "chargeuse",
            "brand": "Volvo",
            "model": "L60H",
            "daily_rate": 320.0,
            "location": "Toulouse"
        }
    ]
    
    for engin_data in sample_engins:
        existing = await db.engins.find_one({"name": engin_data["name"]})
        if not existing:
            engin = Engin(**engin_data)
            await db.engins.insert_one(engin.dict())
    
    # Create sample FAQ entries
    sample_faqs = [
        {
            "question": "Comment faire une réservation ?",
            "answer": "Pour faire une réservation, connectez-vous à votre compte, parcourez le catalogue d'engins, sélectionnez l'engin souhaité et cliquez sur 'Réserver'. Choisissez vos dates dans le calendrier et confirmez.",
            "category": "Réservation",
            "order": 1
        },
        {
            "question": "Puis-je annuler ma réservation ?",
            "answer": "Oui, vous pouvez annuler votre réservation tant qu'elle n'a pas été approuvée. Contactez le support pour les réservations déjà approuvées.",
            "category": "Réservation",
            "order": 2
        },
        {
            "question": "Comment sont calculés les tarifs ?",
            "answer": "Les tarifs sont calculés en fonction du nombre de jours de location multiplié par le tarif journalier de l'engin. Les tarifs sont affichés TTC.",
            "category": "Tarification",
            "order": 3
        },
        {
            "question": "Que faire en cas de panne ?",
            "answer": "En cas de panne ou de problème technique, contactez immédiatement notre support technique au numéro d'urgence fourni avec votre réservation.",
            "category": "Technique",
            "order": 4
        }
    ]
    
    for faq_data in sample_faqs:
        existing = await db.faqs.find_one({"question": faq_data["question"]})
        if not existing:
            faq = FAQ(**faq_data)
            await db.faqs.insert_one(faq.dict())
    
    return {"message": "Sample data initialized"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()