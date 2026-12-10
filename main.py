# main.py — SkinAssist with real skin disease classification + GradCAM on DINOv2
import sys
import io
import os
import base64

# Force UTF-8 on Windows terminals that default to CP1252
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

import cv2
import torch
import numpy as np
from PIL import Image

# ── DEVICE SELECTION ───────────────────────────────────────
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print(f"[INFO] Using device: {device}")

from fastapi import FastAPI, File, UploadFile, WebSocket, WebSocketDisconnect, Depends, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from transformers import AutoImageProcessor, AutoModelForImageClassification
from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from datetime import datetime, timedelta
from dotenv import load_dotenv
from twilio.rest import Client
from apscheduler.schedulers.background import BackgroundScheduler

load_dotenv()


# ── DATABASE SETUP ─────────────────────────────────────────
DATABASE_URL = "sqlite:///./skinassist.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()

class TimelineEntry(Base):
    __tablename__ = "timeline"
    id            = Column(Integer, primary_key=True, index=True)
    user_phone    = Column(String, index=True)   # ties entries to a user
    disease       = Column(String)
    confidence    = Column(Float)
    risk_label    = Column(String)
    advice        = Column(String)
    heatmap_b64   = Column(Text)                 # base64 heatmap
    original_b64  = Column(Text)                 # base64 original
    created_at    = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=engine)

# ── TWILIO SETUP ───────────────────────────────────────────
TWILIO_SID   = os.getenv("TWILIO_ACCOUNT_SID")
TWILIO_TOKEN = os.getenv("TWILIO_AUTH_TOKEN")
TWILIO_FROM  = os.getenv("TWILIO_FROM_NUMBER")

def send_sms(to: str, body: str):
    if not TWILIO_SID or not TWILIO_TOKEN:
        print("[SMS SKIP] Twilio credentials not found in .env")
        return
    try:
        client = Client(TWILIO_SID, TWILIO_TOKEN)
        client.messages.create(to=to, from_=TWILIO_FROM, body=body)
        print(f"[SMS] Sent to {to}")
    except Exception as e:
        print(f"[SMS ERROR] {e}")

def build_reminder_message(phone: str) -> str:
    """Builds a personalized SMS based on their last scan."""
    db = SessionLocal()
    try:
        last = (
            db.query(TimelineEntry)
            .filter(TimelineEntry.user_phone == phone)
            .order_by(TimelineEntry.created_at.desc())
            .first()
        )
        if not last:
            return (
                "👋 SkinAssist reminder: Open the app and take your daily skin photo "
                "to start tracking your progress!"
            )

        days = (datetime.utcnow() - last.created_at).days
        return (
            f"👋 SkinAssist Update:\n"
            f"Last scan ({days}d ago): {last.disease} — {last.risk_label} risk.\n"
            f"Time for your daily check-in! Open SkinAssist and take a new photo "
            f"to track your progress. 📸"
        )
    finally:
        db.close()

# ── SCHEDULED JOB: runs every 24 hours ────────────────────
def daily_reminder_job():
    """Sends reminders to all users who haven't scanned in 20+ hours."""
    db = SessionLocal()
    try:
        cutoff = datetime.utcnow() - timedelta(hours=20)
        # Get users whose last scan was more than 20 hours ago
        from sqlalchemy import func
        subq = (
            db.query(
                TimelineEntry.user_phone,
                func.max(TimelineEntry.created_at).label("last_scan")
            )
            .group_by(TimelineEntry.user_phone)
            .subquery()
        )
        stale_users = (
            db.query(subq.c.user_phone)
            .filter(subq.c.last_scan < cutoff)
            .all()
        )
        for (phone,) in stale_users:
            if phone and phone != "default":
                msg = build_reminder_message(phone)
                send_sms(phone, msg)
    finally:
        db.close()

# Start scheduler when app boots
scheduler = BackgroundScheduler()
scheduler.add_job(daily_reminder_job, "interval", hours=24)
scheduler.start()

