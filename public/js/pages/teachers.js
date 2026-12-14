import { api, json } from "../api.js";
import { esc, fieldsHtml, readForm, openFormModal, guard, toast, alertHtml, emptyHtml, loginBoxHtml } from "../ui.js";

const FIELDS = [
  { name: "name", label: "Name", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "department", label: "Department", required: true, col: "col-md-2" },
  { name: "subject", label: "Subject", required: true, col: "col-md-2" }
];

export default async function teachers(root) {
  let rows = [];
  root.innerHTML = `<div class="card panel-card"><div class="card-body"><h2 class="h5">Teachers</h2>
    <form data-role="create" class="row g-2 mb-3 align-items-end">${fieldsHtml(FIELDS, {}, "t")}
      <div class="col-md-2"><button class="btn btn-primary w-100">Add teacher</button></div></form>
    <div data-role="login" class="mb-3"></div><div data-role="list"></div></div></div>`;
  const list = root.querySelector('[data-role="list"]');
  const loginBox = root.querySelector('[data-role="login"]');

  async function load() {
    try {
      rows = (await api("/api/teachers")).teachers;
      list.innerHTML = rows.length
        ? `<div class="table-responsive"><table class="table"><thead><tr><th>Teacher ID</th><th>Name</th><th>Email</th><th>Department</th><th>Subject</th><th>Actions</th></tr></thead><tbody>${rows
            .map(
              (t) => `<tr><td>${esc(t.teacherCode)}</td><td>${esc(t.name)}</td><td>${esc(t.email)}</td><td>${esc(t.department)}</td><td>${esc(t.subject)}</td>
              <td class="table-actions"><button class="btn btn-sm btn-outline-primary me-1" data-edit="${t._id}">Edit</button><button class="btn btn-sm btn-outline-secondary me-1" data-reset="${t._id}">Reset password</button><button class="btn btn-sm btn-outline-danger" data-del="${t._id}">Delete</button></td></tr>`
            )
            .join("")}</tbody></table></div>`
        : emptyHtml("No teachers yet.");
      bindActions();
    } catch (err) {
      list.innerHTML = alertHtml(err.message);
    }
  }

  function bindActions() {
    list.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
      const t = rows.find((x) => x._id === b.dataset.edit);
      openFormModal({
        title: `Edit ${t.name}`,
        fields: FIELDS.map((f) => ({ ...f, col: "col-md-6" })),
        values: t,
        onSubmit: async (v) => {
          await api(`/api/teachers/${t._id}`, json("PUT", v));
          toast("Teacher updated.");
          load();
        }
      });
    }));
    list.querySelectorAll("[data-reset]").forEach((b) => (b.onclick = guard(async () => {
      if (!confirm("Generate a new temporary password for this teacher?")) return;
      const d = await api(`/api/teachers/${b.dataset.reset}/reset-password`, json("POST"));
      loginBox.innerHTML = loginBoxHtml(d.login, "Password reset.");
    })));
    list.querySelectorAll("[data-del]").forEach((b) => (b.onclick = guard(async () => {
      if (!confirm("Delete this teacher and their login?")) return;
      await api(`/api/teachers/${b.dataset.del}`, json("DELETE"));
      toast("Teacher deleted.");
      load();
    })));
  }

  root.querySelector('[data-role="create"]').onsubmit = guard(async (e) => {
    e.preventDefault();
    const d = await api("/api/teachers", json("POST", readForm(e.target, FIELDS)));
    loginBox.innerHTML = loginBoxHtml(d.login, `Created ${d.teacher.teacherCode}.`);
    e.target.reset();
    load();
  });

  await load();
}
