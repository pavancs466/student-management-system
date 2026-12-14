# CampusConnect – Student Management System

Role-based college portal (Admin / Teacher / Student) built with Node.js, Express, MongoDB, Mongoose, Passport Local sessions and a Bootstrap front end.

## Features
- **Admin:** students, teachers (add / edit / delete / reset password), room & teacher-ID settings, timetable (add / edit / delete with teacher, room and class conflict checks), attendance, marks, automatic and manual exam seating.
- **Teacher:** sees only students of their own department, marks attendance (whole class at once), enters/edits marks, views their own timetable and their department's exam seating.
- **Student:** dashboard (attendance %, average marks, next exam), own timetable (class + section), attendance, marks and seat.
- Temporary passwords are random and **must be changed at first sign-in**. Admins can reset any password.

## Setup
```bash
npm install
cp .env.example .env      # then edit SESSION_SECRET
npm run seed              # demo data (wipes the database!)
npm start                 # http://localhost:3000
npm test                  # unit tests (node:test, no database needed)
```
Demo accounts created by the seed: `admin@sms.local / Admin@12345`, `teacher@sms.local / Teacher@12345`, `student@sms.local / Student@12345`.
They are **not** shown on the login page – change or delete them before real use.

## Production checklist
- `NODE_ENV=production` and a random `SESSION_SECRET` (32+ chars) – the app refuses to start otherwise.
- Serve over HTTPS; set `TRUST_PROXY=1` if behind a reverse proxy.
- `npm run seed` is blocked in production unless `ALLOW_SEED=true`.
- Run `npm install` once to generate `package-lock.json` and commit it.

## Security measures
bcrypt (cost 12) · httpOnly SameSite sessions stored in MongoDB · helmet + CSP · login rate limit (failed attempts only) · Origin check on state-changing requests (CSRF) · NoSQL-operator stripping · regex escaping · field whitelists on every write · express-validator on all inputs · role and department scoping in the API · timing-safe login.

## Exam seating rules
Students (sorted by USN) fill rooms from the first to the last configured room. Floor = hundreds digit of the room number (room 204 → floor 2). Seats already used by another exam in an overlapping time slot are skipped. Teachers of the same department are assigned one per room. Re-allocating an exam replaces its previous seating and restores it if saving fails.

## Project layout
`config/` env + DB + passport · `models/` · `validators/` · `middleware/` · `controllers/` · `routes/` · `utils/` (helpers, seating, scope) · `public/js/` (ES modules: `api.js`, `ui.js`, `main.js`, `pages/*`) · `tests/`.

## Notes
- If you upgrade an existing database, unique indexes on `Student.email` / `Teacher.email` need duplicate emails removed first, and the old exam index is unchanged.
- Existing timetable entries without a section are treated as section "A".
