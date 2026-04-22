require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDatabase = require('./config/db');
const { initializeMarketplaceData } = require('./data/marketplace');

const predictRoute = require('./route/predict');
const storeRoute = require('./route/store');

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (request, response) => {
  response.json({
    name: 'Farmer AI backend',
    status: 'ok',
    message: 'Backend is running. Use POST /api/predict for recommendations.',
  });
});

app.use('/api', predictRoute);
app.use('/api', storeRoute);

const port = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();
    await initializeMarketplaceData();

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
