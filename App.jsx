import { useEffect, useState } from "react";

// Form definition for every table (type "ref" = dropdown filled from another table)
const CONFIG = {
  departments: {
    pk: "department_id",
    fields: [{ name: "name", required: true }, { name: "location" }],
  },
  doctors: {
    pk: "doctor_id",
    fields: [
      { name: "name", required: true },
      { name: "specialization" },
      { name: "phone" },
      { name: "department_id", label: "department", type: "ref", from: "departments", show: "name", required: true },
    ],
  },
  patients: {
    pk: "patient_id",
    fields: [
      { name: "name", required: true },
      { name: "age", type: "number" },
      { name: "gender", type: "select", options: ["Male", "Female", "Other"] },
      { name: "phone" },
      { name: "address" },
    ],
  },
  appointments: {
    pk: "appointment_id",
    fields: [
      { name: "patient_id", label: "patient", type: "ref", from: "patients", show: "name", required: true },
      { name: "doctor_id", label: "doctor", type: "ref", from: "doctors", show: "name", required: true },
      { name: "appointment_date", label: "date", type: "date", required: true },
      { name: "status", type: "select", options: ["Scheduled", "Completed", "Cancelled"] },
      { name: "notes" },
    ],
  },
};

const api = async (path, method = "GET", body) => {
  const res = await fetch(`/api/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
};

export default function App() {
  const [tab, setTab] = useState("appointments");
  const [rows, setRows] = useState([]);
  const [refs, setRefs] = useState({});
  const [form, setForm] = useState({});
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");

  const cfg = CONFIG[tab];
  const blank = () => Object.fromEntries(cfg.fields.map((f) => [f.name, f.type === "select" ? f.options[0] : ""]));

  const load = async () => {
    try {
      setError("");
      setRows(await api(tab));
      const need = [...new Set(cfg.fields.filter((f) => f.type === "ref").map((f) => f.from))];
      const loaded = {};
      for (const t of need) loaded[t] = await api(t);
      setRefs(loaded);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => {
    setForm(blank());
    setEditId(null);
    load();
  }, [tab]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      setError("");
      if (editId) await api(`${tab}/${editId}`, "PUT", form);
      else await api(tab, "POST", form);
      setForm(blank());
      setEditId(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const edit = (row) => {
    setEditId(row[cfg.pk]);
    setForm(Object.fromEntries(cfg.fields.map((f) => [f.name, row[f.name] ?? ""])));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (row) => {
    if (!confirm("Delete this record?")) return;
    try {
      setError("");
      await api(`${tab}/${row[cfg.pk]}`, "DELETE");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const cols = rows.length ? Object.keys(rows[0]).filter((k) => !k.endsWith("_id") || k === cfg.pk) : [];
  const set = (n, v) => setForm({ ...form, [n]: v });

  return (
    <div className="container">
      <h1>🏥 Hospital Management System</h1>
      <nav>
        {Object.keys(CONFIG).map((t) => (
          <button key={t} className={t === tab ? "active" : ""} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>

      {error && <div className="error">{error}</div>}

      <form className="form" onSubmit={submit}>
        {cfg.fields.map((f) => (
          <label key={f.name}>
            {(f.label || f.name).replace("_", " ")}
            {f.type === "ref" ? (
              <select required={f.required} value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                <option value="">-- select --</option>
                {(refs[f.from] || []).map((r) => (
                  <option key={r[CONFIG[f.from].pk]} value={r[CONFIG[f.from].pk]}>{r[f.show]}</option>
                ))}
              </select>
            ) : f.type === "select" ? (
              <select value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)}>
                {f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : (
              <input type={f.type || "text"} required={f.required} value={form[f.name] ?? ""} onChange={(e) => set(f.name, e.target.value)} />
            )}
          </label>
        ))}
        <div className="actions">
          <button type="submit">{editId ? "Update" : "Add"}</button>
          {editId && <button type="button" className="gray" onClick={() => { setEditId(null); setForm(blank()); }}>Cancel</button>}
        </div>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>{cols.map((c) => <th key={c}>{c.replace("_", " ")}</th>)}<th>actions</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[cfg.pk]}>
                {cols.map((c) => <td key={c}>{String(r[c] ?? "")}</td>)}
                <td>
                  <div className="actions">
                    <button onClick={() => edit(r)}>Edit</button>
                    <button className="red" onClick={() => remove(r)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={cols.length + 1 || 1}>No records yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
