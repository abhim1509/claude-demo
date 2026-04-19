'use strict';

require('dotenv').config();

const express = require('express');
const itemRoutes = require('./routes/item.routes');
const errorHandler = require('./middleware/errorHandler');
const { generalLimiter } = require('./middleware/rateLimiter');
const { connectDB } = require('./utils/db');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/items', generalLimiter, itemRoutes);
app.use(errorHandler);

(async () => {
  await connectDB();
  app.listen(PORT, () => logger.info(`Server listening on port ${PORT}`));
})();
