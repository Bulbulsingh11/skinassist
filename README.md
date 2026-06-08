![Python](https://img.shields.io/badge/Python-3.10-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100-green)
![PyTorch](https://img.shields.io/badge/PyTorch-2.0-red)
![License](https://img.shields.io/badge/License-MIT-yellow)
# SkinAssist 🩺

Real-time skin disease detection using AI.

## What it does
Upload or scan a skin image and get instant detection 
of 20 skin conditions with visual heatmaps showing 
exactly which area the AI is analyzing.

## Tech Stack
- **Backend:** FastAPI, PyTorch, HuggingFace Transformers
- **AI Model:** DINOv2 (fine-tuned on skin disease dataset)
- **Explainability:** GradCAM heatmaps
- **Notifications:** Twilio SMS
- **Frontend:** React (PWA)
- **Database:** SQLAlchemy

## Features
- Real-time skin disease detection (20 conditions)
- GradCAM visual heatmap explanation
- SMS notifications via Twilio
- Bilingual UI (English/Hindi)
- Doctor booking system

## Run Locally
```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend
cd frontend
npm install
npm start
```

## Model
DINOv2 fine-tuned model — 
`Jayanth2002/dinov2-base-finetuned-SkinDisease`
