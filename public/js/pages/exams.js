import { api, qs, json } from "../api.js";
import { esc, fieldsHtml, readForm, formatDate, openFormModal, guard, toast, alertHtml, emptyHtml } from "../ui.js";

const AUTO_FIELDS = [
  { name: "examName", label: "Exam name", required: true, col: "col-md-3" },
  { name: "subject", label: "Subject", required: true, col: "col-md-3" },
  { name: "examDate", label: "Date", type: "date", required: true, col: "col-md-2" },
  { name: "startTime", label: "Start", type: "time", required: true, col: "col-md-2" },
  { name: "endTime", label: "End", type: "time", required: true, col: "col-md-2" },
  { name: "department", label: "Department", required: true, col: "col-md-3" },
  { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true, col: "col-md-2" }
];

const EDIT_FIELDS = [
  ...AUTO_FIELDS.map((f) => ({ ...f, col: "col-md-4" })),
  { name: "building", label: "Building", required: true, col: "col-md-4" },
  { name: "roomNumber", label: "Room", required: true, col: "col-md-3" },
  { name: "floor", label: "Floor", type: "number", min: 1, col: "col-md-2" },
  { name: "seatNumber", label: "Seat", required: true, col: "col-md-3" },
  { name: "invigilator", label: "Invigilator", col: "col-md-4" }
];

export default async function exams(root, { user }) {
  const admin = user.role === "admin";
  const isStudent = user.role === "student";
  let rows = [];
  let nameFilter = "";

  root.innerHTML = `${admin ? `<div class="card panel-card mb-3"><div class="card-body">
      <h2 class="h5">Automatic exam room allocation</h2>
      <p class="small text-secondary">Students of the chosen department and semester are sorted by USN and seated room by room.
        Seats already used by other exams in the same time slot are skipped, and teachers of that department are assigned as invigilators.
        Allocating the same exam again replaces its earlier seating.</p>
      <form data-role="auto" class="row g-2 align-items-end">${fieldsHtml(AUTO_FIELDS, {}, "ea")}
        <div class="col-md-3"><button class="btn btn-primary w-100">Allocate all students</button></div></form>
      <button type="button" class="btn btn-link px-0 mt-2" data-role="manual">Add a single seat manually</button></div></div>` : ""}
    <div class="card panel-card"><div class="card-body"><h2 class="h5">Exam room and seat allocations</h2>
      ${isStudent ? "" : `<form data-role="filter" class="row g-2 mb-3 align-items-end">${fieldsHtml([{ name: "examName", label: "Search exam name", col: "col-md-4" }], {}, "ef")}
        <div class="col-md-2"><button class="btn btn-outline-secondary w-100">Search</button></div></form>`}
      <div data-role="list"></div></div></div>`;
  const list = root.querySelector('[data-role="list"]');

  async function load() {
    try {
      const d = await api(`/api/exam-allotments?${qs({ examName: nameFilter })}`);
      rows = d.allotments;
      list.innerHTML = rows.length
        ? `<div class="table-responsive"><table class="table"><thead><tr><th>Exam</th>${isStudent ? "" : "<th>Student</th>"}<th>Date &amp; time</th><th>Building</th><th>Floor</th><th>Room</th><th>Seat</th><th>Invigilator</th>${admin ? "<th>Actions</th>" : ""}</tr></thead><tbody>${rows
            .map((a) => `<tr><td>${esc(a.examName)}<br><small>${esc(a.subject)}</small></td>${isStudent ? "" : `<td>${esc(a.student?.name)} (${esc(a.student?.usn)})</td>`}
              <td>${formatDate(a.examDate)}<br><small>${esc(a.startTime)}–${esc(a.endTime)}</small></td><td>${esc(a.building)}</td><td>${esc(a.floor || 1)}</td><td>${esc(a.roomNumber)}</td><td>${esc(a.seatNumber)}</td><td>${esc(a.invigilator || "—")}</td>
              ${admin ? `<td class="table-actions"><button class="btn btn-sm btn-outline-primary me-1" data-edit="${a._id}">Edit</button><button class="btn btn-sm btn-outline-danger" data-del="${a._id}">Delete</button></td>` : ""}</tr>`)
            .join("")}</tbody></table></div>${d.total > rows.length ? `<div class="small text-secondary">Showing ${rows.length} of ${d.total}. Use the search box to narrow down.</div>` : ""}`
        : emptyHtml("No room allocations found.");

      list.querySelectorAll("[data-edit]").forEach((b) => (b.onclick = () => {
        const a = rows.find((x) => x._id === b.dataset.edit);
        openFormModal({
          title: `Edit seat · ${a.student?.name || ""}`,
          fields: EDIT_FIELDS,
          values: { ...a, examDate: String(a.examDate).slice(0, 10) },
          onSubmit: async (v) => {
            await api(`/api/exam-allotments/${a._id}`, json("PUT", v));
            toast("Allotment updated.");
            load();
          }
        });
      }));
      list.querySelectorAll("[data-del]").forEach((b) => (b.onclick = guard(async () => {
        if (!confirm("Delete this seat allotment?")) return;
        await api(`/api/exam-allotments/${b.dataset.del}`, json("DELETE"));
        toast("Allotment deleted.");
        load();
      })));
    } catch (err) {
      list.innerHTML = alertHtml(err.message);
    }
  }

  if (admin) {
    root.querySelector('[data-role="auto"]').onsubmit = guard(async (e) => {
      e.preventDefault();
      const d = await api("/api/exam-allotments/auto-allot", json("POST", readForm(e.target, AUTO_FIELDS)));
      toast(d.message);
      load();
    });

    root.querySelector('[data-role="manual"]').onclick = guard(async () => {
      const { students } = await api("/api/students?limit=500");
      const fields = [
        { name: "student", label: "Student", type: "select", required: true, col: "col-md-12", options: students.map((s) => ({ value: s._id, label: `${s.name} (${s.usn})` })) },
        ...EDIT_FIELDS
      ];
      openFormModal({
        title: "Add a seat allotment",
        fields,
        onSubmit: async (v) => {
          await api("/api/exam-allotments", json("POST", v));
          toast("Allotment created.");
          load();
        }
      });
    });
  }

  const filter = root.querySelector('[data-role="filter"]');
  if (filter) {
    filter.onsubmit = (e) => {
      e.preventDefault();
      nameFilter = e.target.examName.value.trim();
      load();
    };
  }
  await load();
}
