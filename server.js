const express = require('express');
const path = require('path');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory storage (biến thành DB nếu muốn mở rộng sau này)
let agents = [
  { id: 1, name: 'dieu_phoi', role: 'Chief Coordinator', type: 'coordinator', status: 'idle', currentTask: null, lastSeen: null, avatar: '🧭' },
  { id: 2, name: 'researcher', role: 'Trend Researcher', type: 'researcher', status: 'idle', currentTask: null, lastSeen: null, avatar: '🔍' },
  { id: 3, name: 'scriptwriter', role: 'Scriptwriter', type: 'writer', status: 'idle', currentTask: null, lastSeen: null, avatar: '✍️' },
  { id: 4, name: 'editor', role: 'Video Editor', type: 'editor', status: 'idle', currentTask: null, lastSeen: null, avatar: '🎬' },
  { id: 5, name: 'analyst', role: 'Channel Analyst', type: 'analyst', status: 'idle', currentTask: null, lastSeen: null, avatar: '📊' }
];

let tasks = [
  { id: 1, title: 'Nghiên cứu xu hướng AI tools 2026', agentId: 2, status: 'completed', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 2, title: 'Viết kịch bản video AI tools', agentId: 3, status: 'pending', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 3, title: 'Kế hoạch dựng video AI tools', agentId: 4, status: 'pending', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: 4, title: 'Phân tích hiệu quả kênh tuần này', agentId: 5, status: 'pending', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
];

let history = [];

// --- Agents API ---
app.get('/api/agents', (req, res) => {
  res.json(agents);
});

app.get('/api/agents/:id', (req, res) => {
  const agent = agents.find(a => a.id === parseInt(req.params.id));
  if (!agent) return res.status(404).json({ error: 'Không tìm thấy agent' });
  res.json(agent);
});

app.post('/api/agents/:id/assign', (req, res) => {
  const agent = agents.find(a => a.id === parseInt(req.params.id));
  if (!agent) return res.status(404).json({ error: 'Không tìm thấy agent' });
  const { taskId } = req.body;
  const task = tasks.find(t => t.id === taskId);
  if (!task) return res.status(404).json({ error: 'Không tìm thấy tác vụ' });

  agent.status = 'working';
  agent.currentTask = taskId;
  agent.lastSeen = new Date().toISOString();

  task.agentId = agent.id;
  task.status = 'in_progress';
  task.updatedAt = new Date().toISOString();

  history.push({
    agentId: agent.id,
    action: 'assigned',
    taskId,
    timestamp: new Date().toISOString(),
    details: `Giao "${task.title}" cho ${agent.name}`
  });

  res.json({ agent, task });
});

app.post('/api/agents/:id/complete', (req, res) => {
  const agent = agents.find(a => a.id === parseInt(req.params.id));
  if (!agent) return res.status(404).json({ error: 'Không tìm thấy agent' });
  const { taskId, result } = req.body;

  agent.status = 'idle';
  agent.currentTask = null;
  agent.lastSeen = new Date().toISOString();

  const task = tasks.find(t => t.id === taskId);
  if (task) {
    task.status = 'completed';
    task.result = result;
    task.updatedAt = new Date().toISOString();
  }

  history.push({
    agentId: agent.id,
    action: 'completed',
    taskId,
    timestamp: new Date().toISOString(),
    details: `${agent.name} đã hoàn thành tác vụ ${taskId}`
  });

  res.json({ agent, task });
});

// --- Tasks API ---
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

app.post('/api/tasks', (req, res) => {
  const { title, agentId, status = 'pending' } = req.body;
  const newTask = {
    id: tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1,
    title,
    agentId: agentId || null,
    status,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  tasks.push(newTask);
  res.status(201).json(newTask);
});

app.patch('/api/tasks/:id', (req, res) => {
  const task = tasks.find(t => t.id === parseInt(req.params.id));
  if (!task) return res.status(404).json({ error: 'Không tìm thấy tác vụ' });
  Object.assign(task, req.body, { updatedAt: new Date().toISOString() });
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  tasks = tasks.filter(t => t.id !== parseInt(req.params.id));
  res.json({ success: true });
});

// --- History / Activity Feed ---
app.get('/api/history', (req, res) => {
  res.json(history.slice(-50));
});

// --- Dashboard summary ---
app.get('/office', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'office.html'));
});

app.get('/api/dashboard', (req, res) => {
  const totalAgents = agents.length;
  const workingAgents = agents.filter(a => a.status === 'working').length;
  const pendingTasks = tasks.filter(t => t.status === 'pending').length;
  const completedTasks = tasks.filter(t => t.status === 'completed').length;
  res.json({ totalAgents, workingAgents, pendingTasks, completedTasks });
});

app.listen(PORT, () => {
  console.log(`🚀 Agent Dashboard chạy tại http://localhost:${PORT}`);
});
