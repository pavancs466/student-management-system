import { api, json } from "../api.js";
import { fieldsHtml, readForm, guard, toast } from "../ui.js";

const FIELDS = [
  { name: "building", label: "Building name", required: true },
  { name: "floorCount", label: "Number of floors", type: "number", min: 1, max: 30, required: true },
  { name: "roomStart", label: "First room number", type: "number", min: 1, required: true },
  { name: "roomEnd", label: "Last room number", type: "number", min: 1, required: true },
  { name: "studentsPerRoom", label: "Students per room", type: "number", min: 1, required: true },
  { name: "teacherIdPrefix", label: "Teacher ID prefix (letters)", pattern: "[A-Za-z]{1,5}" },
  { name: "teacherIdStart", label: "Teacher ID start", type: "number", min: 1, required: true },
  { name: "teacherIdEnd", label: "Teacher ID end", type: "number", min: 1, required: true }
];
const DEFAULTS = { building: "Main Block", floorCount: 3, roomStart: 101, roomEnd: 110, studentsPerRoom: 30, teacherIdPrefix: "T", teacherIdStart: 1, teacherIdEnd: 50 };

export default async function rooms(root) {
  const { config } = await api("/api/academic/rooms");
  root.innerHTML = `<div class="card panel-card"><div class="card-body">
    <h2 class="h5">Room &amp; ID configuration</h2>
    <p class="text-secondary">Set the building, floor count, room number range, student capacity per room and teacher ID range.
      The floor of a room is taken from its number (room 204 is on floor 2), so the last room must fit within the number of floors.</p>
    <form class="row g-3">${fieldsHtml(FIELDS, config || DEFAULTS, "r")}<div class="col-12"><button class="btn btn-primary">Save configuration</button></div></form>
  </div></div>`;
  root.querySelector("form").onsubmit = guard(async (e) => {
    e.preventDefault();
    await api("/api/academic/rooms", json("PUT", readForm(e.target, FIELDS)));
    toast("Room and teacher ID settings saved.");
  });
}
