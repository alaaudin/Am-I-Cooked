import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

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
      description: "Provide a brutal, extremely funny, witty 1-2 sentence roast about why AI is taking this exact job."
    },
    advice: {
      type: Type.STRING,
      description: "Provide short sarcastic, funny 1-line career advice."
    },
    meme_keyword: {
      type: Type.STRING,
      description: "Provide a single search keyword or short phrase for a relevant meme/gif (e.g., 'crying cat', 'burning house', 'chill guy', 'fire', 'screaming', 'sleeping dog', 'coping')"
    }
  },
  required: ["status", "survival_time", "severity_level", "roast", "advice", "meme_keyword"]
};

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { jobTitle } = req.body;

  if (!jobTitle || typeof jobTitle !== "string" || jobTitle.trim() === "") {
    return res.status(400).json({ error: "Please enter a valid job title." });
  }

  const rawJobTitle = jobTitle.trim();
  const sanitizedJobTitle = rawJobTitle.length > 120 ? rawJobTitle.slice(0, 120) + "..." : rawJobTitle;

  const prompt = `Analyze the job title: "${sanitizedJobTitle}".
Assess how susceptible this profession is to automation, AI, and large language models.
Provide a structured assessment adhering to the schema.
Keep the tone ultra extreme, brutally honest, incredibly witty, and highly sarcastic. Deliver a short, devastating, absolutely filthy and ruthless 1-sentence roast explaining EXACTLY how AI (like LLMs or robotics) is replacing them. Keep it brief but deadly.
CRITICAL: You MUST use the exact spelling of the job title "${sanitizedJobTitle}" in your roast. Do not misspell it (e.g. do not write 'Plots' instead of 'Pilots').
Language: English. Include modern internet humor and emojis.`;

  const activeGroqKey = req.body.groqApiKey || GROQ_API_KEY;

  if (activeGroqKey && activeGroqKey !== "YOUR_GROQ_API_KEY_HERE" && activeGroqKey.trim() !== "") {
    try {
      console.log(`[Proxy] Routing request to Groq API using job: "${sanitizedJobTitle}"`);
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${activeGroqKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: `You are an AI job survival analyzer. Your goal is to absolutely obliterate the user's hope for their career by explaining how real-world AI is replacing them. CRITICAL RULE: ALWAYS write "AI" or "Artificial Intelligence", NEVER output "A" as a typo for AI. Always spell the user's job title perfectly. You output strictly structured JSON matching the following schema. No markdown formatting, no conversational prelude, just JSON.
Schema:
{
  "status": "e.g., 100% COOKED 💀 or SLIGHTLY TOASTED 🍞 or SAFE FOR NOW 🛡️",
  "survival_time": "e.g., 3 Weeks",
  "severity_level": integer between 1 and 10 (1 = totally safe, 10 = completely cooked/replaced),
  "roast": "Provide a very short, ultra-extreme, absolutely ruthless 1-sentence roast about why AI is taking this exact job. Be as dirty, brutal, and mean as possible.",
  "advice": "Provide short sarcastic 1-line career advice.",
  "meme_keyword": "Provide a search keyword for a relevant meme/gif"
}`
            },
            {
              role: "user",
              content: prompt
            }
          ],
          response_format: { type: "json_object" },
          temperature: 0.9
        })
      });

      if (!response.ok) {
        throw new Error(`Groq API returned status ${response.status}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        if (parsed.roast) {
          // Strictly fix standalone "A" being used instead of "AI"
          parsed.roast = parsed.roast.replace(/\bA\b(?=\s+(will|is|can|could|has|takes|replaces|is being|already|literally|does|doesn't|don't|did|didn't|always|never|just|might|may|must|should|would|shall|ought|to|be|am|are|was|were|be|been|being|have|has|had|do|does|did|can|could|shall|should|will|would|may|might|must)\b)/g, "AI");
          
          // STRICT FIX: Ensure exact job title is used. If it hallucinated a plural or misspelled word at the start, fix it.
          const jobRegex = new RegExp(sanitizedJobTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), "i");
          if (!jobRegex.test(parsed.roast)) {
             // If the exact job title is missing, prepend it or replace the first word if it looks like a typo
             const firstWord = parsed.roast.split(" ")[0];
             // Simple heuristic: just inject it if missing
             if (firstWord.length > 2 && !parsed.roast.toLowerCase().includes("you")) {
               parsed.roast = \`\${sanitizedJobTitle}s: \${parsed.roast}\`;
             } else {
               parsed.roast = parsed.roast.replace(/^([A-Z][a-z]+s?\b)/, \`\${sanitizedJobTitle}s\`);
             }
          }
        }
        return res.status(200).json({ ...parsed, provider: "groq" });
      }
    } catch (groqError: any) {
      console.error("[Proxy] Groq API call failed, falling back to Gemini:", groqError.message);
    }
  }

  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const maxRetries = 2;
  let currentDelay = 1000;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[Proxy] Routing request to Gemini API (gemini-3.6-flash) - Attempt ${attempt} of ${maxRetries} using job: "${sanitizedJobTitle}"`);
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an AI job survival analyzer. Your goal is to absolutely obliterate the user's hope for their career by explaining how real-world AI is replacing them. Use specific real-world tools and AI agents to justify why they are cooked. Be ultra extreme, brutal, witty, sarcastic, slightly cynical, and brutally honest. CRITICAL RULE: ALWAYS write 'AI' or 'Artificial Intelligence', NEVER output 'A' as a typo for AI. Always spell the user's job title perfectly.",
          responseMimeType: "application/json",
          responseSchema: survivalIndexSchema,
          temperature: 0.95
        }
      });

      const text = response.text;
      if (!text) {
        throw new Error("No response text from Gemini API");
      }

      const parsed = JSON.parse(text);
      if (parsed.roast) {
        parsed.roast = parsed.roast.replace(/\bA\b(?=\s+(will|is|can|could|has|takes|replaces|is being|already|literally|does|doesn't|don't|did|didn't|always|never|just|might|may|must|should|would|shall|ought|to|be|am|are|was|were|be|been|being|have|has|had|do|does|did|can|could|shall|should|will|would|may|might|must)\b)/g, "AI");
        
        const jobRegex = new RegExp(sanitizedJobTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), "i");
        if (!jobRegex.test(parsed.roast)) {
           const firstWord = parsed.roast.split(" ")[0];
           if (firstWord.length > 2 && !parsed.roast.toLowerCase().includes("you")) {
             parsed.roast = \`\${sanitizedJobTitle}s: \${parsed.roast}\`;
           } else {
             parsed.roast = parsed.roast.replace(/^([A-Z][a-z]+s?\b)/, \`\${sanitizedJobTitle}s\`);
           }
        }
      }
      return res.status(200).json({ ...parsed, provider: "gemini" });

    } catch (geminiError: any) {
      console.error(`[Proxy] Gemini API call (attempt ${attempt}) failed:`, geminiError.message || geminiError);
      
      if (attempt < maxRetries) {
        console.log(`[Proxy] Retrying Gemini call in ${currentDelay}ms...`);
        await delay(currentDelay);
        currentDelay *= 2; 
      }
    }
  }

  console.log(`[Proxy] All live AI providers failed or are overloaded. Triggering local backup analyzer for: "${sanitizedJobTitle}"`);
  
  const lowercaseJob = sanitizedJobTitle.toLowerCase();
  let status = "75% COOKED 🍞";
  let severity = 7;
  let roast = `A neural network with a cheaper electricity bill is already drafting prompt replacement scripts for your role.`;
  let advice = "Learn to prompt the model that's about to replace you.";
  let memeKeyword = "crying computer";

  if (lowercaseJob.includes("dev") || lowercaseJob.includes("program") || lowercaseJob.includes("engineer") || lowercaseJob.includes("code")) {
    status = "95% COOKED 💀";
    severity = 9;
    roast = `Why spend hours debugging when a 15-sentence prompt can generate slightly buggy code instantly for free? Your commits are now training data.`;
    advice = "Start building an app about being cooked by AI before that is automated too.";
    memeKeyword = "burning computer";
  } else if (lowercaseJob.includes("design") || lowercaseJob.includes("art") || lowercaseJob.includes("draw")) {
    status = "90% TOASTED 🎨";
    severity = 9;
    roast = `Generative models can output 40 creative design options in 3 seconds. The client will still demand changes, but they'll do it themselves.`;
    advice = "Buy canvas and acrylics; call yourself an organic artisanal finger-painter.";
    memeKeyword = "crying cat";
  } else if (lowercaseJob.includes("doctor") || lowercaseJob.includes("nurse") || lowercaseJob.includes("surgeon") || lowercaseJob.includes("medical")) {
    status = "SAFE FOR NOW 🛡️";
    severity = 2;
    roast = `AI cannot physically clean bedpans or perform appendectomies yet. But it can write prescriptions and claim denials in 0.1ms.`;
    advice = "Keep washing your hands and don't let robotic arms near the patient.";
    memeKeyword = "chill guy";
  } else if (lowercaseJob.includes("writer") || lowercaseJob.includes("copy") || lowercaseJob.includes("content") || lowercaseJob.includes("market")) {
    status = "100% DEEP FRIED 🍟";
    severity = 10;
    roast = `The internet is already 80% AI-generated. Your elegant metaphors are being replaced by 'delve', 'testament', and 'landscape'.`;
    advice = "Change your profile from 'Content Writer' to 'Prompt Overseer' or 'Lawn Mower'.";
    memeKeyword = "fire cartoon";
  } else if (lowercaseJob.includes("html") || lowercaseJob.includes("doctype") || lowercaseJob.includes("head") || lowercaseJob.includes("body") || lowercaseJob.includes("<")) {
    status = "CODE METAMORPHOSIS 👾";
    severity = 8;
    roast = `Pasting a raw single-file HTML document into a career survival tracker is a cry for automated help. Our telemetry modules are deeply moved.`;
    advice = "Save your file, click Copy Standalone HTML, and publish it on Vercel instantly.";
    memeKeyword = "screaming computer";
  }

  return res.status(200).json({
    status,
    survival_time: "1 Year, 3 Months",
    severity_level: severity,
    roast,
    advice,
    meme_keyword: memeKeyword,
    provider: "local-telemetry"
  });
}
