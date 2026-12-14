
import React, { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000";

// All 18 financial metrics are in Millions of USD ($M)
const DEFAULT_FEATURES = [
  { code: "X1", label: "Current Assets", unit: "$M" },
  { code: "X2", label: "Cost of Goods Sold", unit: "$M" },
  { code: "X3", label: "Depreciation and Amortization", unit: "$M" },
  { code: "X4", label: "EBITDA", unit: "$M" },
  { code: "X5", label: "Inventory", unit: "$M" },
  { code: "X6", label: "Net Income", unit: "$M" },
  { code: "X7", label: "Total Receivables", unit: "$M" },
  { code: "X8", label: "Market Value", unit: "$M" },
  { code: "X9", label: "Net Sales", unit: "$M" },
  { code: "X10", label: "Total Assets", unit: "$M" },
  { code: "X11", label: "Total Long-Term Debt", unit: "$M" },
  { code: "X12", label: "EBIT", unit: "$M" },
  { code: "X13", label: "Gross Profit", unit: "$M" },
  { code: "X14", label: "Total Current Liabilities", unit: "$M" },
  { code: "X15", label: "Retained Earnings", unit: "$M" },
  { code: "X16", label: "Total Revenue", unit: "$M" },
  { code: "X17", label: "Total Liabilities", unit: "$M" },
  { code: "X18", label: "Total Operating Expenses", unit: "$M" },
];

const FEATURE_SECTIONS = [
  {
    title: "Balance Sheet — Assets (in $M USD)",
    codes: ["X1", "X5", "X7", "X10"],
  },
  {
    title: "Balance Sheet — Liabilities & Equity (in $M USD)",
    codes: ["X14", "X11", "X17", "X15"],
  },
  {
    title: "Income Statement — Revenue & Profitability (in $M USD)",
    codes: ["X16", "X9", "X2", "X13", "X18", "X6"],
  },
  {
    title: "Cash Flow & Market Valuation (in $M USD)",
    codes: ["X4", "X12", "X3", "X8"],
  },
];

// Sample company financial figures in millions of USD ($M)
const SAMPLE_VALUES = {
  "Current Assets": "511.267",
  "Cost of Goods Sold": "833.107",
  "Depreciation and Amortization": "18.373",
  "EBITDA": "89.031",
  "Inventory": "336.018",
  "Net Income": "35.163",
  "Total Receivables": "128.348",
  "Market Value": "372.752",
  "Net Sales": "1024.333",
  "Total Assets": "740.998",
  "Total Long-Term Debt": "180.447",
  "EBIT": "70.658",
  "Gross Profit": "191.226",
  "Total Current Liabilities": "163.816",
  "Retained Earnings": "201.026",
  "Total Revenue": "1024.333",
  "Total Liabilities": "401.483",
  "Total Operating Expenses": "935.302",
};

export default function App() {
  const [mode, setMode] = useState("manual"); // "manual" | "csv"
  const [features, setFeatures] = useState(DEFAULT_FEATURES);
  const [apiOnline, setApiOnline] = useState(false);

  const [formValues, setFormValues] = useState({});
  const [manualResult, setManualResult] = useState(null);

  const [csvFile, setCsvFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [csvResults, setCsvResults] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [traceStage, setTraceStage] = useState("idle"); // "idle" | "mapping" | "scored"

  useEffect(() => {
    async function initBackend() {
      try {
        const [healthRes, featRes] = await Promise.all([
          fetch(`${API_BASE}/health`),
          fetch(`${API_BASE}/features`),
        ]);

        if (healthRes.ok) {
          setApiOnline(true);
        }
        if (featRes.ok) {
          const featData = await featRes.json();
          if (Array.isArray(featData.features) && featData.features.length === 18) {
            setFeatures(
              featData.features.map((item) => ({
                ...item,
                unit: "$M",
              }))
            );
          }
        }
      } catch {
        setApiOnline(false);
      }
    }
    initBackend();
  }, []);

  const featureByCode = Object.fromEntries(features.map((f) => [f.code, f]));

  const handleInputChange = (label, value) => {
    setFormValues((prev) => ({ ...prev, [label]: value }));
    setError("");
  };

  const handleLoadSample = () => {
    setFormValues({ ...SAMPLE_VALUES });
    setManualResult(null);
    setError("");
    setTraceStage("idle");
  };

  const handleClearForm = () => {
    setFormValues({});
    setManualResult(null);
    setError("");
    setTraceStage("idle");
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setTraceStage("mapping");

    try {
      const response = await fetch(`${API_BASE}/predict-manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ features: formValues }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Prediction failed.");
      }

      setManualResult(data.prediction);
      setTraceStage("scored");
    } catch (err) {
      setError(err.message);
      setTraceStage("idle");
    } finally {
      setLoading(false);
    }
  };

  const handleCsvSubmit = async (e) => {
    e.preventDefault();
    if (!csvFile) {
      setError("Please choose a CSV file first.");
      return;
    }

    setLoading(true);
    setError("");
    setTraceStage("mapping");

    try {
      const formData = new FormData();
      formData.append("file", csvFile);

      const response = await fetch(`${API_BASE}/predict-csv`, {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "CSV prediction failed.");
      }

      setCsvResults(data);
      setTraceStage("scored");
    } catch (err) {
      setError(err.message);
      setTraceStage("idle");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSampleCsv = () => {
    const headers = features.map((f) => f.label).join(",");
    const row = features.map((f) => SAMPLE_VALUES[f.label] ?? "0").join(",");
    const blob = new Blob([`${headers}\n${row}\n`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sample_company_financials_usd_millions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getRiskLevel = (prob) => {
    if (prob >= 50) return "high";
    if (prob >= 20) return "medium";
    return "low";
  };

  return (
    <div>
      {/* Top Corporate Header */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">CS</div>
            <div>
              <h1>Corporate Solvency Intelligence</h1>
              <p>Enterprise Bankruptcy Risk Assessment Platform</p>
            </div>
          </div>

          <div className="status-pill">
            <span className={`status-dot ${apiOnline ? "online" : "offline"}`} />
            <span>{apiOnline ? "System Online" : "Backend Offline (Port 8000)"}</span>
          </div>
        </div>
      </header>

      <main className="container">
        {/* Mode Tabs & Quick Utilities */}
        <div className="controls-bar">
          <div className="tabs" role="tablist">
            <button
              type="button"
              className={`tab-btn ${mode === "manual" ? "active" : ""}`}
              onClick={() => {
                setMode("manual");
                setError("");
              }}
            >
              Single Company Entry
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === "csv" ? "active" : ""}`}
              onClick={() => {
                setMode("csv");
                setError("");
              }}
            >
              Batch CSV Upload
            </button>
          </div>

          <div className="quick-actions">
            {mode === "manual" ? (
              <>
                <button type="button" className="btn btn-secondary" onClick={handleLoadSample}>
                  Fill Sample Financials ($M)
                </button>
                <button type="button" className="btn btn-ghost" onClick={handleClearForm}>
                  Clear All
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={handleDownloadSampleCsv}>
                Download CSV Template ($M)
              </button>
            )}
          </div>
        </div>

        {/* Clear Measurement Unit Banner */}
        <div className="unit-banner">
          <div>
            <strong>Measurement Unit:</strong> All 18 financial figures must be entered in{" "}
            <strong>Millions of US Dollars ($M)</strong>.
          </div>
          <span className="unit-example">Example: $250,500,000 → enter 250.5</span>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <div className="workspace-grid">
          {/* Left Primary Input Area */}
          <div>
            {mode === "manual" ? (
              <form className="card" onSubmit={handleManualSubmit}>
                <div className="card-header">
                  <h2>Company Financial Statements</h2>
                  <span>All values in Millions of USD ($M)</span>
                </div>

                <div className="card-body">
                  {FEATURE_SECTIONS.map((section) => (
                    <div className="section-block" key={section.title}>
                      <div className="section-title">{section.title}</div>
                      <div className="fields-grid">
                        {section.codes.map((code) => {
                          const item = featureByCode[code];
                          if (!item) return null;
                          return (
                            <div className="field-group" key={code}>
                              <div className="field-label-row">
                                <label className="field-label" htmlFor={code}>
                                  {item.label}
                                </label>
                                <span className="code-badge">
                                  {code} · {item.unit || "$M"}
                                </span>
                              </div>
                              <input
                                id={code}
                                type="number"
                                step="any"
                                required
                                className="field-input"
                                placeholder="0.00 ($M)"
                                value={formValues[item.label] ?? ""}
                                onChange={(e) => handleInputChange(item.label, e.target.value)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="form-footer">
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                      {loading ? "Evaluating Solvency..." : "Run Bankruptcy Assessment"}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="card">
                <div className="card-header">
                  <h2>Batch CSV Statement Upload</h2>
                  <span>All values in Millions of USD ($M)</span>
                </div>

                <form className="card-body" onSubmit={handleCsvSubmit}>
                  <div
                    className={`dropzone ${isDragging ? "dragover" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) {
                        setCsvFile(dropped);
                        setError("");
                      }
                    }}
                    onClick={() => document.getElementById("csv-file-input").click()}
                  >
                    <div className="dropzone-icon">CSV</div>
                    <h3>Drop your financial CSV here, or click to browse</h3>
                    <p>
                      Include all 18 metrics in <strong>Millions of USD ($M)</strong> using standard labels
                      (e.g., Current Assets, Net Income) or X1–X18 headers.
                    </p>
                    <input
                      id="csv-file-input"
                      type="file"
                      accept=".csv"
                      hidden
                      onChange={(e) => {
                        setCsvFile(e.target.files?.[0] || null);
                        setError("");
                      }}
                    />
                  </div>

                  {csvFile && (
                    <div className="file-selected">
                      <span>Selected: {csvFile.name}</span>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => {
                          setCsvFile(null);
                          setCsvResults(null);
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <div className="form-footer">
                    <button type="submit" className="btn btn-primary" disabled={loading || !csvFile}>
                      {loading ? "Processing Records..." : "Analyze CSV File"}
                    </button>
                  </div>

                  {csvResults && (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Row #</th>
                            <th>Predicted Status</th>
                            <th>Bankruptcy Probability</th>
                          </tr>
                        </thead>
                        <tbody>
                          {csvResults.predictions.map((row) => (
                            <tr key={row.row}>
                              <td>Company #{row.row}</td>
                              <td>
                                <span
                                  className={`badge ${
                                    row.predicted_status.toLowerCase() === "alive"
                                      ? "badge-alive"
                                      : "badge-failed"
                                  }`}
                                >
                                  {row.predicted_status}
                                </span>
                              </td>
                              <td>{row.bankruptcy_probability.toFixed(2)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </form>
              </div>
            )}
          </div>

          {/* Right Live Execution & Output Column */}
          <aside className="side-stack">
            {mode === "manual" && manualResult && (
              <div className="card result-card">
                <div className="card-header">
                  <h2>Assessment Result</h2>
                  <span>Row #{manualResult.row}</span>
                </div>
                <div className="card-body">
                  <div
                    className={`result-status-box ${
                      manualResult.predicted_status.toLowerCase() === "alive" ? "alive" : "failed"
                    }`}
                  >
                    <div className="result-kicker">Predicted Financial Status</div>
                    <div className="result-headline">{manualResult.predicted_status}</div>
                  </div>

                  <div className="meter-row">
                    <span>Bankruptcy Probability</span>
                    <span>{manualResult.bankruptcy_probability.toFixed(2)}%</span>
                  </div>
                  <div className="meter-track">
                    <div
                      className={`meter-fill ${getRiskLevel(manualResult.bankruptcy_probability)}`}
                      style={{ width: `${Math.min(100, manualResult.bankruptcy_probability)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {mode === "csv" && csvResults && (
              <div className="card result-card">
                <div className="card-header">
                  <h2>Batch Summary</h2>
                  <span>{csvResults.total_records} Records</span>
                </div>
                <div className="card-body">
                  <div className="trace-list">
                    <div className="trace-step done">
                      <span className="trace-num">✓</span>
                      <div>
                        <strong>Total Evaluated:</strong> {csvResults.total_records} companies
                      </div>
                    </div>
                    <div className="trace-step done">
                      <span className="trace-num">A</span>
                      <div>
                        <strong>Alive:</strong>{" "}
                        {
                          csvResults.predictions.filter(
                            (r) => r.predicted_status.toLowerCase() === "alive"
                          ).length
                        }
                      </div>
                    </div>
                    <div className="trace-step done">
                      <span className="trace-num">F</span>
                      <div>
                        <strong>Failed:</strong>{" "}
                        {
                          csvResults.predictions.filter(
                            (r) => r.predicted_status.toLowerCase() !== "alive"
                          ).length
                        }
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Live Pipeline & Label-to-X1..X18 Mapping Inspector */}
            <div className="card">
              <div className="card-header">
                <h2>Feature Mapping &amp; Status</h2>
                <span>Unit: $M USD</span>
              </div>
              <div className="card-body">
                <div className="trace-list">
                  <div className={`trace-step ${Object.keys(formValues).length > 0 || csvFile ? "done" : ""}`}>
                    <span className="trace-num">1</span>
                    <div>
                      <strong>Input Capture ($M USD):</strong>{" "}
                      {mode === "manual"
                        ? `${Object.values(formValues).filter((v) => v !== "").length}/18 fields entered`
                        : csvFile
                        ? csvFile.name
                        : "Waiting for CSV file"}
                    </div>
                  </div>

                  <div className={`trace-step ${traceStage === "mapping" || traceStage === "scored" ? "done" : ""}`}>
                    <span className="trace-num">2</span>
                    <div>
                      <strong>Label Alignment:</strong> Maps company labels into strict X1–X18 feature order.
                    </div>
                  </div>

                  <div className={`trace-step ${traceStage === "scored" ? "done" : ""}`}>
                    <span className="trace-num">3</span>
                    <div>
                      <strong>Risk Scoring:</strong> Evaluates financial metrics and calculates solvency probability.
                    </div>
                  </div>
                </div>

                <div className="mapping-preview">
                  {features.map((f) => (
                    <div className="mapping-row" key={f.code}>
                      <span>{f.label}</span>
                      <code>
                        {f.code} ($M)
                        {mode === "manual" && formValues[f.label] !== undefined && formValues[f.label] !== ""
                          ? ` = ${formValues[f.label]}`
                          : ""}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}