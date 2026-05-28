const express = require('express');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// In-memory store (swap for DynamoDB/RDS on AWS)
let tasks = [
  { id: uuidv4(), title: 'Deploy to AWS', done: false, created: Date.now() },
  { id: uuidv4(), title: 'Write Dockerfile', done: true, created: Date.now() - 60000 },
];

// Health check (used by ALB / ECS)
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// REST API
app.get('/api/tasks', (req, res) => res.json(tasks));

app.post('/api/tasks', (req, res) => {
  const { title } = req.body;
  if (!title?.trim()) return res.status(400).json({ error: 'Title required' });
  const task = { id: uuidv4(), title: title.trim(), done: false, created: Date.now() };
  tasks.unshift(task);
  res.status(201).json(task);
});

app.patch('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  if (req.body.done !== undefined) task.done = req.body.done;
  if (req.body.title) task.title = req.body.title.trim();
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  const before = tasks.length;
  tasks = tasks.filter(t => t.id !== req.params.id);
  if (tasks.length === before) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`TaskApp running on :${PORT}`));