# ── DATABASE DEPENDENCY ────────────────────────────────────
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ── APP SETUP ──────────────────────────────────────────────
app = FastAPI(title="SkinAssist API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── STATIC FILES & ROOT ────────────────────────────────────
_static_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
if os.path.isdir(_static_dir):
    app.mount("/static", StaticFiles(directory=_static_dir), name="static")


@app.get("/", include_in_schema=False)
def root():
    return FileResponse(os.path.join(_static_dir, "index.html"))


# ── DISEASE → RISK MAPPING ─────────────────────────────────
DISEASE_RISK = {
    # HIGH RISK
    "melanoma": ("HIGH", "red", "Possible melanoma. See a dermatologist immediately."),
    "basal cell carcinoma": (
        "HIGH",
        "red",
        "Possible basal cell carcinoma. Consult a doctor.",
    ),
    "squamous cell carcinoma": (
        "HIGH",
        "red",
        "Possible squamous cell carcinoma. Seek medical advice.",
    ),
    "actinic keratosis": (
        "HIGH",
        "red",
        "Precancerous lesion detected. See a dermatologist.",
    ),
    "mycosis fungoides": (
        "HIGH",
        "red",
        "Possible cutaneous lymphoma. Seek urgent specialist care.",
    ),
    "lupus erythematosus chronicus discoides": (
        "HIGH",
        "red",
        "Chronic lupus lesion. Consult a rheumatologist.",
    ),
    "porokeratosis actinic": (
        "HIGH",
        "red",
        "Precancerous skin condition. Dermatologist review needed.",
    ),
    "epidermolysis bullosa pruriginosa": (
        "HIGH",
        "red",
        "Rare blistering disorder. Seek specialist care.",
    ),
    # MEDIUM RISK
    "darier_s disease": (
        "MEDIUM",
        "amber",
        "Genetic skin disorder. Consult a dermatologist.",
    ),
    "hailey-hailey disease": (
        "MEDIUM",
        "amber",
        "Blistering genetic disease. Consult a doctor.",
    ),
    "herpes simplex": (
        "MEDIUM",
        "amber",
        "Herpes simplex detected. Consider antiviral treatment.",
    ),
    "impetigo": (
        "MEDIUM",
        "amber",
        "Bacterial skin infection. Antibiotics recommended.",
    ),
    "larva migrans": (
        "MEDIUM",
        "amber",
        "Parasitic skin infection. Medical treatment required.",
    ),
    "leprosy borderline": (
        "MEDIUM",
        "amber",
        "Borderline leprosy. Medical treatment essential.",
    ),
    "leprosy lepromatous": (
        "MEDIUM",
        "amber",
        "Lepromatous leprosy. Seek immediate medical care.",
    ),
    "leprosy tuberculoid": (
        "MEDIUM",
        "amber",
        "Tuberculoid leprosy. Medical treatment essential.",
    ),
    "lichen planus": (
        "MEDIUM",
        "amber",
        "Possible lichen planus. Consult a dermatologist.",
    ),
    "molluscum contagiosum": (
        "MEDIUM",
        "amber",
        "Viral skin infection. Usually self-limiting.",
    ),
    "neurofibromatosis": (
        "MEDIUM",
        "amber",
        "Genetic condition. Specialist follow-up recommended.",
    ),
    "papilomatosis confluentes and reticulate": (
        "MEDIUM",
        "amber",
        "Skin papillomatosis. Consult a dermatologist.",
    ),
    "pediculosis capitis": (
        "MEDIUM",
        "amber",
        "Head lice infestation. Over-the-counter treatment available.",
    ),
    "pityriasis rosea": (
        "MEDIUM",
        "amber",
        "Pityriasis rosea. Usually self-resolving.",
    ),
    "psoriasis": ("MEDIUM", "amber", "Possible psoriasis. Consult a dermatologist."),
    "tinea corporis": (
        "MEDIUM",
        "amber",
        "Ringworm infection. Antifungal treatment recommended.",
    ),
    "tinea nigra": (
        "MEDIUM",
        "amber",
        "Superficial fungal infection. Antifungal treatment needed.",
    ),
    "tungiasis": (
        "MEDIUM",
        "amber",
        "Parasitic skin infestation. Medical removal recommended.",
    ),
    # LOW RISK
    "acne": (
        "LOW",
        "green",
        "Likely acne vulgaris. Keep skin clean and avoid picking lesions.",
    ),
    "acne vulgaris": (
        "LOW",
        "green",
        "Likely acne vulgaris. Consider over-the-counter benzoyl peroxide or a dermatologist visit.",
    ),
    "nevus": (
        "LOW",
        "green",
        "Likely a benign mole. Monitor for any change in shape or color.",
    ),
    "dermatofibroma": (
        "LOW",
        "green",
        "Benign skin growth. Usually harmless and doesn't require treatment.",
    ),
    "vascular lesion": (
        "LOW",
        "green",
        "Vascular mark. Usually benign; consult a doctor if it grows rapidly.",
    ),
    "seborrheic keratosis": (
        "LOW",
        "green",
        "Common benign skin growth. No medical treatment necessary.",
    ),
    "pigmented benign keratosis": (
        "LOW",
        "green",
        "Benign pigmented spot. No treatment needed, but monitor for changes.",
    ),
    "unknown": (
        "MEDIUM",
        "amber",
        "Condition unclear. Please provide a clearer image or consult a doctor.",
    ),
}


def get_risk(label: str):
    label_lower = label.lower()
    if label_lower in DISEASE_RISK:
        return DISEASE_RISK[label_lower]
    for key, val in DISEASE_RISK.items():
        if key in label_lower or label_lower in key:
            return val
    return (
        "MEDIUM",
        "amber",
        "Condition detected. Consider consulting a dermatologist.",
    )


# ── LOAD MODEL ONCE AT STARTUP ─────────────────────────────
MODEL_NAME = "Jayanth2002/dinov2-base-finetuned-SkinDisease"

print("[INFO] Loading skin disease model from HuggingFace...")
try:
    image_processor = AutoImageProcessor.from_pretrained(MODEL_NAME)
    hf_model = AutoModelForImageClassification.from_pretrained(MODEL_NAME)
    hf_model.to(device)
    hf_model.eval()
    print(f"[OK] Model ready - {len(hf_model.config.id2label)} disease classes")
except Exception as e:
    print(f"[ERROR] Failed to load model: {e}")
    hf_model = None
    image_processor = None


# ── HELPER: PIL → base64 ───────────────────────────────────
def pil_to_base64(img: Image.Image) -> str:
    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=80)
    return base64.b64encode(buffer.getvalue()).decode("utf-8")


