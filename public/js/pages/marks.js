import { api, qs, json } from "../api.js";
import { esc, fieldsHtml, readForm, openFormModal, guard, toast, alertHtml, emptyHtml } from "../ui.js";

const EDIT_FIELDS = [
  { name: "subject", label: "Subject", required: true, col: "col-md-6" },
  { name: "testName", label: "Test name", required: true, col: "col-md-6" },
  { name: "academicYear", label: "Academic year", placeholder: "2026-27", pattern: "\\d{4}-\\d{2}", required: true, col: "col-md-4" },
  { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true, col: "col-md-2" },
  { name: "marksObtained", label: "Marks obtained", type: "number", min: 0, required: true, col: "col-md-3" },
  { name: "maximumMarks", label: "Maximum marks", type: "number", min: 1, required: true, col: "col-md-3" }
];

export default async function marks(root, { user }) {
  const staff = user.role !== "student";
  const students = staff ? (await api("/api/students?limit=500")).students : [];
  const studentOptions = students.map((s) => ({ value: s._id, label: `${s.name} (${s.usn})` }));
  const createFields = [{ name: "student", label: "Student", type: "select", required: true, col: "col-md-4", options: studentOptions }, ...EDIT_FIELDS];
  const filters = { studentId: "", academicYear: "" };
  let byId = new Map();

  root.innerHTML = `<div class="card panel-card"><div class="card-body">
    <h2 class="h5">Marks by academic year and test</h2>
    <p class="text-secondary small">Subjects are grouped under each test, with separate academic-year sections.</p>
    ${staff ? `<form data-role="create" class="row g-2 mb-3 align-items-end">${fieldsHtml(createFields, {}, "mk")}<div class="col-md-2"><button class="btn btn-primary w-100">Save marks</button></div></form>
      <form data-role="filters" class="row g-2 mb-4 align-items-end">
        ${fieldsHtml([
          { name: "studentId", label: "Show student", type: "select", col: "col-md-4", options: [{ value: "", label: "All students" }, ...studentOptions] },
          { name: "academicYear", label: "Academic year", placeholder: "All", col: "col-md-3" }
        ], {}, "mf")}<div class="col-md-2"><button class="btn btn-outline-secondary w-100">Filter</button></div></form>` : ""}
    <div data-role="list"></div></div></div>`;
  const list = root.querySelector('[data-role="list"]');

  async function load() {
    try {
      const d = await api(`/api/marks?${qs(filters)}`);
      byId = new Map(d.marks.map((m) => [m._id, m]));
      const years = Object.entries(d.grouped).sort((a, b) => b[0].localeCompare(a[0]));
      list.innerHTML = years.length
        ? years
            .map(([year, tests]) => `<section class="mb-4"><h3 class="h6 fw-bold">Academic Year: ${esc(year)}</h3>${Object.entries(tests)
              .map(([test, rows]) => `<div class="border rounded p-3 mb-3"><h4 class="h6">${esc(test)}</h4><div class="table-responsive"><table class="table table-sm"><thead><tr>${staff ? "<th>Student</th>" : ""}<th>Subject</th><th>Semester</th><th>Marks</th><th>Percentage</th>${staff ? "<th>Actions</th>" : ""}</tr></thead><tbody>${rows
                .map((m) => `<tr>${staff ? `<td>${esc(m.student?.name)} (${esc(m.student?.usn)})</td>` : ""}<td>${esc(m.subject)}</td><td>${m.semester}</td><td>${m.marksObtained}/${m.maximumMarks}</td><td>${((m.marksObtained / m.maximumMarks) * 100).toFixed(1)}%</td>
                  ${staff ? `<td class="table-actions"><button class="btn btn-sm btn-outline-primary me-1" data-edit="${m._id}">Edit</button><button class="btn btn-sm btn-outline-danger" data-del="${m._id}">Delete</button></td>` : ""}</tr>`)
                .join("")}</tbody></table></div></div>`)
              .join("")}</section>`)
            .join("")
        : emptyHtml("No marks have been published yet.");

      list.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
        const m = byId.get(b.dataset.edit);
        openFormModal({
          title: `Edit marks · ${m.student?.name || ""}`,
          fields: EDIT_FIELDS,
          values: m,
          onSubmit: async (v) => {
            await api(`/api/marks/${m._id}`, json("PUT", v));
            toast("Marks updated.");
            load();
          }
        });
      }));
      list.querySelectorAll("[data-del]").forEach((b) => (b.onclick = guard(async () => {
        if (!confirm("Delete this mark entry?")) return;
        await api(`/api/marks/${b.dataset.del}`, json("DELETE"));
        toast("Mark deleted.");
        load();
      })));
    } catch (err) {
      list.innerHTML = alertHtml(err.message);
    }
  }

  if (staff) {
    root.querySelector('[data-role="create"]').onsubmit = guard(async (e) => {
      e.preventDefault();
      await api("/api/marks", json("POST", readForm(e.target, createFields)));
      toast("Marks saved.");
      e.target.reset();
      load();
    });
    root.querySelector('[data-role="filters"]').onsubmit = (e) => {
      e.preventDefault();
      Object.assign(filters, { studentId: e.target.studentId.value, academicYear: e.target.academicYear.value.trim() });
      load();
    };
  }
  await load();
}
