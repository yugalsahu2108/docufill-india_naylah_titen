import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import { saveAs } from "file-saver";
import { normalizeCompatibilityTags } from "./templateNormalizer";

export async function renderDocument(templateFile, data, options = {}) {
  let buffer;

  // If user uploaded template
  if (templateFile) {
    buffer = await templateFile.arrayBuffer();
  } else {
    // Use default template from public/templates/default.docx
    const response = await fetch("/templates/default.docx");

    if (!response.ok) {
      throw new Error("Default template not found");
    }

    buffer = await response.arrayBuffer();
  }

  const zip = new PizZip(buffer);

  normalizeCompatibilityTags(zip, options);

  const document = new Docxtemplater(zip, {
    delimiters: { start: "[", end: "]" },
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: () => "",
  });

  document.render(data);

  const output = document.getZip().generate({
    type: "blob",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });

  const filename = `${(data.Empid || data.Name || "employee").replace(
    /[^a-z0-9_-]+/gi,
    "_",
  )}_generated.docx`;

  saveAs(output, filename);
}
