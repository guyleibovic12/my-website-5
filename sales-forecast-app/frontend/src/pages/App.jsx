import React, { useState } from "react";
import api from "../api";

export default function App() {
  const [health, setHealth] = useState(null);
  const [rows, setRows] = useState([]);
  const [message, setMessage] = useState("");
  const [summary, setSummary] = useState(null);

  const [mapping, setMapping] = useState({
    date_col: "date",
    store_col: "store_id",
    sku_col: "sku",
    qty_col: "qty",
    stock_col: "",
    age_col: "",
    gender_col: "",
    family_col: "",
    sole_col: "",
  });

  const onCheck = async () => {
    setMessage("בודק...");
    try {
      const { data } = await api.get("/");
      setHealth(data.message);
      setMessage("חיבור לשרת עובד ✅");
    } catch (e) {
      setMessage("חיבור לשרת נכשל ❌");
    }
  };

  const onUpload = async (e) => {
    e.preventDefault();
    const file = e.target.file.files[0];
    if (!file) return alert("בחר קובץ תחילה");

    const fd = new FormData();
    fd.append("file", file);
    Object.entries(mapping).forEach(([k, v]) => fd.append(k, v || ""));

    setMessage("מעלה קובץ...");
    try {
      const { data } = await api.post("/ingest", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setRows(data.rows || []);
      setMessage(`נקלטו ${data.rows?.length || 0} שורות ✅`);
    } catch (err) {
      setMessage("שגיאה בהעלאת הקובץ ❌");
      console.error(err?.response?.data || err.message);
    }
  };

  const onTrain = async () => {
    if (!rows.length) return alert("אין נתונים!");
    setMessage("מאמן...");
    try {
      const { data } = await api.post("/train", {
        rows,
        target_col: mapping.qty_col || "qty",
        store_col: mapping.store_col,
        sku_col: mapping.sku_col,
        date_col: mapping.date_col,
        stock_col: mapping.stock_col,
        age_col: mapping.age_col,
        gender_col: mapping.gender_col,
        family_col: mapping.family_col,
        sole_col: mapping.sole_col,
      });
      setSummary(data);
      setMessage("אימון הושלם ✅");
    } catch (e) {
      setMessage("שגיאת אימון ❌");
      console.error(e?.response?.data || e.message);
    }
  };

  return (
    <div style={{ maxWidth: 950, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1 style={{ textAlign: "center" }}>בדיקות מערכת</h1>
      <div style={{ textAlign: "center" }}>
        <button onClick={onCheck} style={{ padding: "8px 14px" }}>
          בדוק חיבור ל־Backend
        </button>
      </div>

      <p style={{ textAlign: "center", minHeight: 24 }}>{message}</p>

      <form onSubmit={onUpload} style={{ border: "1px solid #eee", padding: 16, borderRadius: 12 }}>
        <h2>העלאת נתונים</h2>
        <input name="file" type="file" accept=".xlsx,.xls,.csv" />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginTop: 12 }}>
          {Object.entries(mapping).map(([k, v]) => (
            <label key={k} style={{ display: "flex", flexDirection: "column", fontSize: 13 }}>
              {k}
              <input
                value={mapping[k]}
                onChange={(e) => setMapping({ ...mapping, [k]: e.target.value })}
                placeholder={k}
              />
            </label>
          ))}
        </div>
        <button type="submit" style={{ marginTop: 12 }}>העלה</button>
      </form>

      <div style={{ marginTop: 20, border: "1px solid #eee", padding: 16, borderRadius: 12 }}>
        <h2>פעולות</h2>
        <button onClick={onTrain}>אימון</button>
      </div>

      {summary && (
        <div style={{ marginTop: 20, border: "1px solid #eee", padding: 16, borderRadius: 12 }}>
          <h3>סיכום</h3>
          <pre style={{ background: "#fafafa", padding: 10, overflow: "auto" }}>
            {JSON.stringify(summary, null, 2)}
          </pre>
        </div>
      )}

      {rows.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>שורות שנקלטו ({rows.length})</h3>
          <div style={{ maxHeight: 240, overflow: "auto", border: "1px solid #eee" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {Object.keys(rows[0]).map((c) => (
                    <th key={c} style={{ textAlign: "right", borderBottom: "1px solid #ddd", padding: 6 }}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 100).map((r, i) => (
                  <tr key={i}>
                    {Object.values(r).map((v, j) => (
                      <td key={j} style={{ borderBottom: "1px solid #f0f0f0", padding: 6 }}>{String(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
