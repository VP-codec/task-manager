import { useEffect, useMemo, useState } from 'react';
import './App.css';

const STORAGE_CURRENT_USER = 'task-manager-current-user';
const STORAGE_TASKS_PREFIX = 'task-manager-tasks-';
const CATEGORIES = ['Work', 'Personal', 'Health', 'Learning', 'Shopping', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const FILTERS = [
  { value: 'all', label: 'Усі' },
  { value: 'active', label: 'Активні' },
  { value: 'completed', label: 'Виконані' },
];

const defaultForm = {
  title: '',
  description: '',
  category: 'Work',
  priority: 'Medium',
};

const loadCurrentUser = () => {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(STORAGE_CURRENT_USER) || '';
};

const saveCurrentUser = (username) => {
  if (typeof window === 'undefined') return;
  if (!username) {
    window.localStorage.removeItem(STORAGE_CURRENT_USER);
  } else {
    window.localStorage.setItem(STORAGE_CURRENT_USER, username);
  }
};

const loadTasks = (username) => {
  if (typeof window === 'undefined' || !username) return [];
  try {
    const raw = window.localStorage.getItem(`${STORAGE_TASKS_PREFIX}${username}`);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    return [];
  }
};

const saveTasks = (username, tasks) => {
  if (typeof window === 'undefined' || !username) return;
  window.localStorage.setItem(`${STORAGE_TASKS_PREFIX}${username}`, JSON.stringify(tasks));
};

function App() {
  const [user, setUser] = useState(() => loadCurrentUser());
  const [usernameInput, setUsernameInput] = useState('');
  const [tasks, setTasks] = useState(() => (loadCurrentUser() ? loadTasks(loadCurrentUser()) : []));
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (user) {
      saveCurrentUser(user);
      saveTasks(user, tasks);
    }
  }, [user, tasks]);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(''), 2500);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (filter === 'active' && task.completed) return false;
      if (filter === 'completed' && !task.completed) return false;
      if (categoryFilter !== 'all' && task.category !== categoryFilter) return false;
      return true;
    });
  }, [tasks, filter, categoryFilter]);

  const activeCount = tasks.filter((task) => !task.completed).length;
  const completedCount = tasks.filter((task) => task.completed).length;

  const handleLogin = (event) => {
    event.preventDefault();
    const name = usernameInput.trim();
    if (!name) {
      setToast('Введіть імʼя користувача.');
      return;
    }
    setUser(name);
    setTasks(loadTasks(name));
    setUsernameInput('');
    setToast(`Привіт, ${name}! Завантажено ваші задачі.`);
  };

  const handleLogout = () => {
    setUser('');
    setTasks([]);
    setEditingId(null);
    setForm(defaultForm);
    saveCurrentUser('');
    setToast('Ви вийшли.');
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setToast('Задача повинна мати назву.');
      return;
    }
    if (editingId) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingId
            ? { ...task, title: form.title.trim(), description: form.description.trim(), category: form.category, priority: form.priority }
            : task,
        ),
      );
      setToast('Задачу оновлено.');
    } else {
      setTasks((current) => [
        {
          id: Date.now(),
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          priority: form.priority,
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
      setToast('Задачу додано.');
    }
    setForm(defaultForm);
    setEditingId(null);
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      category: task.category,
      priority: task.priority,
    });
  };

  const handleDelete = (taskId) => {
    setTasks((current) => current.filter((task) => task.id !== taskId));
    if (editingId === taskId) {
      setEditingId(null);
      setForm(defaultForm);
    }
    setToast('Задачу видалено.');
  };

  const toggleComplete = (taskId) => {
    setTasks((current) =>
      current.map((task) => (task.id === taskId ? { ...task, completed: !task.completed } : task)),
    );
  };

  return (
    <div className="app-shell">
      <div className="app-container">
        <header className="app-header">
          <div>
            <h1>Менеджер задач</h1>
            <p>Трекер для задач із категоріями, пріоритетами та фільтрами.</p>
          </div>
          {user ? (
            <div className="user-panel">
              <span>Користувач: <strong>{user}</strong></span>
              <button className="ghost-button" type="button" onClick={handleLogout}>
                Вийти
              </button>
            </div>
          ) : null}
        </header>

        {toast && <div className="toast">{toast}</div>}

        {!user ? (
          <section className="auth-card">
            <h2>Авторизація</h2>
            <p>Введіть імʼя, щоб зберегти свої задачі локально.</p>
            <form className="login-form" onSubmit={handleLogin}>
              <label>
                Імʼя
                <input
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  placeholder="Введіть імʼя"
                />
              </label>
              <button type="submit">Увійти</button>
            </form>
            <p className="hint">Авторизація тут створена як локальний профіль на вашому компʼютері.</p>
          </section>
        ) : (
          <>
            <section className="summary-card">
              <div>
                <strong>{tasks.length}</strong> задач загалом
              </div>
              <div>
                <strong>{activeCount}</strong> активні
              </div>
              <div>
                <strong>{completedCount}</strong> виконані
              </div>
            </section>

            <main className="grid-columns">
              <section className="edit-card">
                <h2>{editingId ? 'Редагувати задачу' : 'Нова задача'}</h2>
                <form className="task-form" onSubmit={handleSubmit}>
                  <label>
                    Назва
                    <input
                      name="title"
                      value={form.title}
                      onChange={handleFormChange}
                      placeholder="Що потрібно зробити?"
                    />
                  </label>

                  <label>
                    Опис
                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleFormChange}
                      placeholder="Додаткові деталі (необовʼязково)"
                      rows={4}
                    />
                  </label>

                  <div className="form-row">
                    <label>
                      Категорія
                      <select name="category" value={form.category} onChange={handleFormChange}>
                        {CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Пріоритет
                      <select name="priority" value={form.priority} onChange={handleFormChange}>
                        {PRIORITIES.map((priority) => (
                          <option key={priority} value={priority}>
                            {priority}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="form-actions">
                    <button type="submit">{editingId ? 'Зберегти' : 'Додати задачу'}</button>
                    {editingId ? (
                      <button type="button" className="ghost-button" onClick={() => {
                        setEditingId(null);
                        setForm(defaultForm);
                      }}>
                        Скасувати
                      </button>
                    ) : null}
                  </div>
                </form>
              </section>

              <section className="task-list-card">
                <div className="task-list-header">
                  <div>
                    <h2>Список задач</h2>
                    <p>Фільтруйте задачі за станом та категорією.</p>
                  </div>
                  <div className="filters-row">
                    <label>
                      Статус
                      <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                        {FILTERS.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Категорія
                      <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                        <option value="all">Усі</option>
                        {CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="task-list">
                  {filteredTasks.length === 0 ? (
                    <div className="empty-state">Немає задач для відображення.</div>
                  ) : (
                    filteredTasks.map((task) => (
                      <article key={task.id} className={`task-card ${task.completed ? 'completed' : ''}`}>
                        <div className="task-card-main">
                          <button className="checkbox" type="button" onClick={() => toggleComplete(task.id)}>
                            {task.completed ? '✓' : ''}
                          </button>
                          <div>
                            <div className="task-title-row">
                              <h3>{task.title}</h3>
                              <span className={`priority-chip priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                            </div>
                            <p>{task.description || 'Немає опису'}</p>
                          </div>
                        </div>
                        <div className="task-card-meta">
                          <span className="category-chip">{task.category}</span>
                          <div className="task-actions">
                            <button type="button" onClick={() => startEdit(task)}>Редагувати</button>
                            <button type="button" className="ghost-button" onClick={() => handleDelete(task.id)}>
                              Видалити
                            </button>
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </section>
            </main>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
