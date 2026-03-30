require('dotenv').config();
const { Pool } = require('pg');
const express = require('express');
const cors = require('cors');

// Use DATABASE_URL from the environment for connection settings.
// Example: postgres://user:pass@host:port/dbname
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Optional: enable SSL if required by your host (e.g., Heroku/Postgres cloud)
  // ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Simple test query to verify the connection
pool
  .query('SELECT 1')
  .then(() => {
    console.log('✅ Database Connected');
  })
  .catch((err) => {
    console.error('❌ PostgreSQL connection error:', err);
  });

// Async function to save a new score
async function saveNewScore(name, score, level) {
  try {
    const query = 'INSERT INTO game_scores (player_name, score, level_reached) VALUES ($1, $2, $3)';
    await pool.query(query, [name, score, level]);
    console.log('Score saved successfully');
  } catch (err) {
    console.error('Error saving score:', err);
    throw err;
  }
}

// Async function to get the top 5 scores
async function getTopScores() {
  try {
    const query = 'SELECT player_name, score, level_reached FROM game_scores ORDER BY score DESC LIMIT 5';
    const result = await pool.query(query);
    return result.rows;
  } catch (err) {
    console.error('Error retrieving top scores:', err);
    throw err;
  }
}

const app = express();
app.use(express.json());
app.use(cors());

// GET route to return top scores as JSON
app.get('/api/scores', async (req, res) => {
  try {
    const scores = await getTopScores();
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST route to save a new score
app.post('/api/save', async (req, res) => {
  const { name, score, level } = req.body;
  if (!name || !score || !level) {
    return res.status(400).json({ error: 'Missing name, score, or level' });
  }
  try {
    await saveNewScore(name, score, level);
    res.json({ message: 'Score saved successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => {
  console.log('Server running on port 3000');
});
