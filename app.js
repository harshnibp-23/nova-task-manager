
const STORAGE_KEY = "HARSH_tasks_v1";

let tasks = loadTasks();
let filter = "all";
let editingId = null;

const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const priority = document.getElementById("priority");
const submitButton = document.getElementById("submit-btn");
const list = document.getElementById("task-list");
const emptyState = document.getElementById("empty-state");
const toast = document.getElementById("toast");

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!Array.isArray(saved)) return [];

    return saved.filter(task =>
      task &&
      Number.isSafeInteger(task.id) &&
      typeof task.text === "string" &&
      typeof task.done === "boolean" &&
      ["high", "medium", "low"].includes(task.priority)
    );
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    showToast("Unable to save. Check browser storage.");
    return false;
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function render() {
  list.replaceChildren();

  const visibleTasks = tasks.filter(task => {
    if (filter === "active") return !task.done;
    if (filter === "done") return task.done;
    return true;
  });

  visibleTasks.forEach(task => {
    const item = document.createElement("li");
    item.className = `task-item ${task.done ? "done" : ""}`;
    item.dataset.id = task.id;

    const check = document.createElement("button");
    check.className = "check-button";
    check.dataset.action = "toggle";
    check.textContent = task.done ? "✓" : "";
    check.setAttribute(
      "aria-label",
      task.done ? "Mark incomplete" : "Mark completed"
    );

    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.text;

    const tag = document.createElement("span");
    tag.className = `priority ${task.priority}`;
    tag.textContent = task.priority;

    const edit = document.createElement("button");
    edit.className = "edit-button";
    edit.dataset.action = "edit";
    edit.textContent = "✎";
    edit.setAttribute("aria-label", "Edit task");

    const del = document.createElement("button");
    del.className = "delete-button";
    del.dataset.action = "delete";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Delete task");

    item.append(check, name, tag, edit, del);
    list.append(item);
  });

  emptyState.hidden = visibleTasks.length > 0;

  updateStats();

  document.querySelectorAll("[data-filter]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.filter === filter
    );
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.filter === filter
    );
  });
}

function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.done).length;
  const active = total - completed;
  const percentage = total
    ? Math.round(completed / total * 100)
    : 0;

  document.getElementById("total-count").textContent = total;
  document.getElementById("active-count").textContent = active;
  document.getElementById("done-count").textContent = completed;
  document.getElementById("all-count").textContent = total;
  document.getElementById("task-total").textContent = `${total} TASKS`;

  document.getElementById("remaining").textContent = active;
  document.getElementById("finished").textContent = completed;
  document.getElementById("percentage").textContent = `${percentage}%`;

  document.getElementById("progress-circle").style.background =
    `conic-gradient(#a78bfa ${percentage}%, #e879f9 ${percentage}%, #28253e ${percentage}%)`;

  const message =
    total === 0 ? "Your journey starts with one task." :
    percentage === 100 ? "Amazing! You completed everything!" :
    percentage >= 50 ? "You're doing great. Keep going!" :
    "Every small step moves you forward.";

  document.getElementById("progress-message").textContent = message;
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) {
    showToast("Please enter a task.");
    return;
  }

  if (editingId !== null) {
    tasks = tasks.map(task =>
      task.id === editingId
        ? { ...task, text, priority: priority.value }
        : task
    );

    editingId = null;
    submitButton.textContent = "＋ Add";
    showToast("Task updated successfully!");
  } else {
    tasks.unshift({
      id: Date.now(),
      text,
      priority: priority.value,
      done: false
    });

    showToast("New task added!");
  }

  input.value = "";
  priority.value = "medium";

  saveTasks();
  render();
});

list.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");

  if (!button) return;

  const item = button.closest(".task-item");
  if (!item) return;

  const id = Number(item.dataset.id);
  const action = button.dataset.action;

  if (action === "toggle") {
    tasks = tasks.map(task =>
      task.id === id ? { ...task, done: !task.done } : task
    );

    showToast("Task status updated!");
  }

  if (action === "delete") {
    tasks = tasks.filter(task => task.id !== id);

    if (editingId === id) {
      editingId = null;
      input.value = "";
      submitButton.textContent = "＋ Add";
    }

    showToast("Task deleted!");
  }

  if (action === "edit") {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    editingId = id;
    input.value = task.text;
    priority.value = task.priority;
    submitButton.textContent = "Save Edit";
    input.focus();

    return;
  }

  saveTasks();
  render();
});

// Filters
document.querySelectorAll("[data-filter]").forEach(button => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    render();
  });
});

// Clear completed tasks
document.getElementById("clear-done").addEventListener("click", () => {
  tasks = tasks.filter(task => !task.done);

  editingId = null;
  input.value = "";
  submitButton.textContent = "＋ Add";

  saveTasks();
  render();
  showToast("Completed tasks cleared!");
});

// Enter key is supported by the form automatically.
input.addEventListener("keydown", event => {
  if (event.key === "Escape" && editingId !== null) {
    editingId = null;
    input.value = "";
    submitButton.textContent = "＋ Add";
    priority.value = "medium";
  }
});

// Live date
const now = new Date();

document.getElementById("current-date").textContent =
  now.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });

const hour = now.getHours();

document.getElementById("greeting").textContent =
  hour < 12 ? "Good morning." :
  hour < 17 ? "Good afternoon." :
  "Good evening.";

// Custom cursor glow for mouse devices
const glow = document.getElementById("cursor-glow");

document.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse") return;

  glow.style.left = `${event.clientX}px`;
  glow.style.top = `${event.clientY}px`;
});

// First render
render();
