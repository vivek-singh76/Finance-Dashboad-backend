const state = {
  activeUserId: "1",
  baseUrl: window.location.origin,
  currentUser: null
};

const elements = {
  userSelect: document.getElementById("userSelect"),
  refreshAllButton: document.getElementById("refreshAllButton"),
  loadSummaryButton: document.getElementById("loadSummaryButton"),
  loadRecordsButton: document.getElementById("loadRecordsButton"),
  loadUsersButton: document.getElementById("loadUsersButton"),
  clearLogButton: document.getElementById("clearLogButton"),
  summaryFilterForm: document.getElementById("summaryFilterForm"),
  recordFilterForm: document.getElementById("recordFilterForm"),
  createRecordForm: document.getElementById("createRecordForm"),
  createUserForm: document.getElementById("createUserForm"),
  createRecordButton: document.getElementById("createRecordButton"),
  createUserButton: document.getElementById("createUserButton"),
  adminLoginForm: document.getElementById("adminLoginForm"),
  adminLoginButton: document.getElementById("adminLoginButton"),
  loginStatus: document.getElementById("loginStatus"),
  roleBadge: document.getElementById("roleBadge"),
  dashboardStateTitle: document.getElementById("dashboardStateTitle"),
  dashboardStateCopy: document.getElementById("dashboardStateCopy"),
  adminActionHint: document.getElementById("adminActionHint"),
  adminDashboardPanel: document.getElementById("adminDashboardPanel"),
  globalStatus: document.getElementById("globalStatus"),
  createRecordStatus: document.getElementById("createRecordStatus"),
  createUserStatus: document.getElementById("createUserStatus"),
  usersPanelStatus: document.getElementById("usersPanelStatus"),
  identityName: document.getElementById("identityName"),
  identityMeta: document.getElementById("identityMeta"),
  healthDot: document.getElementById("healthDot"),
  healthLabel: document.getElementById("healthLabel"),
  baseUrlLabel: document.getElementById("baseUrlLabel"),
  incomeValue: document.getElementById("incomeValue"),
  expenseValue: document.getElementById("expenseValue"),
  balanceValue: document.getElementById("balanceValue"),
  categoryTotals: document.getElementById("categoryTotals"),
  recentActivity: document.getElementById("recentActivity"),
  monthlyTrends: document.getElementById("monthlyTrends"),
  weeklyTrends: document.getElementById("weeklyTrends"),
  recordsTable: document.getElementById("recordsTable"),
  recordsMeta: document.getElementById("recordsMeta"),
  usersTable: document.getElementById("usersTable"),
  apiLog: document.getElementById("apiLog")
};

elements.baseUrlLabel.textContent = state.baseUrl;

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(Number(value || 0));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function logApi(title, payload, isError = false) {
  const timestamp = new Date().toLocaleTimeString();
  const section = `[${timestamp}] ${title}\n${JSON.stringify(payload, null, 2)}\n\n`;
  elements.apiLog.textContent = section + elements.apiLog.textContent;
  elements.apiLog.classList.toggle("error", isError);
}

function setStatus(message, tone = "muted") {
  elements.globalStatus.className = tone;
  elements.globalStatus.textContent = message;
}

function setInlineStatus(element, message, tone = "muted") {
  element.className = tone;
  element.textContent = message;
}

function setButtonBusy(button, loadingLabel, busy) {
  if (!button.dataset.defaultLabel) {
    button.dataset.defaultLabel = button.textContent;
  }

  button.disabled = busy || button.dataset.forceDisabled === "true";
  button.textContent = busy ? loadingLabel : button.dataset.defaultLabel;
}

function forceDisable(button, disabled) {
  button.dataset.forceDisabled = disabled ? "true" : "false";
  button.disabled = disabled;
}

function isAdmin() {
  return Boolean(state.currentUser && state.currentUser.role === "admin");
}

