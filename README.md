# DocuFill India

A browser-based React application that extracts `Name`, `Address`, and `Gender` from an Aadhaar image, combines them with employee details, calculates Annexure I salary breakup values, and replaces placeholders in an uploaded DOCX template.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, upload a `.docx` template and an Aadhaar image, run extraction, verify the values, complete the employment fields, and generate the document.

## Template placeholders

Use these placeholders in the Word template:

| Placeholder | Value |
| --- | --- |
| `[Name]` | Extracted and reviewed name |
| `[Address]` | Extracted and reviewed address |
| `[dt_tod]` | Today's date in `DD/MM/YYYY` format |
| `[Gender]` | `Mr.` for male or `Ms.` for female |
| `[Designation]` | User-entered designation |
| `[Mon_CTC]` | Monthly salary formatted in INR |
| `[In_words]` | Monthly salary in Indian currency words |
| `[DOJ]` | Date of joining in `DD/MM/YYYY` format |
| `[Empid]` | User-entered employee ID |
| `[notice_prd]` | User-entered notice period |

The legacy placeholder `(In_words)` is also converted when it appears in a template. Values in the supplied Annexure I table are normalized automatically during generation. In the supplied letter, `one month notice` in the Term clause is replaced from the entered `[notice_prd]` value automatically.

## Annexure I calculations

Entered monthly salary is `"A" Total fixed` and is split into Basic `50%`, HRA `30%`, Medical Allowance `10%`, Conveyance Allowance `10%`, and Special Allowance `0`.

| Item | Calculation |
| --- | --- |
| Professional Tax (male) | `200` monthly, `300` when the joining month is February; annual total `2,500` |
| Professional Tax (female) | Same PT amounts only when monthly salary is at least `25,000`; otherwise `0` |
| Provident Fund | Minimum of `Basic x 12%` and `1,800` monthly |
| Gratuity | `Basic x 4.81%` monthly |
| Mediclaim | `500` monthly / `6,000` annually |

When **PF required** is selected, PF is included in both deduction section B and employer-contribution section C. When it is not selected, PF rows are removed. When **Hostel required** is selected, a `1,500` monthly / `18,000` annual hostel deduction row is added in section B.

Calculated amounts use the salary table rule: decimals of `.6` or higher are rounded up; decimals below `.6` are rounded down. The application calculates deductions, net payable, and total cost to company from these components. `[Mon_CTC]` is generated without a currency symbol.

## Troubleshooting a template

Validate a DOCX through the same replacement engine:

```bash
npm run check:template -- /path/to/template.docx
```

When running locally, keep `npm run dev` running while using the page. OCR and DOCX generation are loaded when their buttons are clicked; an already-open browser page cannot load them if the local server has been stopped.

## Privacy

OCR and DOCX generation run in the browser. The application does not send Aadhaar images or extracted details to an application server. Tesseract may download its OCR runtime/language asset when OCR is first used.
