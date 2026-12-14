import { api } from "../api.js";
import { esc } from "../ui.js";

export default async function dashboard(root, { user, nav, go }) {
  const { stats } = await api("/api/dashboard");
  const links = nav.filter((n) => n !== "Dashboard");

  root.innerHTML = `
    <div class="mb-4"><h2 class="h4 fw-bold">Welcome, ${esc(user.name)}</h2><p class="text-secondary mb-0">${esc(user.role)} workspace</p></div>
    <div class="row g-3 mb-4">${stats
      .map(
        (s) => `<div class="col-md-4"><div class="card stat-card"><div class="small text-secondary">${esc(s.label)}</div>
          <div class="stat-number">${esc(s.value)}</div>${s.hint ? `<div class="small text-secondary">${esc(s.hint)}</div>` : ""}</div></div>`
      )
      .join("")}</div>
    <h3 class="h6 text-uppercase text-secondary">Quick links</h3>
    <div class="row g-3">${links
      .map((n) => `<div class="col-6 col-md-3"><button type="button" class="card panel-card text-start w-100 p-3 border-0" data-open="${esc(n)}">${esc(n)} <span class="text-secondary">→</span></button></div>`)
      .join("")}</div>`;
  root.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => go(b.dataset.open)));
}