function updateDashboardMode() {
  const role = state.currentUser ? state.currentUser.role : "viewer";
  const label = `${role.charAt(0).toUpperCase()}${role.slice(1)} mode`;
  const adminMode = role === "admin";

  elements.roleBadge.textContent = label;

  if (adminMode) {
    elements.dashboardStateTitle.textContent = "Admin dashboard unlocked";
    elements.dashboardStateCopy.textContent = "All buttons are active, including record creation and user management.";
    elements.adminActionHint.classList.add("hidden");
    elements.adminDashboardPanel.classList.remove("locked-panel");
    elements.usersPanelStatus.textContent = "Admin access confirmed. Load users or create new ones below.";
  } else {
    elements.dashboardStateTitle.textContent = "Limited dashboard access";
    elements.dashboardStateCopy.textContent = "Summary and record viewing remain available based on your current role. Admin actions stay locked.";
    elements.adminActionHint.classList.remove("hidden");
    elements.adminDashboardPanel.classList.add("locked-panel");
    elements.usersPanelStatus.textContent = "Admin login is required before this panel can be used.";
  }

  forceDisable(elements.createRecordButton, !adminMode);
  forceDisable(elements.createUserButton, !adminMode);
}

async function apiFetch(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-user-id": state.activeUserId,
      ...(options.headers || {})
    }
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();
  logApi(`${options.method || "GET"} ${path} -> ${response.status}`, payload, !response.ok);

  if (!response.ok) {
    const message = payload && payload.error ? payload.error : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

async function checkHealth() {
  try {
    const response = await fetch("/health");
    const payload = await response.json();
    elements.healthDot.className = "status-dot live";
    elements.healthLabel.textContent = payload.status === "ok" ? "Server is live" : "Unexpected health response";
  } catch (error) {
    elements.healthDot.className = "status-dot error";
    elements.healthLabel.textContent = "Server check failed";
    logApi("GET /health", { error: error.message }, true);
  }
}

async function adminLogin(email, password) {
  const response = await fetch("/auth/admin-login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ email, password })
  });

  const payload = await response.json();
  logApi("POST /auth/admin-login", payload, !response.ok);

  if (!response.ok) {
    throw new Error(payload.error || "Admin login failed.");
  }

  return payload;
}

async function loadIdentity() {
  try {
    const payload = await apiFetch("/me");
    const user = payload.data;
    state.currentUser = user;
    elements.identityName.textContent = user.name;
    elements.identityMeta.textContent = `${user.email} | ${user.role} | ${user.status}`;
  } catch (error) {
    state.currentUser = null;
    elements.identityName.textContent = "Unavailable";
    elements.identityMeta.textContent = error.message;
  }

  updateDashboardMode();
}

function renderSimpleList(container, items, renderer, emptyMessage) {
  if (!items || items.length === 0) {
    container.innerHTML = `<p class="muted">${escapeHtml(emptyMessage)}</p>`;
    return;
  }

  container.innerHTML = items.map(renderer).join("");
}

async function loadSummary() {
  try {
    const params = new URLSearchParams(new FormData(elements.summaryFilterForm));
    const query = params.toString() ? `?${params.toString()}` : "";
    const payload = await apiFetch(`/dashboard/summary${query}`);
    const summary = payload.data;

    elements.incomeValue.textContent = money(summary.totals.income);
    elements.expenseValue.textContent = money(summary.totals.expenses);
    elements.balanceValue.textContent = money(summary.totals.netBalance);

    renderSimpleList(
      elements.categoryTotals,
      summary.categoryTotals,
      (item) => `
        <div class="list-item">
          <strong>${escapeHtml(item.category)}</strong>
          <span class="list-meta">${escapeHtml(item.type)} | ${money(item.total)}</span>
        </div>
      `,
      "No category totals available for the selected range."
    );

    renderSimpleList(
      elements.recentActivity,
      summary.recentActivity,
      (item) => `
        <div class="list-item">
          <strong>${escapeHtml(item.category)} | ${money(item.amount)}</strong>
          <span class="list-meta">${escapeHtml(item.type)} | ${escapeHtml(item.recordDate)}${item.notes ? ` | ${escapeHtml(item.notes)}` : ""}</span>
        </div>
      `,
      "No recent activity available."
    );

    renderSimpleList(
      elements.monthlyTrends,
      summary.monthlyTrends,
      (item) => `
        <div class="list-item">
          <strong>${escapeHtml(item.period)}</strong>
          <span class="list-meta">Income ${money(item.income)} | Expense ${money(item.expenses)} | Net ${money(item.netBalance)}</span>
        </div>
      `,
      "No monthly trend data."
    );

    renderSimpleList(
      elements.weeklyTrends,
      summary.weeklyTrends,
      (item) => `
        <div class="list-item">
          <strong>${escapeHtml(item.period)}</strong>
          <span class="list-meta">Income ${money(item.income)} | Expense ${money(item.expenses)} | Net ${money(item.netBalance)}</span>
        </div>
      `,
      "No weekly trend data."
    );

    setStatus("Summary loaded successfully.", "success");
  } catch (error) {
    elements.categoryTotals.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    elements.recentActivity.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    elements.monthlyTrends.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    elements.weeklyTrends.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    setStatus(`Summary action failed: ${error.message}`, "error");
  }
}

