
# Chatterbox TTS Frontend

This is a responsive, single-page React application that serves as the user interface for the [Chatterbox Text-to-Speech (TTS) server](https://github.com/devnen/Chatterbox-TTS-Server). The application enables users to generate speech from text, manage audio files for voice cloning, and configure the server settings, all through an intuitive and modern interface.

---

## Features

- **Dynamic TTS Generation**: Synthesize speech from text with real-time audio playback and download options.
- **Voice Configuration**:
    - Choose from a list of pre-configured voices.
    - Clone a voice by selecting a user-uploaded reference audio file.
- **Advanced Control**: Fine-tune audio generation with advanced parameters like temperature, exaggeration, speed, and more.
- **File Management**:
    - Upload `.wav` or `.mp3` files for use as reference audio or predefined voices.
    - View lists of available audio files on the server.
- **Client-Side Audio Recording**:
    - Record audio samples directly in the browser using the microphone.
    - An integrated audio editor allows for trimming recordings before uploading.
- **Server Administration**:
    - Modify the server's default configuration directly from the UI.
    - Reset settings to their defaults or trigger a server restart.
- **Responsive Design**: A clean, mobile-first interface that works seamlessly on both desktop and mobile devices.
- **Real-time Notifications**: Get instant feedback for actions like file uploads, settings changes, and errors.
- **Zero-Build Setup**: Runs directly in the browser using modern ES Modules and an `importmap`, requiring no complex build steps like Webpack or Vite.

---

## Tech Stack

- **Framework**: [React](https://reactjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (via CDN)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Audio Processing**: Web Audio API
- **Module System**: Native ES Modules with `importmap`

---

## Prerequisites

1.  **Chatterbox TTS Server**: You must have a running instance of the backend TTS server. By default, this frontend expects the server to be available at API_BASE_URL, defaults to `http://localhost:8004`.
2.  **Modern Web Browser**: A browser that supports the Web Audio API and ES Modules (e.g., Chrome, Firefox, Edge, Safari).
3.  **Local Web Server**: To serve the static files (`index.html`, etc.). Python's built-in server is a simple option.

---

## Getting Started

Because this project uses a build-free setup, running it is very straightforward.

1.  **Clone the repository:**
    ```bash
    git clone git@github.com:davidburhans/chatterbox-tts-frontend.git
    cd chatterbox-tts-frontend
    ```

2.  **Ensure the backend is running:**
    Start your Chatterbox TTS server. It must be accessible at the URL defined in `constants.ts`.

3.  **Serve the frontend:**
    You need to serve the project's root directory with any static file server. For example, using Python:
    
    ```bash
    # For Python 3
    python -m http.server 8080
    
    # For Python 2
    python -m SimpleHTTPServer 8080
    ```
    
4.  **Open the application:**
    Navigate to `http://localhost:8080` in your web browser.

### Configuration

The only configuration you might need to change is the API endpoint for the backend server. You can modify this in `constants.ts`:

```typescript
// file: constants.ts
export const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:8004'; // Change this if your server runs elsewhere
```
---

## Project Structure

The project is organized to separate concerns, making it easy to navigate and maintain.

```
/
├── components/         # React components
│   ├── common/         # Generic, reusable UI elements (Button, Card, Modal)
│   ├── FileManager.tsx # File management view
│   ├── Settings.tsx    # Settings view
│   └── TtsGenerator.tsx  # Main TTS generation view
├── hooks/              # Custom React hooks (e.g., useRecorder)
├── lib/                # Utility functions (e.g., audioUtils)
├── services/           # API communication layer (api.ts)
├── state/              # Global state management (Zustand store)
├── App.tsx             # Main application component with routing
├── constants.ts        # Application-wide constants (e.g., API_BASE_URL)
├── index.html          # HTML entry point with importmap
├── index.tsx           # React root renderer
├── types.ts            # TypeScript type definitions
└── README.md           # This file
```
