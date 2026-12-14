import { api, qs, json } from "../api.js";
import { esc, fieldsHtml, readForm, openFormModal, guard, toast, alertHtml, emptyHtml, pagerHtml, bindPager, loginBoxHtml } from "../ui.js";

const FIELDS = [
  { name: "name", label: "Name", required: true, col: "col-md-3" },
  { name: "usn", label: "USN", required: true, col: "col-md-2" },
  { name: "email", label: "Email", type: "email", required: true, col: "col-md-3" },
  { name: "department", label: "Department", required: true, col: "col-md-2" },
  { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true, col: "col-md-2" },
  { name: "section", label: "Section", col: "col-md-2" },
  { name: "age", label: "Age", type: "number", min: 15, max: 100, col: "col-md-2" },
  { name: "phone", label: "Phone", col: "col-md-3" }
];

export default async function students(root, { user }) {
  const admin = user.role === "admin";
  const query = { page: 1, q: "", department: "", semester: "" };
  let rows = [];

  root.innerHTML = `<div class="card panel-card"><div class="card-body">
    <h2 class="h5">${admin ? "Student directory" : "My students"}</h2>
    ${admin ? `<form data-role="create" class="row g-2 mb-3 align-items-end">${fieldsHtml(FIELDS, {}, "s")}
      <div class="col-md-2"><button class="btn btn-primary w-100">Add student</button></div></form>` : ""}
    <div data-role="login" class="mb-3"></div>
    <form data-role="filters" class="row g-2 mb-3 align-items-end">
      <div class="col-md-4"><label class="form-label small mb-1" for="sf-q">Search</label><input id="sf-q" name="q" class="form-control" placeholder="Name, USN or email"></div>
      ${admin ? '<div class="col-md-3"><label class="form-label small mb-1" for="sf-dept">Department</label><input id="sf-dept" name="department" class="form-control"></div>' : ""}
      <div class="col-md-2"><label class="form-label small mb-1" for="sf-sem">Semester</label>
        <select id="sf-sem" name="semester" class="form-select"><option value="">All</option>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option>${n}</option>`).join("")}</select></div>
      <div class="col-md-2"><button class="btn btn-outline-secondary w-100">Filter</button></div>
    </form>
    <div data-role="list"></div></div></div>`;

  const list = root.querySelector('[data-role="list"]');
  const loginBox = root.querySelector('[data-role="login"]');

  async function load() {
    try {
      const d = await api(`/api/students?${qs({ ...query, limit: 20 })}`);
      rows = d.students;
      list.innerHTML = rows.length
        ? `<div class="table-responsive"><table class="table"><thead><tr><th>Name</th><th>USN</th><th>Email</th><th>Dept</th><th>Sem</th><th>Sec</th>${admin ? "<th>Actions</th>" : ""}</tr></thead><tbody>${rows
            .map(
              (s) => `<tr><td>${esc(s.name)}</td><td>${esc(s.usn)}</td><td>${esc(s.email)}</td><td>${esc(s.department)}</td><td>${s.semester}</td><td>${esc(s.section || "A")}</td>
              ${admin ? `<td class="table-actions"><button class="btn btn-sm btn-outline-primary me-1" data-edit="${s._id}">Edit</button><button class="btn btn-sm btn-outline-secondary me-1" data-reset="${s._id}">Reset password</button><button class="btn btn-sm btn-outline-danger" data-del="${s._id}">Delete</button></td>` : ""}</tr>`
            )
            .join("")}</tbody></table></div>${pagerHtml(d.page, d.pages, d.total)}`
        : emptyHtml("No students found.");
      bindPager(list, (p) => {
        query.page = p;
        load();
      });
      bindActions();
    } catch (err) {
      list.innerHTML = alertHtml(err.message);
    }
  }

  function bindActions() {
    const find = (id) => rows.find((s) => s._id === id);
    list.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
      const s = find(b.dataset.edit);
      openFormModal({
        title: `Edit ${s.name}`,
        fields: FIELDS,
        values: s,
        onSubmit: async (v) => {
          await api(`/api/students/${s._id}`, json("PUT", v));
          toast("Student updated.");
          load();
        }
      });
    }));
    list.querySelectorAll("[data-reset]").forEach((b) => (b.onclick = guard(async () => {
      if (!confirm("Generate a new temporary password for this student?")) return;
      const d = await api(`/api/students/${b.dataset.reset}/reset-password`, json("POST"));
      loginBox.innerHTML = loginBoxHtml(d.login, "Password reset.");
    })));
    list.querySelectorAll("[data-del]").forEach((b) => (b.onclick = guard(async () => {
      if (!confirm("Delete this student, their login, marks, attendance and seat allotments?")) return;
      await api(`/api/students/${b.dataset.del}`, json("DELETE"));
      toast("Student deleted.");
      load();
    })));
  }

  root.querySelector('[data-role="filters"]').onsubmit = (e) => {
    e.preventDefault();
    Object.assign(query, { page: 1, q: e.target.q.value.trim(), semester: e.target.semester.value, department: e.target.department?.value.trim() || "" });
    load();
  };

  const create = root.querySelector('[data-role="create"]');
  if (create) {
    create.onsubmit = guard(async (e) => {
      e.preventDefault();
      const d = await api("/api/students", json("POST", readForm(e.target, FIELDS)));
      loginBox.innerHTML = loginBoxHtml(d.login, "Student created.");
      e.target.reset();
      load();
    });
  }

  await load();
}
