import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';

// Prefer environment variable if provided, otherwise default to the backend dev port (3000)
const API_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

type User = {
  id: string;
  name: string;
  email: string;
};

type Task = {
  _id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: string;
};

type TaskEvent =
  | { type: 'created'; task: Task }
  | { type: 'updated'; task: Task }
  | { type: 'deleted'; taskId: string };

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '' });
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    dueDate: '',
  });
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    sortBy: 'createdAt',
    order: 'desc',
    search: '',
  });

  const socketRef = React.useRef<Socket | null>(null);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
  }, []);

  useEffect(() => {
    if (!token || !user) return;

    const socket = io('http://localhost:5000');
    socketRef.current = socket;

    socket.on(`tasks:update:${user.id}`, (event: TaskEvent) => {
      setTasks((prev) => {
        if (event.type === 'created') {
          const exists = prev.some((t) => t._id === event.task._id);
          return exists ? prev : [event.task, ...prev];
        }
        if (event.type === 'updated') {
          return prev.map((t) => (t._id === event.task._id ? event.task : t));
        }
        if (event.type === 'deleted') {
          return prev.filter((t) => t._id !== event.taskId);
        }
        return prev;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [token, user]);

  const authHeaders = useMemo(
    () => (token ? { Authorization: `Bearer ${token}` } : {}),
    [token]
  );

  const loadTasks = async () => {
    if (!token) return;
    try {
      setLoadingTasks(true);
      const res = await axios.get<Task[]>(`${API_URL}/tasks`, {
        headers: authHeaders,
        params: filters,
      });
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadTasks();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, filters.status, filters.priority, filters.sortBy, filters.order, filters.search]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = authMode === 'login' ? 'login' : 'register';
      const payload =
        authMode === 'login'
          ? { email: authForm.email, password: authForm.password }
          : authForm;
      const res = await axios.post<{ user: User; token: string }>(
        `${API_URL}/auth/${endpoint}`,
        payload
      );
      setUser(res.data.user);
      setToken(res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      localStorage.setItem('token', res.data.token);
    } catch (err) {
      console.error(err);
      alert('Authentication failed');
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setTasks([]);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      if (editingTaskId) {
        await axios.put(
          `${API_URL}/tasks/${editingTaskId}`,
          taskForm,
          { headers: authHeaders }
        );
      } else {
        await axios.post(`${API_URL}/tasks`, taskForm, { headers: authHeaders });
      }
      setTaskForm({
        title: '',
        description: '',
        status: 'todo',
        priority: 'medium',
        dueDate: '',
      });
      setEditingTaskId(null);
      await loadTasks();
    } catch (err) {
      console.error(err);
      alert('Failed to save task');
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task._id);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.substring(0, 10) : '',
    });
  };

  const handleDeleteTask = async (id: string) => {
    if (!token) return;
    if (!window.confirm('Delete this task?')) return;
    try {
      await axios.delete(`${API_URL}/tasks/${id}`, { headers: authHeaders });
      await loadTasks();
    } catch (err) {
      console.error(err);
      alert('Failed to delete task');
    }
  };

  if (!user) {
    return (
      <div className="app-container">
        <div className="auth-card">
          <h1>Task Manager</h1>
          <p className="subtitle">
            {authMode === 'login' ? 'Sign in to manage your tasks' : 'Create an account'}
          </p>
          <form onSubmit={handleAuthSubmit} className="auth-form">
            {authMode === 'register' && (
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  required
                />
              </div>
            )}
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="primary-btn">
              {authMode === 'login' ? 'Login' : 'Register'}
            </button>
          </form>
          <button
            className="link-btn"
            onClick={() =>
              setAuthMode((prev) => (prev === 'login' ? 'register' : 'login'))
            }
          >
            {authMode === 'login'
              ? "Don't have an account? Register"
              : 'Already have an account? Login'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div>
          <h1>Task Manager</h1>
          <p className="subtitle">Stay on top of your work in real time</p>
        </div>
        <div className="user-info">
          <span>{user.name}</span>
          <button onClick={handleLogout} className="secondary-btn">
            Logout
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="sidebar">
          <h2>{editingTaskId ? 'Edit Task' : 'New Task'}</h2>
          <form onSubmit={handleTaskSubmit} className="task-form">
            <div className="form-group">
              <label>Title</label>
              <input
                type="text"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={taskForm.description}
                onChange={(e) =>
                  setTaskForm({ ...taskForm, description: e.target.value })
                }
                rows={3}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status</label>
                <select
                  value={taskForm.status}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      status: e.target.value as Task['status'],
                    })
                  }
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      priority: e.target.value as Task['priority'],
                    })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Due Date</label>
              <input
                type="date"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
              />
            </div>
            <button type="submit" className="primary-btn">
              {editingTaskId ? 'Update Task' : 'Add Task'}
            </button>
            {editingTaskId && (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setEditingTaskId(null);
                  setTaskForm({
                    title: '',
                    description: '',
                    status: 'todo',
                    priority: 'medium',
                    dueDate: '',
                  });
                }}
              >
                Cancel edit
              </button>
            )}
          </form>

          <div className="filters">
            <h3>Filters</h3>
            <div className="form-group">
              <label>Search</label>
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search by title"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="">All</option>
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority</label>
                <select
                  value={filters.priority}
                  onChange={(e) =>
                    setFilters({ ...filters, priority: e.target.value })
                  }
                >
                  <option value="">All</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Sort By</label>
                <select
                  value={filters.sortBy}
                  onChange={(e) => setFilters({ ...filters, sortBy: e.target.value })}
                >
                  <option value="createdAt">Created</option>
                  <option value="updatedAt">Updated</option>
                  <option value="dueDate">Due Date</option>
                  <option value="priority">Priority</option>
                </select>
              </div>
              <div className="form-group">
                <label>Order</label>
                <select
                  value={filters.order}
                  onChange={(e) => setFilters({ ...filters, order: e.target.value })}
                >
                  <option value="desc">Desc</option>
                  <option value="asc">Asc</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className="content">
          <div className="content-header">
            <h2>Tasks</h2>
            {loadingTasks && <span className="badge">Loading...</span>}
          </div>
          {tasks.length === 0 ? (
            <p className="empty-state">No tasks yet. Create your first task!</p>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <article key={task._id} className={`task-card ${task.status}`}>
                  <header className="task-card-header">
                    <h3>{task.title}</h3>
                    <div className="task-tags">
                      <span className={`tag priority-${task.priority}`}>
                        {task.priority.toUpperCase()}
                      </span>
                      <span className={`tag status-${task.status}`}>
                        {task.status.replace('-', ' ')}
                      </span>
                    </div>
                  </header>
                  {task.description && (
                    <p className="task-desc">{task.description}</p>
                  )}
                  <footer className="task-card-footer">
                    <div className="task-meta">
                      {task.dueDate && (
                        <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>
                      )}
                      <span>
                        Created: {new Date(task.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="task-actions">
                      <button
                        className="secondary-btn"
                        onClick={() => handleEditTask(task)}
                      >
                        Edit
                      </button>
                      <button
                        className="danger-btn"
                        onClick={() => handleDeleteTask(task._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </footer>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

