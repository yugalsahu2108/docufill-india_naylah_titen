import { useMemo, useState } from "react";
import { extractAadhaarFields } from "./utils/aadhaarParser";
import { amountToIndianWords, formatDate } from "./utils/formatters";
import {
  calculateSalaryBreakup,
  formatSalaryAmount,
  salaryMergeValues,
} from "./utils/salaryCalculator";

const placeholders = [
  "[Name]",
  "[Address]",
  "[dt_tod]",
  "[Gender]",
  "[Designation]",
  "[Mon_CTC]",
  "[In_words]",
  "[DOJ]",
  "[Empid]",
  "[notice_prd]",
];

const emptyForm = {
  name: "",
  address: "",
  gender: "",
  designation: "",
  monCtc: "",
  doj: "",
  empid: "",
  noticePrd: "",
  pfRequired: false,
  hostelRequired: false,
};

function moduleLoadFailed(error) {
  return (
    error instanceof Error &&
    /dynamically imported module|failed to fetch|importing a module script/i.test(
      error.message,
    )
  );
}

function FileUpload({ label, note, accept, file, onChange }) {
  return (
    <label className="upload-card">
      <span className="upload-title">{label}</span>
      <span className="upload-note">{note}</span>
      <input
        type="file"
        accept={accept}
        onChange={(event) => onChange(event.target.files?.[0] || null)}
      />
      <span className={`file-pill ${file ? "selected" : ""}`}>
        {file ? file.name : "Choose file"}
      </span>
    </label>
  );
}

function Input({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder = "",
  required = false,
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type={type}
        name={name}
        value={value}
        placeholder={placeholder}
        required={required}
        onChange={onChange}
      />
    </label>
  );
}

