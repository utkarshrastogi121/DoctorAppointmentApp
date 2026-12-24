# 🩺 Doctor Appointment App

A full-stack web application that enables users to seamlessly book appointments with doctors and provides doctors with tools to manage their schedules and profiles. Includes real-time booking, authentication, image uploads via Cloudinary, and secure payment integration using Stripe, and an AI-powered medical assistant chatbot using Google Gemini AI.

---

## 🔗 Live Demo

🌐 [Frontend](https://doctorappointment2-1fef.onrender.com/)  
🛠️ [Backend API](https://doctorappointmentapp-1-mw7u.onrender.com)

---

## ✨ Features

- 👤 User & Doctor authentication
- 📅 Real-time appointment booking system
- 💳 Secure payments via **Stripe**
- ☁️ Image uploads handled with **Cloudinary**
- 🔐 JWT-based authentication & protected routes
- 🤖 AI-powered medical chatbot using **Google Gemini AI (Gemini 3.5 Flash-Lite)**
- 🛡️ Chatbot guardrails — emergency triage, prompt-injection blocking, and health-topic classification before the AI answers
- 🩺 Basic symptom guidance and healthcare assistance
- 🧑‍⚕️ Doctor profile management
- 📬 Optional email confirmations
- 🔍 Filter doctors by specialty, city, etc.

---

## 🛠️ Tech Stack

- **Frontend**: React, Tailwind CSS, React Router, Axios
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **AI Integration**: Google Gemini AI (`gemini-3.5-flash-lite`) via the `@google/genai` SDK
- **Auth**: JWT-based secure authentication
- **Payments**: Stripe API
- **Image Storage**: Cloudinary
- **Deployment**: Render

---

## 🧰 Installation & Setup

### 📁 Clone the Repository

```bash
git clone https://github.com/utkarshrastogi121/DoctorAppointmentApp.git
cd DoctorAppointmentApp
```

### 📦 Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder and add the following variables:

```env
PORT=5000
MONGO_URL=your_mongodb_connection_string
JWT_SECRET_KEY=your_jwt_secret
CLIENT_SITE_URL=http://localhost:5173
STRIPE_SECRET_KEY=your_stripe_secret_key
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

> Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). `GEMINI_MODEL` is optional — it defaults to `gemini-3.5-flash-lite` in code.

Then start the backend:

```bash
npm run dev
```

### 💻 Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` folder and add the following variables:

```env
VITE_API_URL=http://localhost:5000/api/v1
VITE_CLOUD_NAME=your_cloudinary_cloud_name
VITE_UPLOAD_PRESET=your_cloudinary_upload_preset
```

Then start the frontend:

```bash
npm run dev
```

## 🤝 Contributing

Pull requests and feature suggestions are welcome.