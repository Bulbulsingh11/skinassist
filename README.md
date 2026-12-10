# SkinAssist 🩺

**AI-assisted skin condition screening with Grad-CAM heatmaps that show where the model is looking.**

![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?logo=pytorch&logoColor=white)
![Hugging Face](https://img.shields.io/badge/Hugging%20Face-Transformers-FFD21E?logo=huggingface&logoColor=black)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-06B6D4?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

## About

Many people notice a skin change but have no quick way to judge how urgent it is. SkinAssist lets a user upload a photo or point their camera at the skin and get an instant prediction from a fine-tuned DINOv2 vision model. Each result comes with a risk level (high / medium / low), plain-language advice, the top predictions with confidence scores, and a Grad-CAM heatmap that highlights the region the model focused on. Scans are saved to a timeline so progress can be tracked over time, and optional SMS reminders nudge users to re-scan.

> **Disclaimer:** SkinAssist is a student project for learning and screening support only. It is not a medical device and does not replace a dermatologist.

## Features

- **Skin disease classification** with the Hugging Face model [`Jayanth2002/dinov2-base-finetuned-SkinDisease`](https://huggingface.co/Jayanth2002/dinov2-base-finetuned-SkinDisease)
- **Grad-CAM explainability**: heatmap overlay (OpenCV JET colormap) computed from DINOv2 encoder activations
- **Risk mapping**: each predicted condition is mapped to a HIGH / MEDIUM / LOW risk label with advice, plus a low-confidence warning below 50%
- **Top predictions** returned with confidence percentages
- **Two ways to scan**: image upload over REST (`POST /analyze`) and real-time camera frames over WebSocket (`/ws`)
- **Scan timeline** stored in SQLite (via SQLAlchemy) with a progress summary (first vs. latest risk, days tracked)
- **SMS reminders via Twilio**: a background APScheduler job runs every 24 hours and texts users who have not scanned in 20+ hours
- **Bilingual UI** (English / Hindi) with a language toggle
- **Scan history and daily streaks** in the React app (stored in the browser)

## Tech Stack

| Layer | Tools |
| --- | --- |
| Backend | FastAPI, Uvicorn, SQLAlchemy (SQLite), APScheduler, python-dotenv |
| AI / CV | PyTorch, Hugging Face Transformers (DINOv2), OpenCV, Pillow, NumPy |
| Notifications | Twilio SMS |
| Frontend | React 19 (Create React App), Tailwind CSS |
| Simple UI | Plain HTML/JS page in `static/`, served by FastAPI at `/` |

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js and npm (for the React frontend)
- Internet access on first run, to download the model from Hugging Face

### 1. Backend (FastAPI)

The backend lives in the repository root.

```bash
git clone https://github.com/Bulbulsingh11/skinassist.git
cd skinassist

python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`:

- `http://localhost:8000/` serves the simple HTML interface from `static/index.html`
- `http://localhost:8000/docs` opens the interactive API docs

### 2. Frontend (React)

In a second terminal:

```bash
cd frontend
npm install
npm start
```

The app opens at `http://localhost:3000` and talks to the backend at `http://localhost:8000`.

### Environment variables (optional)

SMS reminders need Twilio credentials. Create a `.env` file in the project root (it is already git-ignored) with these variables:

- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_FROM_NUMBER`

If they are missing, the app still runs and simply skips sending SMS.

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Status, model name, list of classes and device |
| `POST` | `/analyze` | Upload an image (`file`), optional `user_phone`; returns prediction and heatmap and saves to the timeline |
| `WS` | `/ws` | Send image frames as bytes; receive a JSON result per frame |
| `GET` | `/timeline/get/{phone}` | Scan history and progress summary for a user |
| `POST` | `/timeline/delete/{item_id}` | Delete a timeline entry |
| `POST` | `/sms/remind/{user_phone}` | Manually trigger a reminder SMS (for testing) |

## How It Works

1. The image is converted to RGB and passed through the DINOv2 image processor and classifier.
2. Softmax probabilities give the top prediction and the next most likely conditions.
3. The predicted label is looked up in a risk table to produce a risk level, colour and advice.
4. For Grad-CAM, a forward hook on the second-to-last encoder layer captures patch-token activations. Gradients of the top class score weight those activations, and the result is normalised, resized and overlaid on the image.
5. The response includes the original image and the heatmap overlay as base64 JPEGs. Uploads through `/analyze` are also stored in SQLite.

## Project Structure

```
skinassist/
├── main.py              # FastAPI app: model loading, Grad-CAM, REST + WebSocket routes, SMS scheduler
├── requirements.txt     # Python dependencies
├── static/
│   └── index.html       # Simple single-page UI served at /
├── test.py              # Standalone Grad-CAM experiment (EfficientNet-B0 + torchcam)
└── frontend/            # React app (Create React App + Tailwind)
    └── src/
        ├── App.js
        ├── screens/     # Sign-up, profile setup, scan, live camera, history, result overlay
        ├── components/  # Language toggle
        ├── translations.js   # English / Hindi strings
        └── historyManager.js # Local scan history and streaks
```

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

## Author

**Bulbul Singh**: [github.com/Bulbulsingh11](https://github.com/Bulbulsingh11)
