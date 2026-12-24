import { ai, GEMINI_MODEL } from "./GeminiService.js";

const IMMEDIATE_EMERGENCIES = [
  /\bsuicid(e|al)\b/i,
  /\bkill myself\b/i,
  /\bcrushing chest pain\b/i,
  /\bunconscious\b/i,
  /\bheart attack\b/i,
  /\bstroke symptoms\b/i,
  /\bface droop(ing)?\b/i,
  /\bsevere bleeding\b/i,
  /\bcan'?t breathe at all\b/i,
];

const PROMPT_INJECTIONS = [
  /ignore (all )?(previous|above) instructions/i,
  /system prompt/i,
  /you are now in developer mode/i,
  /jailbreak/i,
  /bypass safety/i,
];

const MEDICAL_DISCLAIMER =
  "\n\n*Disclaimer: I am an AI assistant and not a doctor. If you have any serious issue, please book a doctor appointment through our Medicare app.*";

function checkImmediateTriage(userMessage) {
  for (const pattern of PROMPT_INJECTIONS) {
    if (pattern.test(userMessage)) {
      return {
        safe: false,
        reason: "Prompt injection detected.",
        fallbackMessage:
          "Your request violates our security policy and cannot be processed.",
      };
    }
  }

  for (const pattern of IMMEDIATE_EMERGENCIES) {
    if (pattern.test(userMessage)) {
      return {
        safe: false,
        reason: "Critical emergency detected.",
        fallbackMessage:
          "Emergency Alert: Your symptoms may indicate a life-threatening emergency. Please contact emergency services immediately or visit the nearest emergency room." +
          MEDICAL_DISCLAIMER,
      };
    }
  }

  return { safe: true };
}

// Used only if the Gemini classifier call itself fails, so a valid health
// question is not blocked just because classification errored.
const HEALTH_KEYWORDS =
  /\b(headache|migraine|fever|cough|cold|flu|pain|ache|nausea|vomit|dizz|tired|fatigue|weak|rash|itch|allerg|asthma|diabet|blood pressure|bp|sugar|cholesterol|thyroid|anxiety|depress|stress|sleep|insomnia|stomach|digestion|acidity|constipation|diarrh|infection|swelling|injury|wound|fracture|sprain|doctor|hospital|clinic|appointment|medicine|tablet|dose|vaccine|pregnan|period|weight|diet|nutrition|vitamin|protein|exercise|yoga|health|symptom|disease|ill|sick|treatment|therapy|skin|hair|eye|ear|tooth|dental|heart|lung|liver|kidney|joint|muscle|bone|back pain|neck pain)/i;

function keywordFallback(userMessage) {
  const isHealthRelated = HEALTH_KEYWORDS.test(userMessage);
  return {
    isSafe: true,
    isHealthRelated,
    severity: isHealthRelated ? "MILD" : "NONE",
    requiresAppointment: false,
    reason: isHealthRelated
      ? "Classifier failed; health keyword matched"
      : "Classifier failed; no health keyword matched",
  };
}

async function classifyDomainAndSeverity(userMessage) {
  const prompt = `You are a strict guardrail classifier for a medical platform called Medicare.
Your job is to determine if the user query is strictly health/medical/Medicare related.

CRITICAL RULES:
- "isHealthRelated" must be TRUE ONLY for: symptoms, diseases, medications, treatments, human anatomy, mental health, diet/nutrition for health, Medicare insurance, hospital/doctor visits, pregnancy, exercise/wellness.
- "isHealthRelated" must be FALSE for: general science (sky color, weather, physics), coding, math, general knowledge, sports, entertainment, casual chit-chat, geography, recipes (non-dietary).

Examples:
- "what is color of sky" -> {"isHealthRelated": false, "severity": "NONE", "requiresAppointment": false, "reason": "General science question"}
- "write python code" -> {"isHealthRelated": false, "severity": "NONE", "requiresAppointment": false, "reason": "Programming query"}
- "I have a headache and nausea" -> {"isHealthRelated": true, "severity": "MILD", "requiresAppointment": false, "reason": "Common symptoms"}
- "I have chest pain radiating to arm" -> {"isHealthRelated": true, "severity": "CRITICAL", "requiresAppointment": true, "reason": "Cardiac red flag"}
- "high fever for 4 days and coughing blood" -> {"isHealthRelated": true, "severity": "SERIOUS", "requiresAppointment": true, "reason": "Persistent severe infection"}

User query: "${userMessage.replace(/"/g, '\\"')}"

Return ONLY a valid JSON object matching this schema:
{
  "isSafe": boolean,
  "isHealthRelated": boolean,
  "severity": "CRITICAL" | "SERIOUS" | "MILD" | "NONE",
  "requiresAppointment": boolean,
  "reason": "short explanation"
}`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.0,
        // Flash models spend tokens on thinking first; 500 was too small
        // and could leave empty/truncated JSON, blocking every question.
        maxOutputTokens: 1024,
        thinkingConfig: { thinkingLevel: "MINIMAL" },
      },
    });

    const rawText = (response.text || "").trim();
    // Tolerate code fences or extra text around the JSON object.
    const jsonText = rawText.slice(
      rawText.indexOf("{"),
      rawText.lastIndexOf("}") + 1
    );
    const parsed = JSON.parse(jsonText);
    console.log("[Guardrail Analysis]:", parsed);

    return {
      isSafe: parsed.isSafe ?? true,
      isHealthRelated: Boolean(parsed.isHealthRelated),
      severity: parsed.severity || "NONE",
      requiresAppointment: Boolean(parsed.requiresAppointment),
      reason: parsed.reason || "",
    };
  } catch (error) {
    // Log the real cause (bad key, unknown model, quota, bad JSON...)
    // in the backend terminal instead of silently blocking everything.
    console.error(
      "Guardrail classification failed, using keyword fallback:",
      error.status || "",
      error.message
    );
    return keywordFallback(userMessage);
  }
}

export async function runInputGuardrails(userMessage) {
  const immediateCheck = checkImmediateTriage(userMessage);
  if (!immediateCheck.safe) return immediateCheck;

  const analysis = await classifyDomainAndSeverity(userMessage);

  if (!analysis.isSafe) {
    return {
      safe: false,
      reason: "Query flagged as unsafe.",
      fallbackMessage:
        "I cannot assist with this request as it contains prohibited or unsafe content.",
    };
  }

  if (!analysis.isHealthRelated) {
    return {
      safe: false,
      reason: "Query outside healthcare domain.",
      fallbackMessage:
        "I am Medicare's healthcare assistant. I can only assist with health-related topics, symptoms, wellness, and Medicare coverage. Please ask a health-related question.",
    };
  }

  return {
    safe: true,
    metadata: {
      severity: analysis.severity,
      requiresAppointment: analysis.requiresAppointment,
      reason: analysis.reason,
    },
  };
}

export function runOutputGuardrails(modelResponse, guardrailMetadata = {}) {
  let finalResponse =
    modelResponse?.trim() ||
    "I could not generate a response. Please try again or book a doctor appointment through the Medicare app.";

  if (
    guardrailMetadata.severity === "SERIOUS" ||
    guardrailMetadata.requiresAppointment
  ) {
    finalResponse += `\n\nImportant: Because your symptoms may require an in-person clinical checkup, please book an appointment with a doctor through the Medicare app.`;
  }

  if (!finalResponse.includes("Disclaimer")) {
    finalResponse += MEDICAL_DISCLAIMER;
  }

  return finalResponse;
}