# ── GRADCAM HEATMAP — cv2 JET colormap ─────────────────────
def get_attention_heatmap(
    model, image_processor, img_resized: Image.Image, top_idx: int = 0
) -> Image.Image:
    """
    Improved GradCAM on DINOv2:
    - Uses second-to-last encoder layer for stronger gradients
    - Correct GradCAM formula: weight activations by their gradients, then sum
    - Removes aggressive blur that was smearing the heatmap
    """
    handle = None
    try:
        with torch.set_grad_enabled(True):
            inputs = image_processor(images=img_resized, return_tensors="pt")
            pixel_values = inputs["pixel_values"].to(device)

            captured = {}

            def fwd_hook(module, inp, out):
                h = out[0] if isinstance(out, tuple) else out
                h.retain_grad()
                captured["act"] = h

            # ✅ FIX 1: Hook second-to-last layer — stronger gradients
            handle = model.dinov2.encoder.layer[-2].register_forward_hook(fwd_hook)

            model.zero_grad()
            outputs = model(pixel_values=pixel_values)

            if "act" not in captured or captured["act"] is None:
                raise RuntimeError("Failed to capture activations")

            score = outputs.logits[0, top_idx]
            score.backward()

            act = captured["act"]  # (1, seq_len, hidden_dim)
            grad = act.grad  # (1, seq_len, hidden_dim)

            if grad is None:
                raise RuntimeError("No gradients captured on activations")

            # ✅ FIX 2: Correct GradCAM formula — weight activations by gradients
            # Skip CLS token (index 0), work on patch tokens only
            act_p = act[0, 1:]  # (num_patches, hidden_dim)
            grad_p = grad[0, 1:]  # (num_patches, hidden_dim)

            # Global average pool gradients over hidden_dim → per-channel weights
            weights = grad_p.mean(dim=0)  # (hidden_dim,)

            # Weighted sum of activation maps
            cam = (act_p * weights.unsqueeze(0)).sum(dim=-1)  # (num_patches,)
            cam = torch.relu(cam)

            # Fallback if relu kills everything
            if cam.max() == 0:
                cam = (act_p * weights.unsqueeze(0)).sum(dim=-1).abs()

            # Reshape to 2D spatial grid
            hw = int(cam.size(0) ** 0.5)
            cam = cam.reshape(hw, hw).float()

            # ✅ FIX 3: Normalize using percentiles BEFORE any blurring
            p5 = torch.quantile(cam.flatten(), 0.05)
            p95 = torch.quantile(cam.flatten(), 0.95)
            cam = (cam - p5) / (p95 - p5 + 1e-6)
            cam = cam.clamp(0, 1).detach().cpu().numpy()

        # Resize to original image dimensions
        h, w = img_resized.height, img_resized.width
        cam_resized = cv2.resize(cam, (w, h), interpolation=cv2.INTER_CUBIC)

        # ✅ FIX 3 cont: Only a gentle blur (5x5) to smooth resize artifacts,
        #               not the original 15x15 which was destroying locality
        cam_resized = cv2.GaussianBlur(cam_resized, (5, 5), 0)

        cam_uint8 = (cam_resized * 255).astype(np.uint8)
        heatmap_bgr = cv2.applyColorMap(cam_uint8, cv2.COLORMAP_JET)
        heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)

        # Blend with original — slightly less alpha so lesion features stay visible
        original_np = np.array(img_resized.convert("RGB"), dtype=np.float32)
        heatmap_f = heatmap_rgb.astype(np.float32)
        alpha = 0.45
        blended = np.clip(original_np * (1 - alpha) + heatmap_f * alpha, 0, 255).astype(
            np.uint8
        )

        return Image.fromarray(blended)

    except Exception as e:
        print(f"[WARN] GradCAM failed: {e}")
        return img_resized
    finally:
        if handle:
            handle.remove()