export default function App() {
  const [templateFile, setTemplateFile] = useState(null);
  const [aadhaarImage, setAadhaarImage] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [ocrState, setOcrState] = useState({
    status: "idle",
    progress: 0,
    message: "",
  });
  const [documentError, setDocumentError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const today = formatDate(new Date());
  const salutation =
    form.gender === "Female" ? "Ms." : form.gender === "Male" ? "Mr." : "";
  const inWords = amountToIndianWords(form.monCtc);
  const salaryBreakup = useMemo(
    () =>
      calculateSalaryBreakup(form.monCtc, form.gender, form.doj, {
        pfRequired: form.pfRequired,
        hostelRequired: form.hostelRequired,
      }),
    [form.doj, form.gender, form.hostelRequired, form.monCtc, form.pfRequired],
  );
  const mergeValues = useMemo(
    () => ({
      Name: form.name.trim(),
      Address: form.address.trim(),
      dt_tod: today,
      Gender: salutation,
      Designation: form.designation.trim(),
      Mon_CTC: salaryBreakup
        ? formatSalaryAmount(salaryBreakup.salaryMonthly)
        : "",
      In_words: inWords,
      DOJ: formatDate(form.doj),
      Empid: form.empid.trim(),
      notice_prd: form.noticePrd.trim(),
      "Professional Tax(PT)": "Professional Tax(PT)",
      ...salaryMergeValues(salaryBreakup),
    }),
    [form, inWords, salaryBreakup, salutation, today],
  );

  function updateForm(event) {
    const { checked, name, type, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function selectImage(file) {
    setAadhaarImage(file);
    setOcrState({ status: "idle", progress: 0, message: "" });
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    setImageUrl(file ? URL.createObjectURL(file) : "");
  }

  async function readAadhaar() {
    if (!aadhaarImage) return;
    setOcrState({
      status: "working",
      progress: 0,
      message: "Preparing OCR...",
    });
    let worker;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng", 1, {
        logger: ({ status, progress }) => {
          setOcrState({
            status: "working",
            progress: Math.round((progress || 0) * 100),
            message: status.replaceAll("_", " "),
          });
        },
      });
      const { data } = await worker.recognize(aadhaarImage);
      const extracted = extractAadhaarFields(data.text);
      setForm((current) => ({
        ...current,
        name: extracted.name || current.name,
        address: extracted.address || current.address,
        gender: extracted.gender || current.gender,
      }));
      setOcrState({
        status: "done",
        progress: 100,
        message:
          "Details extracted. Please verify them against the Aadhaar image.",
      });
    } catch (error) {
      setOcrState({
        status: "error",
        progress: 0,
        message: moduleLoadFailed(error)
          ? "The app server is not reachable. Restart the app, refresh this page and try extraction again."
          : "Could not read this image. Try a clearer scan or enter the details manually.",
      });
    } finally {
      if (worker) await worker.terminate();
    }
  }

  async function generateDocument(event) {
    event.preventDefault();
    setDocumentError("");

    setIsGenerating(true);
    try {
      const { renderDocument } = await import("./utils/documentGenerator");
      await renderDocument(templateFile, mergeValues, {
        pfRequired: form.pfRequired,
        hostelRequired: form.hostelRequired,
      });
    } catch (error) {
      const explanation =
        error?.properties?.errors?.[0]?.properties?.explanation;
      const message = error instanceof Error ? error.message : "";
      console.error("DOCX generation failed", error);
      setDocumentError(
        moduleLoadFailed(error)
          ? "The app server is not reachable. Restart the app, refresh this page and generate the DOCX again."
          : explanation ||
              message ||
              "The DOCX template could not be generated. Check the placeholder formatting.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="page">
      <header className="hero">
        <div className="brand">DocuFill India</div>
        <div className="hero-layout">
          <section>
            <p className="eyebrow">Employee document automation</p>
            <h1>Fill a DOCX template using Aadhaar details.</h1>
            <p className="lede">
              Upload your template and an Aadhaar image, review the extracted
              information, add employment data and download a completed
              document.
            </p>
          </section>
          <aside className="privacy">
            <strong>Private by design</strong>
            <p>
              OCR and document generation happen in your browser. Aadhaar data
              is not uploaded by this app.
            </p>
          </aside>
        </div>
      </header>

      <div className="workspace">
        <section className="panel setup">
          <div className="panel-heading">
            <span>01</span>
            <div>
              <h2>Upload files</h2>
              <p>
                Use a `.docx` template and a clear image of the Aadhaar front or
                full scan.
              </p>
            </div>
          </div>

          <div className="uploads">
            <FileUpload
              label="DOCX template"
              note="Your offer letter or form"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              file={templateFile}
              onChange={setTemplateFile}
            />
            <FileUpload
              label="Aadhaar image"
              note="JPG or PNG, clear and upright"
              accept="image/png,image/jpeg,image/webp"
              file={aadhaarImage}
              onChange={selectImage}
            />
          </div>

          {imageUrl && (
            <img
              className="aadhaar-preview"
              src={imageUrl}
              alt="Uploaded Aadhaar preview"
            />
          )}
          <button
            className="secondary"
            type="button"
            onClick={readAadhaar}
            disabled={!aadhaarImage || ocrState.status === "working"}
          >
            {ocrState.status === "working"
              ? "Reading Aadhaar..."
              : "Extract Aadhaar details"}
          </button>
          {ocrState.status === "working" && (
            <progress max="100" value={ocrState.progress} />
          )}
          {ocrState.message && (
            <p className={`status ${ocrState.status}`}>{ocrState.message}</p>
          )}

          <div className="template-help">
            <h3>Template placeholders</h3>
            <p>
              Insert these tokens in the DOCX wherever values should appear:
            </p>
            <div className="tokens">
              {placeholders.map((placeholder) => (
                <code key={placeholder}>{placeholder}</code>
              ))}
            </div>
            <p className="fine-print">
              `[Gender]` produces Mr. or Ms. `(In_words)` is also accepted.
              Annexure I values in your existing template are calculated
              automatically from monthly salary.
            </p>
          </div>
        </section>

        <form className="panel form-panel" onSubmit={generateDocument}>
          <div className="panel-heading">
            <span>02</span>
            <div>
              <h2>Review and complete</h2>
              <p>
                OCR can make mistakes. Confirm identity details before
                generating.
              </p>
            </div>
          </div>

          <h3 className="section-label">From Aadhaar</h3>
          <div className="form-grid">
            <Input
              label="Full name"
              name="name"
              value={form.name}
              onChange={updateForm}
              placeholder="Employee name"
              required
            />
            <label className="field">
              <span>Gender</span>
              <select
                name="gender"
                value={form.gender}
                onChange={updateForm}
                required
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </label>
            <label className="field full">
              <span>Address</span>
              <textarea
                name="address"
                value={form.address}
                onChange={updateForm}
                placeholder="Address as on Aadhaar"
                required
              />
            </label>
          </div>

          <h3 className="section-label">Employment details</h3>
          <div className="form-grid">
            <Input
              label="Designation"
              name="designation"
              value={form.designation}
              onChange={updateForm}
              placeholder="Software Engineer"
              required
            />
            <Input
              label="Employee ID"
              name="empid"
              value={form.empid}
              onChange={updateForm}
              placeholder="EMP-001"
              required
            />
            <Input
              label="Monthly salary (INR)"
              name="monCtc"
              type="number"
              value={form.monCtc}
              onChange={updateForm}
              placeholder="50000"
              required
            />
            <Input
              label="Date of joining"
              name="doj"
              type="date"
              value={form.doj}
              onChange={updateForm}
              required
            />
            <Input
              label="Notice period"
              name="noticePrd"
              value={form.noticePrd}
              onChange={updateForm}
              placeholder="Two months"
              required
            />
            <div className="choice-group">
              <label className="choice">
                <input
                  type="checkbox"
                  name="pfRequired"
                  checked={form.pfRequired}
                  onChange={updateForm}
                />
                <span>PF required</span>
              </label>
              <label className="choice">
                <input
                  type="checkbox"
                  name="hostelRequired"
                  checked={form.hostelRequired}
                  onChange={updateForm}
                />
                <span>Hostel required (INR 1,500 monthly deduction)</span>
              </label>
            </div>
          </div>

          <div className="computed">
            <div>
              <span>Today's date</span>
              <strong>{today}</strong>
            </div>
            <div>
              <span>Salutation</span>
              <strong>{salutation || "-"}</strong>
            </div>
            <div>
              <span>Professional Tax (monthly / annual)</span>
              <strong>
                {salaryBreakup
                  ? `${formatSalaryAmount(salaryBreakup.ptMonthly)} / ${formatSalaryAmount(salaryBreakup.ptAnnual)}`
                  : "-"}
              </strong>
            </div>
            <div>
              <span>Provident Fund (monthly / annual)</span>
              <strong>
                {salaryBreakup && form.pfRequired
                  ? `${formatSalaryAmount(salaryBreakup.pfMonthly)} / ${formatSalaryAmount(salaryBreakup.pfAnnual)}`
                  : "Not included"}
              </strong>
            </div>
            <div>
              <span>Hostel deduction (monthly / annual)</span>
              <strong>
                {salaryBreakup && form.hostelRequired
                  ? `${formatSalaryAmount(salaryBreakup.hostelMonthly)} / ${formatSalaryAmount(salaryBreakup.hostelAnnual)}`
                  : "Not included"}
              </strong>
            </div>
            <div>
              <span>Net payable (monthly)</span>
              <strong>
                {salaryBreakup
                  ? formatSalaryAmount(salaryBreakup.netPayableMonthly)
                  : "-"}
              </strong>
            </div>
            <div>
              <span>Total CTC (monthly)</span>
              <strong>
                {salaryBreakup
                  ? formatSalaryAmount(salaryBreakup.totalCtcMonthly)
                  : "-"}
              </strong>
            </div>
            <div className="wide">
              <span>Monthly salary in words</span>
              <strong>{inWords || "-"}</strong>
            </div>
          </div>

          {documentError && <p className="status error">{documentError}</p>}
          <button className="primary" type="submit" disabled={isGenerating}>
            {isGenerating ? "Generating..." : "Generate DOCX"}
          </button>
        </form>
      </div>
    </main>
  );
}
