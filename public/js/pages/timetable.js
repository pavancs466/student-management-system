import { api, qs, json } from "../api.js";
import { esc, fieldsHtml, readForm, openFormModal, guard, toast, alertHtml, emptyHtml } from "../ui.js";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function buildFields(teachers) {
  return [
    { name: "academicYear", label: "Academic year", placeholder: "2026-27", pattern: "\\d{4}-\\d{2}", required: true, col: "col-md-2" },
    { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true, col: "col-md-1" },
    { name: "department", label: "Department", required: true, col: "col-md-2" },
    { name: "section", label: "Section", col: "col-md-1" },
    { name: "day", label: "Day", type: "select", options: DAYS, col: "col-md-2" },
    { name: "subject", label: "Subject", required: true, col: "col-md-2" },
    { name: "teacher", label: "Teacher", type: "select", required: true, col: "col-md-2", options: teachers.map((t) => ({ value: t._id, label: `${t.name} (${t.teacherCode})` })) },
    { name: "room", label: "Room", required: true, col: "col-md-1" },
    { name: "startTime", label: "Start", type: "time", required: true, col: "col-md-2" },
    { name: "endTime", label: "End", type: "time", required: true, col: "col-md-2" }
  ];
}

export default async function timetable(root, { user }) {
  const admin = user.role === "admin";
  const teachers = admin ? (await api("/api/teachers")).teachers : [];
  const fields = buildFields(teachers);
  const title = { admin: "Class timetable", teacher: "My teaching timetable", student: "My class timetable" }[user.role];
  let rows = [];

  root.innerHTML = `<div class="card panel-card"><div class="card-body"><h2 class="h5">${title}</h2>
    ${admin ? `<form data-role="create" class="row g-2 mb-3 align-items-end">${fieldsHtml(fields, { section: "A" }, "tt")}
      <div class="col-md-2"><button class="btn btn-primary w-100">Add entry</button></div></form>
      <form data-role="filters" class="row g-2 mb-3 align-items-end">
        <div class="col-md-3"><label class="form-label small mb-1" for="tf-year">Academic year</label><input id="tf-year" name="academicYear" class="form-control" placeholder="All"></div>
        <div class="col-md-3"><label class="form-label small mb-1" for="tf-dept">Department</label><input id="tf-dept" name="department" class="form-control" placeholder="All"></div>
        <div class="col-md-2"><label class="form-label small mb-1" for="tf-sem">Semester</label><input id="tf-sem" name="semester" type="number" min="1" max="8" class="form-control" placeholder="All"></div>
        <div class="col-md-2"><button class="btn btn-outline-secondary w-100">Filter</button></div></form>` : ""}
    <div data-role="list"></div></div></div>`;
  const list = root.querySelector('[data-role="list"]');
  const filters = { academicYear: "", department: "", semester: "" };

  async function load() {
    try {
      rows = (await api(`/api/academic/timetable?${qs(filters)}`)).timetable;
      list.innerHTML = rows.length
        ? `<div class="table-responsive"><table class="table"><thead><tr><th>Year</th><th>Class</th><th>Day</th><th>Time</th><th>Subject</th><th>Teacher</th><th>Room</th>${admin ? "<th>Actions</th>" : ""}</tr></thead><tbody>${rows
            .map(
              (t) => `<tr><td>${esc(t.academicYear)}</td><td>${esc(t.department)} · Sem ${t.semester} · ${esc(t.section)}</td><td>${esc(t.day)}</td><td>${esc(t.startTime)}–${esc(t.endTime)}</td><td>${esc(t.subject)}</td><td>${esc(t.teacher?.name)}</td><td>${esc(t.room)}</td>
              ${admin ? `<td class="table-actions"><button class="btn btn-sm btn-outline-primary me-1" data-edit="${t._id}">Edit</button><button class="btn btn-sm btn-outline-danger" data-del="${t._id}">Delete</button></td>` : ""}</tr>`
            )
            .join("")}</tbody></table></div>`
        : emptyHtml("No timetable entries found.");
      bindActions();
    } catch (err) {
      list.innerHTML = alertHtml(err.message);
    }
  }

  function bindActions() {
    list.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
      const t = rows.find((x) => x._id === b.dataset.edit);
      openFormModal({
        title: "Edit timetable entry",
        fields: fields.map((f) => ({ ...f, col: "col-md-4" })),
        values: { ...t, teacher: t.teacher?._id },
        onSubmit: async (v) => {
          await api(`/api/academic/timetable/${t._id}`, json("PUT", v));
          toast("Timetable entry updated.");
          load();
        }
      });
    }));
    list.querySelectorAll("[data-del]").forEach((b) => (b.onclick = guard(async () => {
      if (!confirm("Delete this timetable entry?")) return;
      await api(`/api/academic/timetable/${b.dataset.del}`, json("DELETE"));
      toast("Timetable entry deleted.");
      load();
    })));
  }

  if (admin) {
    root.querySelector('[data-role="create"]').onsubmit = guard(async (e) => {
      e.preventDefault();
      await api("/api/academic/timetable", json("POST", readForm(e.target, fields)));
      toast("Timetable entry saved.");
      e.target.reset();
      load();
    });
    root.querySelector('[data-role="filters"]').onsubmit = (e) => {
      e.preventDefault();
      Object.assign(filters, { academicYear: e.target.academicYear.value.trim(), department: e.target.department.value.trim(), semester: e.target.semester.value });
      load();
    };
  }
  await load();
}