async function loadRecords() {
  try {
    const params = new URLSearchParams(new FormData(elements.recordFilterForm));
    const payload = await apiFetch(`/records?${params.toString()}`);
    const { data, pagination } = payload;

    if (!data.length) {
      elements.recordsTable.innerHTML = `<p class="muted">No records matched the current filters.</p>`;
    } else {
      const rows = data
        .map(
          (record) => `
            <div class="table-row">
              <span>${record.id}</span>
              <span>${escapeHtml(record.recordDate)}</span>
              <span>${escapeHtml(record.type)}</span>
              <span>${escapeHtml(record.category)}</span>
              <span>${money(record.amount)}</span>
              <span>${escapeHtml(record.notes || "-")}</span>
            </div>
          `
        )
        .join("");

      elements.recordsTable.innerHTML = `
        <div class="table-header">
          <span>ID</span>
          <span>Date</span>
          <span>Type</span>
          <span>Category</span>
          <span>Amount</span>
          <span>Notes</span>
        </div>
        ${rows}
      `;
    }

    elements.recordsMeta.textContent = `Page ${pagination.page} of ${pagination.totalPages} | ${pagination.total} total records`;
    setStatus("Records loaded successfully.", "success");
  } catch (error) {
    elements.recordsTable.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    elements.recordsMeta.textContent = "Records could not be loaded for the active user.";
    setStatus(`Record load failed: ${error.message}`, "error");
  }
}

async function loadUsers() {
  try {
    const payload = await apiFetch("/users");
    const users = payload.data;

    if (!users.length) {
      elements.usersTable.innerHTML = `<p class="muted">No users found.</p>`;
      setStatus("No users were returned.", "muted");
      return;
    }

    const rows = users
      .map(
        (user) => `
          <div class="table-row">
            <span>${user.id}</span>
            <span>${escapeHtml(user.name)}</span>
            <span>${escapeHtml(user.email)}</span>
            <span>${escapeHtml(user.role)}</span>
            <span>${escapeHtml(user.status)}</span>
            <span>${escapeHtml(new Date(user.createdAt).toLocaleDateString())}</span>
          </div>
        `
      )
      .join("");

    elements.usersTable.innerHTML = `
      <div class="table-header">
        <span>ID</span>
        <span>Name</span>
        <span>Email</span>
        <span>Role</span>
        <span>Status</span>
        <span>Created</span>
      </div>
      ${rows}
    `;
    setStatus("Users loaded successfully.", "success");
  } catch (error) {
    elements.usersTable.innerHTML = `<p class="error">${escapeHtml(error.message)}</p>`;
    setStatus(`User load failed: ${error.message}`, "error");
  }
}

async function handleCreateRecord(event) {
  event.preventDefault();

  if (!isAdmin()) {
    setInlineStatus(elements.createRecordStatus, "Login as admin to create records.", "error");
    setStatus("Create record is locked until admin login.", "error");
    return;
  }

  const formData = new FormData(event.currentTarget);
  const body = {
    amount: Number(formData.get("amount")),
    type: formData.get("type"),
    category: formData.get("category"),
    recordDate: formData.get("recordDate"),
    notes: formData.get("notes")
  };

  try {
    setButtonBusy(elements.createRecordButton, "Creating...", true);
    await apiFetch("/records", {
      method: "POST",
      body: JSON.stringify(body)
    });
    event.currentTarget.reset();
    setInlineStatus(elements.createRecordStatus, "Record created successfully.", "success");
    await loadSummary();
    await loadRecords();
  } catch (error) {
    setInlineStatus(elements.createRecordStatus, error.message, "error");
    setStatus(`Create record failed: ${error.message}`, "error");
  } finally {
    setButtonBusy(elements.createRecordButton, "Creating...", false);
  }
}

