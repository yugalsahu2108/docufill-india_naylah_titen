const excludedNameText =
  /government|india|aadhaar|aadhar|unique|identification|authority|address|dob|year of birth|male|female|download|issue|vid|enrol/i;

const addressMarker = /\b(?:address|addr|adress|addre?s?s?)\b\s*[:\-]?/i;

const relationMarker =
  /\b(?:s\/o|d\/o|w\/o|c\/o|son of|daughter of|wife of|care of)\b\s*[:\-]?/i;

function cleanLine(line) {
  return line
    .replace(/[|]/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function cleanAddress(lines) {
  return lines
    .join(", ")
    .replace(/^to\s*,?/i, "")
    .replace(addressMarker, "")
    .replace(/,\s*,/g, ",")
    .replace(/[^\x20-\x7E,]/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/[,\s]+$/, "")
    .trim();
}

export function extractAadhaarFields(text) {
  const lines = text.split(/\r?\n/).map(cleanLine).filter(Boolean);

  console.log("OCR LINES:", lines);

  // ---------------- GENDER ----------------
  const fullText = lines.join(" ");

  let gender = "";

  if (/\bfemale\b/i.test(fullText)) {
    gender = "Female";
  } else if (/\bmale\b/i.test(fullText)) {
    gender = "Male";
  }

  // ---------------- NAME ----------------
  const dobIndex = lines.findIndex((line) =>
    /\b(?:dob|date of birth|yob|year of birth)\b/i.test(line),
  );

  let name = "";

  if (dobIndex > 0) {
    for (let index = dobIndex - 1; index >= 0; index -= 1) {
      const candidate = lines[index].replace(/[^a-zA-Z .'-]/g, "").trim();

      if (candidate.length > 2 && !excludedNameText.test(candidate)) {
        name = candidate;
        break;
      }
    }
  }

  // ---------------- ADDRESS ----------------
  let addressIndex = lines.findIndex((line) => addressMarker.test(line));

  // fallback using relation markers
  if (addressIndex < 0) {
    addressIndex = lines.findIndex((line) => relationMarker.test(line));
  }

  // fallback using "To"
  if (addressIndex < 0) {
    addressIndex = lines.findIndex((line) => /^to$/i.test(line));
  }

  let address = "";

  if (addressIndex >= 0) {
    const addressLines = [];

    for (let index = addressIndex; index < lines.length; index += 1) {
      const line = lines[index];

      // STOP CONDITIONS
      if (
        /\b\d{4}\s?\d{4}\s?\d{4}\b/.test(line) ||
        /\bVID\b/i.test(line) ||
        /signature/i.test(line) ||
        /your aadhaar/i.test(line) ||
        /government of india/i.test(line) ||
        /\bdob\b/i.test(line) ||
        /\bmale\b|\bfemale\b/i.test(line)
      ) {
        break;
      }

      // skip unwanted lines
      if (/unique identification authority|uidai/i.test(line)) {
        continue;
      }

      addressLines.push(line);

      // stop after mobile number
      if (/mobile\s*[:\-]?\s*\d+/i.test(line)) {
        break;
      }
    }

    address = cleanAddress(addressLines);
  }

  return {
    name,
    address,
    gender,
  };
}
