# CampusLink

Smart QR Link Shortener for College.

## Tech Stack

- **Frontend:** React, Vite, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, TypeScript

## Project Structure

```text
campus-link/
├── frontend/
├── backend/
├── .gitignore
└── README.md
```

## Running the Project

### Backend

1. Navigate to the backend folder and install dependencies (if not already installed):
   ```bash
   cd backend
   npm install
   ```
2. Optional: copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Start the development server (runs on port `5000` by default):
   ```bash
   npm run dev
   ```
   To build and run the compiled JavaScript:
   ```bash
   npm run build
   npm start
   ```

### Frontend

1. Navigate to the frontend folder and install dependencies (if not already installed):
   ```bash
   cd frontend
   npm install
   ```
2. Start the Vite development server (runs on `http://localhost:5173`):
   ```bash
   npm run dev
   ```
