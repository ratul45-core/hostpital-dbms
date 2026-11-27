import express from "express";
import cors from "cors";
import mysql from "mysql2/promise";
import "dotenv/config";

const app = express();
app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "hospital_db",
  ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: true } : undefined,
  waitForConnections: true,
  connectionLimit: 5,
});

// Whitelist of tables: primary key, writable columns, and SELECT with JOINs
const T = {
  departments: {
    pk: "department_id",
    cols: ["name", "location"],
    select: "SELECT * FROM departments ORDER BY department_id",
  },
  doctors: {
    pk: "doctor_id",
    cols: ["name", "specialization", "phone", "department_id"],
    select: `SELECT d.doctor_id, d.name, d.specialization, d.phone, d.department_id,
             dep.name AS department FROM doctors d
             JOIN departments dep ON dep.department_id = d.department_id ORDER BY d.doctor_id`,
  },
  patients: {
    pk: "patient_id",
    cols: ["name", "age", "gender", "phone", "address"],
    select: "SELECT * FROM patients ORDER BY patient_id",
  },
  appointments: {
    pk: "appointment_id",
    cols: ["patient_id", "doctor_id", "appointment_date", "status", "notes"],
    select: `SELECT a.appointment_id, a.patient_id, a.doctor_id, p.name AS patient, d.name AS doctor,
             DATE_FORMAT(a.appointment_date,'%Y-%m-%d') AS appointment_date, a.status, a.notes
             FROM appointments a JOIN patients p ON p.patient_id = a.patient_id
             JOIN doctors d ON d.doctor_id = a.doctor_id ORDER BY a.appointment_id`,
  },
};

const clean = (t, body) =>
  t.cols.map((c) => (body[c] === "" || body[c] === undefined ? null : body[c]));

const guard = (req, res, next) => {
  const t = T[req.params.table];
  if (!t) return res.status(404).json({ error: "Unknown table" });
  req.t = t;
  next();
};

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    const msg =
      e.code === "ER_ROW_IS_REFERENCED_2"
        ? "Cannot delete: other records depend on this row."
        : e.code === "ER_NO_REFERENCED_ROW_2"
        ? "Invalid reference: the selected related record does not exist."
        : e.code === "ER_DUP_ENTRY"
        ? "Duplicate value: this entry already exists."
        : e.message;
    res.status(400).json({ error: msg });
  }
};

app.get("/api/health", handle(async (_q, r) => { await pool.query("SELECT 1"); r.json({ ok: true }); }));

app.get("/api/:table", guard, handle(async (req, res) => {
  const [rows] = await pool.query(req.t.select);
  res.json(rows);
}));

app.post("/api/:table", guard, handle(async (req, res) => {
  const { t } = req;
  const sql = `INSERT INTO ${req.params.table} (${t.cols.join(",")}) VALUES (${t.cols.map(() => "?").join(",")})`;
  const [r] = await pool.query(sql, clean(t, req.body));
  res.status(201).json({ id: r.insertId });
}));

app.put("/api/:table/:id", guard, handle(async (req, res) => {
  const { t } = req;
  const sql = `UPDATE ${req.params.table} SET ${t.cols.map((c) => c + "=?").join(",")} WHERE ${t.pk}=?`;
  await pool.query(sql, [...clean(t, req.body), req.params.id]);
  res.json({ ok: true });
}));

app.delete("/api/:table/:id", guard, handle(async (req, res) => {
  await pool.query(`DELETE FROM ${req.params.table} WHERE ${req.t.pk}=?`, [req.params.id]);
  res.json({ ok: true });
}));

// Local dev: listen on 5000. On Vercel the exported app is used as a serverless function.
if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
}

export default app;