# ── CORE ANALYSIS FUNCTION ─────────────────────────────────
def analyze_image(img: Image.Image) -> dict:
    img_resized = img.resize((224, 224))

    # 1. Disease classification
    if hf_model and image_processor:
        inputs = image_processor(images=img_resized, return_tensors="pt")
        inputs = {k: v.to(device) for k, v in inputs.items()}
        with torch.no_grad():
            outputs = hf_model(**inputs)

        probs = torch.softmax(outputs.logits, dim=1)[0]
        top_idx = int(probs.argmax())
        confidence = float(probs[top_idx])
        disease = hf_model.config.id2label[top_idx]

        top3_idx = probs.topk(min(5, len(probs))).indices.tolist()
        top3 = [
            {
                "disease": hf_model.config.id2label[i],
                "confidence": round(float(probs[i]) * 100, 1),
            }
            for i in top3_idx
        ]
    else:
        disease = "unknown"
        confidence = 0.0
        top_idx = 0
        top3 = []

    risk_label, risk_color, advice = get_risk(disease)

    # Low-confidence warning
    model_note = None
    if confidence < 0.50:
        model_note = (
            "Model confidence is low (<50%). The image may show a condition not "
            "in the model's 31 trained classes. Result should be treated as indicative only."
        )

    # 2. GradCAM heatmap with cv2 JET colormap
    overlay = img_resized
    if hf_model and image_processor:
        overlay = get_attention_heatmap(hf_model, image_processor, img_resized, top_idx)

    return {
        "disease": disease,
        "confidence": round(confidence * 100, 1),
        "risk_label": risk_label,
        "risk_color": risk_color,
        "advice": advice,
        "top3": top3,
        "model_note": model_note,
        "original_image": pil_to_base64(img_resized),
        "heatmap_overlay": pil_to_base64(overlay),
    }


