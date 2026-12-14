import { api, state, setHandlers, json } from "./api.js";
import { $, esc, toast, alertHtml } from "./ui.js";
import dashboard from "./pages/dashboard.js";
import profile from "./pages/profile.js";
import students from "./pages/students.js";
import teachers from "./pages/teachers.js";
import rooms from "./pages/rooms.js";
import timetable from "./pages/timetable.js";
import attendance from "./pages/attendance.js";
import marks from "./pages/marks.js";
import exams from "./pages/exams.js";

const NAV = {
  admin: ["Dashboard", "My Profile", "Students", "Teachers", "Room Settings", "Timetable", "Attendance", "Marks", "Exam Room Allotment"],
  teacher: ["Dashboard", "My Profile", "My Students", "Timetable", "Attendance", "Marks", "Exam Room Allotment"],
  student: ["Dashboard", "My Profile", "My Timetable", "My Attendance", "My Marks", "Exam Room Allotment"]
};

const PAGES = {
  Dashboard: dashboard,
  "My Profile": profile,
  Students: students,
  "My Students": students,
  Teachers: teachers,
  "Room Settings": rooms,
  Timetable: timetable,
  "My Timetable": timetable,
  Attendance: attendance,
  "My Attendance": attendance,
  Marks: marks,
  "My Marks": marks,
  "Exam Room Allotment": exams
};

const VIEWS = ["login-view", "password-view", "app-view"];
let navToken = 0;

function showView(name) {
  VIEWS.forEach((v) => $(v).classList.toggle("d-none", v !== name));
  $("logout-btn").classList.toggle("d-none", name === "login-view");
}

function showLogin(message = "") {
  state.user = null;
  navToken++;
  showView("login-view");
  $("user-label").textContent = "";
  $("login-message").textContent = message;
  $("password").value = "";
}

function showPasswordChange() {
  showView("password-view");
  $("password-form").reset();
  $("password-message").textContent = "";
}

function showApp() {
  const { user } = state;
  showView("app-view");
  $("user-label").textContent = user.name;
  $("role-label").textContent = user.role;
  $("role-badge").textContent = user.role.toUpperCase();
  go("Dashboard");
}

function renderNav() {
  $("side-nav").innerHTML = NAV[state.user.role]
    .map(
      (name) =>
        `<button type="button" class="nav-link text-start border-0 bg-transparent ${state.page === name ? "active" : ""}"
          data-nav="${esc(name)}" ${state.page === name ? 'aria-current="page"' : ""}>${esc(name)}</button>`
    )
    .join("");
  $("side-nav").querySelectorAll("[data-nav]").forEach((b) => (b.onclick = () => go(b.dataset.nav)));
}

/** Each page renders into a detached element, which is attached only if the user has not navigated away meanwhile. */
async function go(name) {
  state.page = name;
  const token = ++navToken;
  $("page-title").textContent = name;
  renderNav();
  $("content-area").innerHTML = '<div class="text-secondary py-4">Loading…</div>';

  const root = document.createElement("div");
  try {
    await PAGES[name](root, { user: state.user, nav: NAV[state.user.role], go });
  } catch (err) {
    root.innerHTML = alertHtml(err.message);
  }
  if (token === navToken) $("content-area").replaceChildren(root);
}

async function login(e) {
  e.preventDefault();
  const button = $("login-btn");
  button.disabled = true;
  try {
    const d = await api("/api/auth/login", json("POST", { email: $("email").value.trim(), password: $("password").value }));
    state.user = d.user;
    $("login-message").textContent = "";
    if (d.user.mustChangePassword) showPasswordChange();
    else showApp();
  } catch (err) {
    $("login-message").textContent = err.message;
    $("login-message").className = "small mt-3 text-center text-danger";
  } finally {
    button.disabled = false;
  }
}

async function changeTemporaryPassword(e) {
  e.preventDefault();
  const form = e.target;
  const message = $("password-message");
  if ($("fp-new").value !== $("fp-confirm").value) {
    message.textContent = "The new passwords do not match.";
    return;
  }
  try {
    const d = await api("/api/auth/password", json("PUT", { currentPassword: $("fp-current").value, newPassword: $("fp-new").value }));
    state.user = d.user;
    form.reset();
    showApp();
    toast("Password updated.");
  } catch (err) {
    message.textContent = err.message;
  }
}

async function logout() {
  try {
    await api("/api/auth/logout", json("POST"));
  } catch (_err) {
    // the session may already be gone; either way we return to the login screen
  }
  showLogin("You have been signed out.");
}

async function init() {
  setHandlers({
    unauthorized: () => showLogin("Your session has expired. Please sign in again."),
    passwordChange: () => showPasswordChange()
  });
  $("login-form").onsubmit = login;
  $("password-form").onsubmit = changeTemporaryPassword;
  $("logout-btn").onclick = logout;

  try {
    const d = await api("/api/auth/me");
    state.user = d.user;
    if (d.user.mustChangePassword) showPasswordChange();
    else showApp();
  } catch (_err) {
    showLogin();
  }
}

init();
