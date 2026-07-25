import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Hardcoded or environment-based Groq API Key
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

// Schema for structured JSON output
const survivalIndexSchema = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      description: "A visual status message with emojis, e.g., '100% COOKED 💀' or 'SLIGHTLY TOASTED 🍞' or 'SAFE FOR NOW 🛡️'"
    },
    survival_time: {
      type: Type.STRING,
      description: "Sarcastic estimated survival time countdown, e.g., '3 Weeks, 2 Days' or '12 Years, 4 Months'"
    },
    severity_level: {
      type: Type.INTEGER,
      description: "Scale from 1 to 10 of how cooked they are (1 = totally safe, 10 = completely cooked/replaced)"
    },
    roast: {
      type: Type.STRING,
      description: "A brutal, extremely funny, witty 1-2 sentence roast about why AI is taking this exact job."
    },
    advice: {
      type: Type.STRING,
      description: "Short sarcastic, funny 1-line career advice."
    },
    meme_keyword: {
      type: Type.STRING,
      description: "A single search keyword or short phrase for a relevant meme/gif (e.g., 'crying cat', 'burning house', 'chill guy', 'fire', 'screaming', 'sleeping dog', 'coping')"
    }
  },
  required: ["status", "survival_time", "severity_level", "roast", "advice", "meme_keyword"]
};

// API Endpoint to check job survival index
import checkFateHandler from "./api/check-fate";
import giphySearchHandler from "./api/giphy-search";

app.post("/api/check-fate", async (req, res) => {
  try {
    await checkFateHandler(req as any, res as any);
  } catch (error) {
    console.error("Error in handler:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/api/giphy-search", async (req, res) => {
  try {
    await giphySearchHandler(req as any, res as any);
  } catch (error) {
    console.error("Error in handler:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

async function start() {
  // Integrate Vite middleware in development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
});
