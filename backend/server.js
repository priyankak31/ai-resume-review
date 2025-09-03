// server.js
import express from "express";
import cors from "cors";
import multer from "multer";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import dotenv from "dotenv";
import OpenAI from "openai";
import fs from "fs";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });

// OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Function to extract text from PDF
async function extractTextFromPDF(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const data = await pdfParse(dataBuffer);
  return data.text;
}

// Function to extract text from DOCX
async function extractTextFromDocx(filePath) {
  const { value } = await mammoth.extractRawText({ path: filePath });
  return value;
}

// API route for resume review
app.post("/review-resume", upload.single("resume"), async (req, res) => {
  try {
    const { selectedRole } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    let resumeText = "";

    // Extract text based on file type
    if (file.mimetype === "application/pdf") {
      resumeText = await extractTextFromPDF(file.path);
    } else if (
      file.mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      resumeText = await extractTextFromDocx(file.path);
    } else {
      return res.status(400).json({ error: "Unsupported file format" });
    }

    // Prompt for OpenAI
    const prompt = `
      I have the following resume text:

      ${resumeText}

      Task:
      1. Highlight weak points in the resume.
      2. Score the resume from 0 to 10.
      3. Suggest industry-specific keywords.
      4. Provide a job role–based review for the role of ${selectedRole}.
    `;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    });

    const reviewResult = completion.choices[0].message.content;

    // Clean up uploaded file
    fs.unlinkSync(file.path);

    res.json({ review: reviewResult });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to process resume" });
  }
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
