import { useState, useEffect } from "react";
import api from "./api";
import "./App.css";

const emptyTask = {
  title: "",
  description: "",
  status: "pending"
};

function App() {
  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );

  const [user, setUser] = useState(
    localStorage.getItem("userName") || ""
  );

  const [isLogin, setIsLogin] = useState(true);

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [tasks, setTasks] = useState([]);
  const [taskForm, setTaskForm] = useState(emptyTask);
  const [editingId, setEditingId] = useState(null);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState("desc");

  const [totalPages, setTotalPages] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);

  const [selectedTask, setSelectedTask] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Handle errors
  const handleError = (err) => {
    if (err.response?.status === 401 && token) {
      logout();
      setError("Session expired. Please login again.");
      return;
    }

    setError(
      err.response?.data?.message ||
      "Something went wrong. Please try again."
    );
  };

  // Login and registration
  const handleAuth = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const endpoint = isLogin
        ? "/auth/login"
        : "/auth/register";

      const { data } = await api.post(
        endpoint,
        authForm
      );

      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.name);

      setToken(data.token);
      setUser(data.user.name);

      setAuthForm({
        name: "",
        email: "",
        password: ""
      });

      setPage(1);

    } catch (err) {
      handleError(err);
    } finally {
      setSubmitting(false);
    }
  };

  // Get all tasks
  const fetchTasks = async (signal) => {
    setLoading(true);
    setError("");

    try {
      const params = {
        page,
        limit,
        sort
      };

      if (status) {
        params.status = status;
      }

      const { data } = await api.get("/tasks", {
        params,
        signal
      });

      setTasks(data.tasks);
      setTotalPages(data.totalPages);
      setTotalRecords(data.totalRecords);

      if (page > Math.max(1, data.totalPages)) {
        setPage(Math.max(1, data.totalPages));
      }

    } catch (err) {
      if (err.code !== "ERR_CANCELED") {
        handleError(err);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    fetchTasks(controller.signal);

    return () => controller.abort();

  }, [token, page, limit, status, sort]);

  // Create and update task
  const handleTaskSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      if (editingId) {
        await api.put(
          `/tasks/${editingId}`,
          taskForm
        );

        setMessage("Task updated successfully!");
      } else {
        await api.post("/tasks", taskForm);

        setMessage("Task created successfully!");
      }

      setTaskForm(emptyTask);
      setEditingId(null);
      setSelectedTask(null);

      if (page !== 1) {
        setPage(1);
      } else {
        await fetchTasks();
      }

    } catch (err) {
      handleError(err);
    } finally {
      setSubmitting(false);
    }
  };

  // Get single task
  const viewTask = async (id) => {
    setError("");

    try {
      const { data } = await api.get(`/tasks/${id}`);

      setSelectedTask(data.task);

    } catch (err) {
      handleError(err);
    }
  };

  // Edit task
  const editTask = (task) => {
    setEditingId(task._id);

    setTaskForm({
      title: task.title,
      description: task.description || "",
      status: task.status
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  // Delete task
  const deleteTask = async (id) => {
    if (!window.confirm("Delete this task?")) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(`/tasks/${id}`);

      setMessage("Task deleted successfully!");

      if (editingId === id) {
        setEditingId(null);
        setTaskForm(emptyTask);
      }

      if (selectedTask?._id === id) {
        setSelectedTask(null);
      }

      if (tasks.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await fetchTasks();
      }

    } catch (err) {
      handleError(err);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");

    setToken("");
    setUser("");
    setTasks([]);
    setTaskForm(emptyTask);
    setEditingId(null);
    setSelectedTask(null);
    setPage(1);
    setStatus("");
    setTotalPages(0);
    setTotalRecords(0);
    setError("");
    setMessage("");
    setIsLogin(true);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString();
  };

  // Login and registration UI
  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">

          <h1>TaskFlow</h1>

          <p className="subtitle">
            Manage your tasks efficiently
          </p>

          <h2>
            {isLogin ? "Welcome Back" : "Create Account"}
          </h2>

          {error && (
            <div className="error">{error}</div>
          )}

          <form onSubmit={handleAuth}>

            {!isLogin && (
              <div className="form-group">
                <label>Full Name</label>

                <input
                  type="text"
                  placeholder="Enter your name"
                  value={authForm.name}
                  onChange={(e) =>
                    setAuthForm({
                      ...authForm,
                      name: e.target.value
                    })
                  }
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>Email Address</label>

              <input
                type="email"
                placeholder="Enter your email"
                value={authForm.email}
                onChange={(e) =>
                  setAuthForm({
                    ...authForm,
                    email: e.target.value
                  })
                }
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <input
                type="password"
                placeholder="Enter your password"
                value={authForm.password}
                minLength={isLogin ? undefined : 6}
                onChange={(e) =>
                  setAuthForm({
                    ...authForm,
                    password: e.target.value
                  })
                }
                required
              />
            </div>

            <button
              className="primary-btn full-width"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Please wait..."
                : isLogin
                  ? "Login"
                  : "Register"}
            </button>

          </form>

          <p className="switch-auth">
            {isLogin
              ? "Don't have an account?"
              : "Already have an account?"}

            <button
              className="link-btn"
              onClick={() => {
                setIsLogin(!isLogin);
                setError("");
              }}
            >
              {isLogin ? "Register" : "Login"}
            </button>
          </p>

        </div>
      </div>
    );
  }

  // Dashboard UI
  return (
    <div className="dashboard">

      <header className="navbar">
        <h1>TaskFlow</h1>

        <div className="nav-right">
          <span>Hello, {user}</span>

          <button
            className="logout-btn"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="container">

        <div className="welcome">
          <h2>Task Dashboard</h2>

          <p>
            Organize, track and manage your daily tasks.
          </p>
        </div>

        {error && (
          <div className="error">{error}</div>
        )}

        {message && (
          <div className="success">{message}</div>
        )}

        <section className="panel">

          <h2>
            {editingId ? "Edit Task" : "Create New Task"}
          </h2>

          <form onSubmit={handleTaskSubmit}>

            <div className="form-group">
              <label>Task Title</label>

              <input
                type="text"
                placeholder="Enter task title"
                value={taskForm.title}
                onChange={(e) =>
                  setTaskForm({
                    ...taskForm,
                    title: e.target.value
                  })
                }
                required
              />
            </div>

            <div className="form-group">
              <label>Description</label>

              <textarea
                placeholder="Enter task description"
                value={taskForm.description}
                onChange={(e) =>
                  setTaskForm({
                    ...taskForm,
                    description: e.target.value
                  })
                }
                rows="3"
              />
            </div>

            <div className="form-group">
              <label>Status</label>

              <select
                value={taskForm.status}
                onChange={(e) =>
                  setTaskForm({
                    ...taskForm,
                    status: e.target.value
                  })
                }
              >
                <option value="pending">
                  Pending
                </option>

                <option value="in progress">
                  In Progress
                </option>

                <option value="completed">
                  Completed
                </option>
              </select>
            </div>

            <div className="actions">

              <button
                type="submit"
                className="primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? "Saving..."
                  : editingId
                    ? "Update Task"
                    : "+ Create Task"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => {
                    setEditingId(null);
                    setTaskForm(emptyTask);
                  }}
                >
                  Cancel
                </button>
              )}

            </div>

          </form>
        </section>

        <section className="panel">

          <div className="section-header">
            <h2>My Tasks</h2>

            <span className="record-count">
              Total Tasks: {totalRecords}
            </span>
          </div>

          <div className="filters">

            <div className="form-group">
              <label>Filter by Status</label>

              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="in progress">
                  In Progress
                </option>
                <option value="completed">
                  Completed
                </option>
              </select>
            </div>

            <div className="form-group">
              <label>Sort by Date</label>

              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>

            <div className="form-group">
              <label>Page Size</label>

              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value="5">5 Tasks</option>
                <option value="10">10 Tasks</option>
                <option value="20">20 Tasks</option>
              </select>
            </div>

          </div>

          {loading ? (
            <p className="empty-state">
              Loading tasks...
            </p>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <h3>No tasks available</h3>
              <p>Create a task or change your filters.</p>
            </div>
          ) : (
            <div className="task-grid">

              {tasks.map((task) => (
                <article
                  className="task-card"
                  key={task._id}
                >

                  <div className="task-header">
                    <h3>{task.title}</h3>

                    <span
                      className={`status ${task.status.replaceAll(" ", "-")}`}
                    >
                      {task.status}
                    </span>
                  </div>

                  <p className="description">
                    {task.description || "No description"}
                  </p>

                  <div className="task-dates">
                    <p>
                      Created: {formatDate(task.createdAt)}
                    </p>

                    <p>
                      Updated: {formatDate(task.updatedAt)}
                    </p>
                  </div>

                  <div className="actions">

                    <button
                      className="view-btn"
                      onClick={() => viewTask(task._id)}
                    >
                      View
                    </button>

                    <button
                      className="edit-btn"
                      onClick={() => editTask(task)}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() => deleteTask(task._id)}
                    >
                      Delete
                    </button>

                  </div>
                </article>
              ))}

            </div>
          )}

          <div className="pagination">

            <button
              className="secondary-btn"
              disabled={page <= 1 || loading}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>

            <span>
              Page {totalPages === 0 ? 0 : page}
              {" of "}
              {totalPages}
            </span>

            <button
              className="secondary-btn"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>

          </div>

        </section>
      </main>

      {selectedTask && (
        <div className="modal-overlay">

          <div className="modal">

            <h2>Task Details</h2>

            <p>
              <strong>ID:</strong> {selectedTask._id}
            </p>

            <p>
              <strong>Title:</strong> {selectedTask.title}
            </p>

            <p>
              <strong>Description:</strong>{" "}
              {selectedTask.description || "No description"}
            </p>

            <p>
              <strong>Status:</strong> {selectedTask.status}
            </p>

            <p>
              <strong>Created:</strong>{" "}
              {formatDate(selectedTask.createdAt)}
            </p>

            <p>
              <strong>Updated:</strong>{" "}
              {formatDate(selectedTask.updatedAt)}
            </p>

            <button
              className="primary-btn"
              onClick={() => setSelectedTask(null)}
            >
              Close
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;