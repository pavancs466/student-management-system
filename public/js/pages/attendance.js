import { api, qs, json } from "../api.js";
import { esc, fieldsHtml, formatDate, guard, toast, alertHtml, emptyHtml, pagerHtml, bindPager } from "../ui.js";

const todayText = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the user's own timezone

export default async function attendance(root, { user }) {
  const isStudent = user.role === "student";
  const query = { page: 1, date: "" };

  const markPanel = isStudent ? "" : `<div class="card panel-card mb-3"><div class="card-body">
    <h2 class="h5">Mark attendance</h2>
    <form data-role="load" class="row g-2 mb-3 align-items-end">
      ${fieldsHtml([
        { name: "date", label: "Date", type: "date", required: true, col: "col-md-3" },
        { name: "department", label: "Department", col: "col-md-3" },
        { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true, col: "col-md-2" }
      ], { date: todayText() }, "am")}
      <div class="col-md-2"><button class="btn btn-outline-primary w-100">Load students</button></div>
    </form>
    <div data-role="roster"></div></div></div>`;

  root.innerHTML = `${markPanel}<div class="card panel-card"><div class="card-body">
    <h2 class="h5">${isStudent ? "My attendance" : "Attendance records"}</h2>
    <div data-role="summary" class="mb-3"></div>
    ${isStudent ? "" : `<form data-role="filter" class="row g-2 mb-3 align-items-end">
      ${fieldsHtml([{ name: "date", label: "Filter by date", type: "date", col: "col-md-3" }], {}, "af")}
      <div class="col-md-2"><button class="btn btn-outline-secondary w-100">Filter</button></div></form>`}
    <div data-role="list"></div></div></div>`;

  const list = root.querySelector('[data-role="list"]');
  const summary = root.querySelector('[data-role="summary"]');

  async function loadRecords() {
    try {
      const url = isStudent ? "/api/attendance/my" : "/api/attendance";
      const d = await api(`${url}?${qs({ page: query.page, date: query.date, limit: 30 })}`);
      summary.innerHTML = d.summary && d.summary.total
        ? `<span class="badge text-bg-primary fs-6">${d.summary.percentage}% present</span> <span class="text-secondary small ms-2">${d.summary.present} of ${d.summary.total} days</span>`
        : "";
      list.innerHTML = d.attendance.length
        ? `<div class="table-responsive"><table class="table"><thead><tr>${isStudent ? "" : "<th>Student</th>"}<th>Date</th><th>Status</th></tr></thead><tbody>${d.attendance
            .map((a) => `<tr>${isStudent ? "" : `<td>${esc(a.student?.name)} (${esc(a.student?.usn)})</td>`}<td>${formatDate(a.date)}</td>
              <td><span class="badge text-bg-${a.status === "Present" ? "success" : "danger"}">${esc(a.status)}</span></td></tr>`)
            .join("")}</tbody></table></div>${pagerHtml(d.page, d.pages, d.total)}`
        : emptyHtml("No attendance records found.");
      bindPager(list, (p) => {
        query.page = p;
        loadRecords();
      });
    } catch (err) {
      list.innerHTML = alertHtml(err.message);
    }
  }

  if (!isStudent) {
    const roster = root.querySelector('[data-role="roster"]');
    let rosterDate = "";

    root.querySelector('[data-role="load"]').onsubmit = guard(async (e) => {
      e.preventDefault();
      const f = e.target;
      rosterDate = f.date.value;
      const [studentsRes, existing] = await Promise.all([
        api(`/api/students?${qs({ department: f.department.value.trim(), semester: f.semester.value, limit: 500 })}`),
        api(`/api/attendance?${qs({ date: rosterDate, limit: 500 })}`)
      ]);
      const status = new Map(existing.attendance.map((a) => [a.student?._id, a.status]));
      const students = studentsRes.students;
      roster.innerHTML = students.length
        ? `<form data-role="save"><div class="table-responsive"><table class="table table-sm"><thead><tr><th>Student</th><th>USN</th><th>Present</th><th>Absent</th></tr></thead><tbody>${students
            .map((s) => {
              const absent = status.get(s._id) === "Absent";
              return `<tr><td>${esc(s.name)}</td><td>${esc(s.usn)}</td>
                <td><input type="radio" class="form-check-input" name="st-${s._id}" value="Present" aria-label="${esc(s.name)} present" ${absent ? "" : "checked"}></td>
                <td><input type="radio" class="form-check-input" name="st-${s._id}" value="Absent" aria-label="${esc(s.name)} absent" ${absent ? "checked" : ""}></td></tr>`;
            })
            .join("")}</tbody></table></div>
          <button class="btn btn-primary">Save attendance for ${formatDate(rosterDate)}</button></form>`
        : emptyHtml("No students found for that class.");

      const save = roster.querySelector('[data-role="save"]');
      if (save) {
        save.onsubmit = guard(async (ev) => {
          ev.preventDefault();
          const records = students.map((s) => ({ student: s._id, status: ev.target.elements[`st-${s._id}`].value }));
          await api("/api/attendance/bulk", json("POST", { date: rosterDate, records }));
          toast("Attendance saved.");
          loadRecords();
        });
      }
    });

    root.querySelector('[data-role="filter"]').onsubmit = (e) => {
      e.preventDefault();
      Object.assign(query, { page: 1, date: e.target.date.value });
      loadRecords();
    };
  }

  await loadRecords();
}