async function handleCreateUser(event) {
  event.preventDefault();

  if (!isAdmin()) {
    setInlineStatus(elements.createUserStatus, "Login as admin to create users.", "error");
    setStatus("Create user is locked until admin login.", "error");
    return;
  }

  const formData = new FormData(event.currentTarget);
  const body = Object.fromEntries(formData.entries());

  try {
    setButtonBusy(elements.createUserButton, "Creating...", true);
    await apiFetch("/users", {
      method: "POST",
      body: JSON.stringify(body)
    });
    event.currentTarget.reset();
    setInlineStatus(elements.createUserStatus, "User created successfully.", "success");
    await loadUsers();
  } catch (error) {
    setInlineStatus(elements.createUserStatus, error.message, "error");
    setStatus(`Create user failed: ${error.message}`, "error");
  } finally {
    setButtonBusy(elements.createUserButton, "Creating...", false);
  }
}

async function handleAdminLogin(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");

  setButtonBusy(elements.adminLoginButton, "Signing in...", true);
  setInlineStatus(elements.loginStatus, "Signing in as admin...", "muted");
  setStatus("Admin login started.", "muted");

  try {
    const payload = await adminLogin(email, password);
    state.activeUserId = payload.data.userId;
    state.currentUser = payload.data.user;
    elements.userSelect.value = payload.data.userId;
    setInlineStatus(elements.loginStatus, `Logged in as ${payload.data.user.name}.`, "success");
    updateDashboardMode();
    await refreshAll();
    elements.adminDashboardPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    setStatus("Admin login successful. Admin dashboard unlocked.", "success");
  } catch (error) {
    setInlineStatus(elements.loginStatus, error.message, "error");
    setStatus(`Admin login failed: ${error.message}`, "error");
  } finally {
    setButtonBusy(elements.adminLoginButton, "Signing in...", false);
  }
}

async function refreshAll() {
  setButtonBusy(elements.refreshAllButton, "Refreshing...", true);
  await loadIdentity();
  await loadSummary();
  await loadRecords();
  await loadUsers();
  setButtonBusy(elements.refreshAllButton, "Refreshing...", false);
}

elements.userSelect.addEventListener("change", async (event) => {
  state.activeUserId = event.target.value;
  setInlineStatus(elements.loginStatus, `Switched session to user ${state.activeUserId}.`, "muted");
  await refreshAll();
});

elements.refreshAllButton.addEventListener("click", refreshAll);
elements.loadSummaryButton.addEventListener("click", async () => {
  setButtonBusy(elements.loadSummaryButton, "Loading...", true);
  await loadSummary();
  setButtonBusy(elements.loadSummaryButton, "Loading...", false);
});
elements.loadRecordsButton.addEventListener("click", async () => {
  setButtonBusy(elements.loadRecordsButton, "Loading...", true);
  await loadRecords();
  setButtonBusy(elements.loadRecordsButton, "Loading...", false);
});
elements.loadUsersButton.addEventListener("click", async () => {
  setButtonBusy(elements.loadUsersButton, "Loading...", true);
  await loadUsers();
  setButtonBusy(elements.loadUsersButton, "Loading...", false);
});
elements.clearLogButton.addEventListener("click", () => {
  elements.apiLog.textContent = "";
  elements.apiLog.classList.remove("error");
  setStatus("API log cleared.", "success");
});
elements.summaryFilterForm.addEventListener("change", loadSummary);
elements.recordFilterForm.addEventListener("change", loadRecords);
elements.createRecordForm.addEventListener("submit", handleCreateRecord);
elements.createUserForm.addEventListener("submit", handleCreateUser);
elements.adminLoginForm.addEventListener("submit", handleAdminLogin);

checkHealth();
updateDashboardMode();
refreshAll();