# ── ROUTE 0: Timeline ──────────────────────────────────────
@app.get("/timeline/get/{phone}")
def get_timeline(phone: str, db: Session = Depends(get_db)):
    items = (
        db.query(TimelineEntry)
        .filter(TimelineEntry.user_phone == phone)
        .order_by(TimelineEntry.created_at.asc())  # Ascending for progress calculation
        .all()
    )
    
    # Calculate progress summary
    progress = {
        "progress_summary": "No data yet.",
        "first_risk": "N/A",
        "latest_risk": "N/A",
        "days_tracked": 0,
        "scans_count": len(items)
    }
    
    if items:
        first = items[0]
        latest = items[-1]
        days_tracked = (latest.created_at - first.created_at).days
        
        progress.update({
            "first_risk": first.risk_label,
            "latest_risk": latest.risk_label,
            "days_tracked": days_tracked,
            "progress_summary": f"Tracked for {days_tracked} days. " + 
                               (f"Risk moved from {first.risk_label} to {latest.risk_label}." if first.id != latest.id else "Initial scan recorded.")
        })

    # Return descending order for the feed
    feed_items = [{
        "id": i.id,
        "disease": i.disease,
        "confidence": i.confidence,
        "risk_label": i.risk_label,
        "advice": i.advice,
        "heatmap_b64": i.heatmap_b64,
        "original_b64": i.original_b64,
        "created_at": i.created_at.isoformat()
    } for i in reversed(items)]

    return {
        "entries": feed_items,
        "progress": progress
    }

@app.post("/timeline/delete/{item_id}")
def delete_timeline_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(TimelineEntry).filter(TimelineEntry.id == item_id).first()
    if item:
        db.delete(item)
        db.commit()
        return {"status": "success"}
    return {"status": "error", "message": "Item not found"}, 404

# ── ROUTE 1: Health check ──────────────────────────────────
@app.get("/health")
def health():
    classes = list(hf_model.config.id2label.values()) if hf_model else []
    return {
        "status": "ok",
        "model": MODEL_NAME,
        "classes": classes,
        "device": str(device),
    }


# ── ROUTE 2: REST upload ───────────────────────────────────
@app.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    user_phone: str = "default"   # pass phone from mobile app
):
    try:
        contents = await file.read()
        img = Image.open(io.BytesIO(contents)).convert("RGB")
        result = analyze_image(img)

        # Auto-save to timeline
        db = SessionLocal()
        try:
            entry = TimelineEntry(
                user_phone   = user_phone,
                disease      = result["disease"],
                confidence   = result["confidence"],
                risk_label   = result["risk_label"],
                advice       = result["advice"],
                heatmap_b64  = result["heatmap_overlay"],
                original_b64 = result["original_image"],
            )
            db.add(entry)
            db.commit()
        finally:
            db.close()

        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

# Manual trigger endpoint (useful for testing)
@app.post("/sms/remind/{user_phone}")
def trigger_reminder(user_phone: str):
    msg = build_reminder_message(user_phone)
    send_sms(user_phone, msg)
    return {"status": "sent", "message": msg}


# ── ROUTE 3: WebSocket — real-time frames ─────────────────
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("[WS] WebSocket client connected")
    try:
        while True:
            data = await websocket.receive_bytes()
            try:
                img_bytes = io.BytesIO(data)
                img_bytes.seek(0)
                img = Image.open(img_bytes).convert("RGB")
                result = analyze_image(img)
                await websocket.send_json(result)
            except Exception as e:
                await websocket.send_json({"error": str(e)})
    except WebSocketDisconnect:
        print("[WS] WebSocket client disconnected")
