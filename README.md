# AeroMail AI - Smart Email Task Automation System

Managing a large number of emails daily can make it difficult to identify important information, track deadlines, and respond to tasks on time. **AeroMail AI** (internally known as EmailDeduction) is a Smart Email Task Automation System built to securely connect to your email and automatically organize your digital life. 

By analyzing email content in real-time, the system automatically filters important messages, extracts key details such as tasks and deadlines, and allows you to generate calendar reminders instantly. The system also features multilingual voice support, expanding accessibility by reading emails aloud.

## ✨ Key Features

* **Secure OAuth 2.0 Integration**: Formally connects to Google Identity Services using `@react-oauth/google` for highly secure authentication.
* **Live Gmail API Sync**: Fetches real, live emails sequentially directly from the user's Gmail inbox.
* **AI Task Simulaion & Extraction**: Scans email payloads to automatically identify urgent messages, actionable tasks, and pending deadlines.
* **1-Click Google Calendar Push**: Easily schedule auto-extracted tasks directly into your Google Calendar using live endpoint POST requests.
* **Premium Glassmorphic UI**: High-end responsive interface designed using raw CSS variables, flexbox, and Framer Motion micro-animations.
* **Voice-Dictation Accessibility**: Uses the browser's native `SpeechSynthesis` API to naturally read full emails aloud to physically challenged or busy users.
* **Built-in Demo Mode**: A sleek local bypass that allows users to showcase the interface securely using simulated mock data without entering active API keys.

## 💻 Technology Stack

* **Frontend Framework:** React.js (Vite)
* **Styling:** Contextual Vanilla CSS (Glassmorphism & Flexbox)
* **Icons & Animation:** Framer Motion, Lucide-React
* **Authentication:** Google Identity / `@react-oauth/google`
* **APIs Used:** Google Gmail Read-only API (`gmail.v1`), Google Calendar Events API (`calendar.v3`), Web Speech API

## 🚀 Setup & Installation

### 1. Prerequisites (Google Cloud Console)
Before running this application locally, you will need a valid Google Client ID.
1. Go to your [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project and enable the **Gmail API** and **Google Calendar API**.
3. Configure your **OAuth Consent Screen** (If your app is in "Testing", ensure you add your email under "Test users").
4. Create an **OAuth 2.0 Client ID** (Web Application).
5. Add `http://localhost:5173` to your **Authorized JavaScript origins**.

### 2. Local Installation
Clone the repository and install the dependencies:

```bash
# Clone the repository
git clone https://github.com/YourUsername/EmailDeduction.git
cd "Email Project"

# Install NPM Packages
npm install

# Start the Vite Development Server
npm run dev
```

### 3. Running the App
Once the local server triggers (usually on `http://localhost:5173`), open your browser.
1. The app will prompt you for your Configuration keys.
2. Paste your **Google OAuth 2.0 Client ID** into the setup.
3. Click **"Sign in with Google"** to view your live inbox!
4. *(Optional)* Click "Explore App securely with Demo Data" to load the local mock database for rapid UI testing.

## 🤝 Project Members
- **Pavitra R** - Core Developer
- **Nandhini S** - Core Developer
- **Shahanaaz F** - Core Developer
- **Rohan V S** - Core Developer
