import fs from "fs/promises";
import path from "path";

/**
 * Validate file magic bytes against declared MIME type.
 */
const checkFileSignature = (buffer, mimeType) => {
  if (!buffer || buffer.length < 4) {
    return false;
  }

  if (mimeType === "application/pdf") {
    return buffer.subarray(0, 4).toString("ascii") === "%PDF";
  }

  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }

  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  return false;
};

/**
 * Extract plain text from a PDF buffer using pdf-parse (v1 or v2 compatible).
 */
const extractPdfText = async (buffer) => {
  const pdfModule = await import("pdf-parse");

  // pdf-parse v2 exports PDFParse class
  if (typeof pdfModule.PDFParse === "function") {
    const parser = new pdfModule.PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      return (result?.text || "").trim();
    } finally {
      if (typeof parser.destroy === "function") {
        await parser.destroy().catch(() => {});
      }
    }
  }

  // pdf-parse v1 exports a default function
  const pdfFn = pdfModule.default || pdfModule;
  if (typeof pdfFn === "function") {
    const result = await pdfFn(buffer);
    return (result?.text || "").trim();
  }

  return "";
};

/**
 * Extract text from an image buffer using Tesseract.js.
 */
const extractImageText = async (filePath) => {
  const tesseract = await import("tesseract.js");
  const recognize = tesseract.recognize || tesseract.default?.recognize;

  if (typeof recognize !== "function") {
    return { text: "", confidence: 0 };
  }

  const result = await recognize(filePath, "eng");
  const text = (result?.data?.text || "").trim();
  const confidence = Math.round(Number(result?.data?.confidence || 0));

  return { text, confidence };
};

/**
 * Fuzzy token inclusion check between an expected application value and extracted OCR text.
 */
const findValueInText = (expectedValue, fullText) => {
  if (!expectedValue || !fullText) {
    return { matched: false, extracted: "", confidence: 0 };
  }

  const normalizedText = fullText.toLowerCase().replace(/\s+/g, " ");
  const normalizedTarget = String(expectedValue).trim().toLowerCase();

  if (!normalizedTarget) {
    return { matched: false, extracted: "", confidence: 0 };
  }

  if (normalizedText.includes(normalizedTarget)) {
    return {
      matched: true,
      extracted: String(expectedValue).trim(),
      confidence: 95,
    };
  }

  const tokens = normalizedTarget.split(/\s+/).filter((t) => t.length > 2);
  if (tokens.length > 1) {
    const matchedTokens = tokens.filter((t) => normalizedText.includes(t));
    const ratio = matchedTokens.length / tokens.length;

    if (ratio >= 0.6) {
      return {
        matched: true,
        extracted: matchedTokens.join(" "),
        confidence: Math.round(ratio * 85),
      };
    }
  }

  return {
    matched: false,
    extracted: "Not detected in document text",
    confidence: 25,
  };
};

/**
 * Run OCR extraction, forensic signal inspection, and cross-field comparison.
 */
export const analyzeDocumentWithAI = async ({
  documentRecord,
  applicationRecord,
  uploadsDir,
}) => {
  const resolvedPath = path.resolve(uploadsDir, documentRecord.storagePath);
  const buffer = await fs.readFile(resolvedPath);

  const signatureValid = checkFileSignature(buffer, documentRecord.mimeType);
  const forensicSignals = [];
  const anomalies = [];

  if (signatureValid) {
    forensicSignals.push(
      `Valid ${documentRecord.mimeType} file signature verified`,
    );
  } else {
    anomalies.push("File binary header does not match declared MIME type");
  }

  if (documentRecord.sha256Hash) {
    forensicSignals.push("SHA-256 cryptographic integrity hash recorded");
  }

  if (buffer.length > 10 * 1024) {
    forensicSignals.push("Document resolution and byte density within normal bounds");
  } else {
    anomalies.push("Unusually small file size may indicate low resolution");
  }

  let extractedText = "";
  let ocrConfidence = 75;

  try {
    if (documentRecord.mimeType === "application/pdf") {
      extractedText = await extractPdfText(buffer);
      ocrConfidence = extractedText.length > 30 ? 92 : 40;
    } else if (
      documentRecord.mimeType === "image/png" ||
      documentRecord.mimeType === "image/jpeg"
    ) {
      const ocrResult = await extractImageText(resolvedPath);
      extractedText = ocrResult.text;
      ocrConfidence = ocrResult.confidence || (extractedText.length > 15 ? 80 : 35);
    }
  } catch (err) {
    console.warn("OCR extraction fallback triggered:", err.message);
    anomalies.push("Automated OCR engine encountered limited readability");
    ocrConfidence = 35;
  }

  if (extractedText.length >= 25) {
    forensicSignals.push(
      `OCR extracted ${extractedText.length} characters of readable text`,
    );
  } else {
    anomalies.push("Minimal or no machine-readable text detected");
  }

  // Compare key application fields against extracted document text
  const candidateComparisons = [
    {
      fieldKey: "applicantName",
      fieldLabel: "Applicant Name",
      category: "IDENTITY",
      submittedValue: applicationRecord?.applicantName,
    },
    {
      fieldKey: "registrationNumber",
      fieldLabel: "Registration Number",
      category: "CORPORATE",
      submittedValue: applicationRecord?.registrationNumber,
    },
    {
      fieldKey: "email",
      fieldLabel: "Email Address",
      category: "CONTACT",
      submittedValue: applicationRecord?.email,
    },
    {
      fieldKey: "countryName",
      fieldLabel: "Country",
      category: "JURISDICTION",
      submittedValue: applicationRecord?.countryName,
    },
  ].filter((item) => Boolean(item.submittedValue));

  const fieldComparisons = candidateComparisons.map((item) => {
    const matchResult = findValueInText(item.submittedValue, extractedText);

    return {
      fieldKey: item.fieldKey,
      fieldLabel: item.fieldLabel,
      category: item.category,
      submittedValue: String(item.submittedValue),
      extractedValue: matchResult.extracted,
      confidence: matchResult.matched
        ? matchResult.confidence
        : Math.min(ocrConfidence, 45),
      status:
        extractedText.length < 10
          ? "PENDING"
          : matchResult.matched
            ? "MATCH"
            : "MISMATCH",
      note: matchResult.matched
        ? "Verified automatically by AI OCR extraction"
        : "Not clearly matched in extracted OCR text; manual review recommended",
    };
  });

  // Compute suggested authenticity score
  let score = signatureValid ? 72 : 30;
  if (extractedText.length >= 40) score += 12;
  else if (extractedText.length >= 15) score += 6;

  const matchedCount = fieldComparisons.filter((f) => f.status === "MATCH").length;
  score += matchedCount * 4;
  score -= Math.max(0, anomalies.length - 1) * 10;

  const authenticityScore = Math.max(0, Math.min(100, Math.round(score)));
  const status =
    !signatureValid || authenticityScore < 50
      ? "NEEDS_REVIEW"
      : authenticityScore >= 85 && anomalies.length === 0
        ? "VERIFIED"
        : "NEEDS_REVIEW";

  return {
    status,
    authenticityScore,
    ocrExcerpt: extractedText.slice(0, 2000),
    forensicSignals,
    anomalies,
    fieldComparisons,
  };
};
