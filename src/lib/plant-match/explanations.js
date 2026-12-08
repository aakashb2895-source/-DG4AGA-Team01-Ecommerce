import { GoogleGenAI } from "@google/genai";

const MODEL =
  process.env.GEMINI_MODEL ||
  "gemini-3.5-flash-lite";

const TIMEOUT = 15000;

export function ruleBasedExplanation(product) {
  const matched = product.reasons
    .filter((reason) => reason.matched)
    .map((reason) => reason.label.toLowerCase());

  const unmatched = product.reasons
    .filter((reason) => !reason.matched)
    .map((reason) => reason.label.toLowerCase());

  const parts = [];

  if (matched.length) {
    parts.push(
      `This plant matches your preferences for ${matched.join(", ")}.`
    );
  } else {
    parts.push(
      "This plant meets your selected eligibility requirements."
    );
  }

  if (unmatched.length) {
    parts.push(
      `Compatibility with your preferences for ${unmatched.join(", ")} could not be confirmed.`
    );
  }

  parts.push(
    `Available for £${Number(product.price).toFixed(2)}.`
  );

  return parts.join(" ");
}

export async function explainRecommendations(
  products,
  answers
) {
  const fallback = {
    mode: "rule-based",
    products: products.map((product) => ({
      ...product,
      explanation: ruleBasedExplanation(product),
    })),
  };

  if (
    !products.length ||
    !process.env.GEMINI_API_KEY ||
    process.env.GEMINI_DISABLED === "true"
  ) {
    return fallback;
  }

  let timer;

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    const candidates = products.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
      match_score: product.match_score,
      reasons: product.reasons,
      care_level: product.care_level,
      light_requirements: product.light_requirements,
      watering: product.watering,
      size: product.size,
    }));

    const prompt = `
You are the PlantWISE plant recommendation assistant.

Explain why each supplied plant may suit the customer's
preferences.

Rules:
- Use natural, friendly British English.
- Write two or three short sentences per plant.
- Aim for 35 to 50 words.
- Never exceed 60 words.
- Use only the supplied catalogue information.
- Never invent plant characteristics.
- Focus on the most relevant matched preferences.
- Clearly acknowledge important unmatched preferences.
- Describe unconfirmed matches as unconfirmed, not as proven incompatibilities.
- Ignore preferences with the value "any".
- A null budget means no budget limit.
- Mention affordability only when relevant.
- Always format prices in GBP with the £ symbol and two decimal places.
- Do not describe location eligibility as an unmatched preference.
- Do not mention location verification unless necessary.
- Avoid subjective promotional words such as lovely, charming or delightful.
- Do not change the selected products or their order.
- Do not change prices or match scores.
- Do not explain how the matching algorithm works.
- Do not repeat match score disclaimers.
- Do not discuss technical implementation details.
- Do not claim independently verified location suitability.
- Do not guarantee plant survival.
- Do not discuss pet safety or humidity.
- Avoid repetitive or promotional language.
- Return exactly one explanation per supplied product ID.

Customer preferences:
${JSON.stringify(answers)}

Selected products:
${JSON.stringify(candidates)}
`;

    const request = ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            explanations: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  explanation: { type: "STRING" },
                },
                required: ["id", "explanation"],
              },
            },
          },
          required: ["explanations"],
        },
      },
    });

    const timeout = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error("Gemini timeout")),
        TIMEOUT
      );
    });

    const response = await Promise.race([
      request,
      timeout,
    ]);

    const parsed = JSON.parse(response.text);

    if (!Array.isArray(parsed.explanations)) {
      return fallback;
    }

    const explanations = new Map();

    for (const item of parsed.explanations) {
      if (
        typeof item.id !== "string" ||
        typeof item.explanation !== "string" ||
        !item.explanation.trim() ||
        item.explanation.length > 500 ||
        item.explanation.trim().split(/\s+/).length > 60 ||
        explanations.has(item.id) ||
        !products.some((p) => p.id === item.id)
      ) {
        return fallback;
      }

      explanations.set(
        item.id,
        item.explanation.trim()
      );
    }

    if (explanations.size !== products.length) {
      return fallback;
    }

    return {
      mode: "gemini",
      products: products.map((product) => ({
        ...product,
        explanation: explanations.get(product.id),
      })),
    };
  } catch (error) {
    console.warn(
      "Plant Match: rule-based fallback activated.",
      error?.name || "Gemini error"
    );

    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
