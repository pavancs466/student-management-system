import { api, state, json } from "../api.js";
import { $, esc, fieldsHtml, readForm, toast, guard } from "../ui.js";

const PASSWORD_FIELDS = [
  { name: "currentPassword", label: "Current password", type: "password", required: true, col: "col-md-4", autocomplete: "current-password" },
  { name: "newPassword", label: "New password (8+ characters, letter and number)", type: "password", required: true, col: "col-md-4", min: 8, autocomplete: "new-password" },
  { name: "confirm", label: "Confirm new password", type: "password", required: true, col: "col-md-4", autocomplete: "new-password" }
];

export default async function profile(root) {
  const { user } = await api("/api/auth/me");
  state.user = user;

  let student = null;
  if (user.role === "student") {
    try {
      student = (await api("/api/students/me")).student;
    } catch (_err) {
      // account not linked to a student record: show the basic profile only
    }
  }

  const fields = [
    { name: "name", label: "Full name", required: true, col: "col-md-6" },
    { name: "email", label: "Email", type: "email", required: true, col: "col-md-6" },
    ...(student ? [{ name: "phone", label: "Phone", col: "col-md-6" }] : [])
  ];
  const values = { name: user.name, email: user.email, phone: student?.phone };

  root.innerHTML = `
    <div class="card panel-card mb-3"><div class="card-body p-4">
      <h2 class="h5">My profile</h2>
      <form data-role="profile" class="row g-3">${fieldsHtml(fields, values, "p")}
        ${student ? `<div class="col-12 small text-secondary">USN <b>${esc(student.usn)}</b> · ${esc(student.department)} · Semester ${student.semester} · Section ${esc(student.section || "A")}</div>` : ""}
        <div class="col-12"><button class="btn btn-primary">Update profile</button></div>
      </form></div></div>
    <div class="card panel-card"><div class="card-body p-4">
      <h2 class="h5">Change password</h2>
      <form data-role="password" class="row g-3">${fieldsHtml(PASSWORD_FIELDS, {}, "pw")}
        <div class="col-12"><button class="btn btn-outline-primary">Change password</button></div>
      </form></div></div>`;

  root.querySelector('[data-role="profile"]').onsubmit = guard(async (e) => {
    e.preventDefault();
    const d = await api("/api/auth/profile", json("PUT", readForm(e.target, fields)));
    state.user = d.user;
    $("user-label").textContent = d.user.name;
    toast("Profile updated.");
  });

  root.querySelector('[data-role="password"]').onsubmit = guard(async (e) => {
    e.preventDefault();
    const v = readForm(e.target, PASSWORD_FIELDS);
    if (v.newPassword !== v.confirm) throw new Error("The new passwords do not match.");
    await api("/api/auth/password", json("PUT", { currentPassword: v.currentPassword, newPassword: v.newPassword }));
    e.target.reset();
    toast("Password changed.");
  });
}
