"use client";

import { useState, type ChangeEvent } from "react";

const fields = [
  ["name", "Full legal name", "text", "Enter your first and last name exactly as printed on your driver licence."],
  ["mobile", "Mobile number", "tel", "Use a number we can reach you on, for example 0412 345 678."],
  ["email", "Email address", "email", "Enter an email address you check. Leave blank if you do not have one."],
  ["dateOfBirth", "Date of birth", "date", "Use the date picker. Check that the day, month, and year match your ID."],
  ["address", "Residential address", "text", "Enter your full home address, including unit number, street, suburb, state, and postcode."],
  ["licenceNumber", "Driver licence number", "text", "Copy the licence number carefully. Do not enter your driver card number unless it is labelled as the licence number."],
  ["licenceState", "Licence state", "text", "Enter the state or territory that issued your licence, for example VIC or NSW."],
  ["licenceExpiry", "Licence expiry", "date", "Use the expiry date printed on your licence, not the issue date."],
  ["rideshareAccreditation", "Rideshare accreditation number", "text", "Enter your rideshare accreditation or driver accreditation number. Leave blank if you do not have one."],
  ["rideshareAccreditationExpiry", "Rideshare accreditation expiry", "date", "Use the expiry date on your accreditation. Leave blank if it does not apply."],
  ["abn", "ABN (if applicable)", "text", "Enter your 11-digit Australian Business Number. Leave blank if you do not have an ABN."],
  ["emergencyContact", "Emergency contact name and phone", "text", "Enter someone we can contact in an emergency, including their name and phone number, for example Jane Smith - 0412 345 678."],
] as const;

type DriverField = (typeof fields)[number][0];
type DriverInfo = Partial<Record<DriverField, string>>;

interface Props {
  onSaved: () => Promise<void>;
}

function downloadForm() {
  const fieldsHtml = fields.map(([key, label, type, hint]) =>
    `<label>${label}${key === "name" || key === "mobile" ? " *" : ""}<input name="${key}" type="${type}" ${key === "name" || key === "mobile" ? "required" : ""}><small class="hint">${hint}</small></label>`,
  ).join("\n");
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Motion Drive New Driver Details</title><style>body{font:16px Arial;max-width:760px;margin:40px auto;padding:0 20px;color:#172033}h1{color:#173b70}label{display:block;margin:22px 0;font-weight:600}input{display:block;width:100%;box-sizing:border-box;padding:11px;margin-top:6px;border:1px solid #9aa7b8;border-radius:5px;font:inherit}.hint{display:block;margin-top:6px;color:#536174;font-size:14px;font-weight:400}button{padding:12px 18px;background:#174f9c;color:white;border:0;border-radius:5px;font:inherit;cursor:pointer}.note{background:#eef4fc;padding:14px;border-radius:5px}small{color:#536174}.required{color:#a12622}</style><h1>New driver personal information</h1><p class="note"><b>Before you start:</b> Please complete this form yourself. Fields marked * are required. Use the date picker for dates and copy details carefully from your documents. If a field says it is optional or does not apply, you may leave it blank.</p><p>After completing the form, select <b>Download completed form</b>. This saves a file named <b>driver-information.json</b>. Send that file back to Motion Drive so the administrator can review it and create your driver record. Do not rename or edit the downloaded file.</p><form id="driver-form">${fieldsHtml}<button>Download completed form</button></form><p><small>Your details are used to set up your driver record. Only provide accurate information.</small></p><script>document.getElementById('driver-form').addEventListener('submit',function(e){e.preventDefault();const data={format:'motion-drive-driver-info',version:1,fields:{}};new FormData(this).forEach((v,k)=>data.fields[k]=String(v).trim());const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='driver-information.json';a.click();URL.revokeObjectURL(a.href)})</script></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "Motion-Drive-New-Driver-Form.html";
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function DriverInfoHandoff({ onSaved }: Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ fields: DriverInfo } | null>(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0] ?? null;
    setSelectedFile(file);
    setPreview(null);
    setMessage("");
    if (!file) return;
    try {
      const body: unknown = JSON.parse(await file.text());
      if (!body || typeof body !== "object") throw new Error();
      const data = body as { format?: string; version?: number; driverId?: string; fields?: Record<string, unknown> };
      if (data.format !== "motion-drive-driver-info" || data.version !== 1 || data.driverId || !data.fields) {
        throw new Error("This is not a valid new driver form. Download a fresh form and upload its completed JSON file.");
      }
      const values: DriverInfo = {};
      for (const [key] of fields) {
        const value = data.fields[key];
        if (typeof value === "string" && value.trim()) values[key] = value.trim();
      }
      if (!values.name || !values.mobile) throw new Error("The returned form must include the driver's name and mobile number.");
      setPreview({ fields: values });
    } catch (error) {
      setMessage(error instanceof Error && error.message ? error.message : "Could not read this form. Upload the completed driver-information.json file.");
    }
  }

  async function saveReturnedForm() {
    if (!preview) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch("/api/drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(preview.fields),
      });
      const body = await response.json() as { error?: string; details?: string };
      if (!response.ok) throw new Error([body.error, body.details].filter(Boolean).join(" ") || "Could not save driver information.");
      setMessage(`New driver ${preview.fields.name} was added to the register.`);
      setPreview(null);
      setSelectedFile(null);
      const input = document.getElementById("returned-driver-form") as HTMLInputElement | null;
      if (input) input.value = "";
      await onSaved();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save driver information.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="profile-card driver-handoff" aria-labelledby="driver-handoff-title">
    <h2 id="driver-handoff-title">Driver completed information</h2>
    <p>Download a blank form for a new driver to complete offline. Upload the returned file to review the details and create the driver record.</p>
    <div className="driver-handoff__steps">
      <button className="button button--secondary" type="button" onClick={downloadForm}>1. Download new driver form</button>
    </div>
    <label className="driver-handoff__upload">2. Upload returned completed form
      <input id="returned-driver-form" type="file" accept=".json,application/json" onChange={(event) => void readFile(event)} />
    </label>
    {preview ? <div className="driver-handoff__review">
      <h3>Review new driver information</h3>
      <dl>{fields.filter(([key]) => preview.fields[key]).map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{preview.fields[key]}</dd></div>)}</dl>
      <button className="button button--primary" type="button" disabled={saving} onClick={() => void saveReturnedForm()}>{saving ? "Saving…" : "Confirm and save driver information"}</button>
    </div> : null}
    {message ? <p role="status" className="driver-handoff__message">{message}</p> : null}
    {selectedFile && !preview && !message ? <p>{selectedFile.name}</p> : null}
  </section>;
}
