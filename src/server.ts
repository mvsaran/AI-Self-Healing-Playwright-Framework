import express from 'express';
import { HealingDatabase } from './storage/database';
import path from 'path';
import { logger } from './utils/logger';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, '../reports')));

app.get('/api/history', async (req, res) => {
  try {
    const history = await HealingDatabase.getHealingHistory();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

app.get('/report', (req, res) => {
  res.sendFile(path.join(__dirname, '../reports/healing-report.html'));
});

app.listen(PORT, () => {
  logger.info(`Dashboard server running at http://localhost:${PORT}`);
});
