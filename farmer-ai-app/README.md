# Farmer AI App

This project includes:

- `frontend` - React user interface
- `backend` - Express API for crop recommendations

## How to run

Open two terminals.

### Terminal 1: backend

```powershell
cd backend
npm install
npm start
```

Backend runs at `http://localhost:5000`.

### Terminal 2: frontend

```powershell
cd frontend
npm install
npm start
```

Frontend runs at `http://localhost:3000`.

## Demo flow

1. Start backend.
2. Start frontend.
3. Open `http://localhost:3000`.
4. Fill the farm advisory form.
5. Click `Generate recommendation`.

The frontend will call the backend and show the recommendation cards on the page.
