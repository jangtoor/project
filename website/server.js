const express = require('express');
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = 3000;
const SECRET_KEY = 'your_jwt_secret_key';

// In-memory stores
const users = [];
const workouts = {};

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Helper functions
function generateToken(user) {
  return jwt.sign({ username: user.username }, SECRET_KEY, { expiresIn: '1h' });
}

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ message: 'No token provided' });

  const token = authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Invalid token format' });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: 'Token invalid or expired' });
    req.user = user;
    next();
  });
}

// Routes

// Register user
app.post('/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: 'Username and password are required' });

  const existingUser = users.find(u => u.username === username);
  if (existingUser) return res.status(409).json({ message: 'User already exists' });

  users.push({ username, password });
  res.status(201).json({ message: 'User registered successfully' });
});

// Login user
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: 'Username and password are required' });

  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ message: 'Invalid credentials' });

  const token = generateToken(user);
  res.json({ token });
});

// Add workout - authenticated
app.post('/workouts', authenticateToken, (req, res) => {
  const username = req.user.username;
  const { date, type, duration } = req.body;

  if (!date || !type || !duration) {
    return res.status(400).json({ message: 'Date, type, and duration are required' });
  }

  if (!workouts[username]) {
    workouts[username] = [];
  }

  workouts[username].push({ date, type, duration });
  res.status(201).json({ message: 'Workout stored successfully' });
});

// Get workouts - authenticated
app.get('/workouts', authenticateToken, (req, res) => {
  const username = req.user.username;
  res.json(workouts[username] || []);
});

// Serve static frontend files
app.use(express.static('public'));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
