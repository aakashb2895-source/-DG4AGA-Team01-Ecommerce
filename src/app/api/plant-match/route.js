import { NextResponse } from "next/server";
import { GET as getCatalogue } from "../ai-products/route";
import { rankPlants } from "@/lib/plant-match/matching";
import {
  explainRecommendations,
} from "@/lib/plant-match/explanations";

export const runtime = "nodejs";
export const maxDuration = 30;

const ALLOWED = {
  location: ["indoor", "outdoor", "any"],
  light: [
    "low",
    "indirect",
    "partial-shade",
    "direct",
    "any",
  ],
  experience: [
    "beginner",
    "intermediate",
    "experienced",
    "any",
  ],
  watering: [
    "rarely",
    "weekly",
    "frequently",
    "any",
  ],
  size: ["small", "medium", "large", "any"],
  category: [
    "Indoor Plants",
    "Outdoor Plants",
    "Air Plants",
    "Succulents and Cacti",
    "Herbs",
    "Vegetable Plants",
    "Trees and Shrubs",
    "any",
  ],
};

const requests = new Map();
const WINDOW = 60000;
const LIMIT = 5;

let activeRequests = 0;
const MAX_CONCURRENT = 3;

function rateLimit(request) {
  const ip =
    request.headers.get("x-forwarded-for")
      ?.split(",")[0]
      ?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const now = Date.now();

  for (const [key, entry] of requests) {
    if (entry.expires <= now) {
      requests.delete(key);
    }
  }

  const entry = requests.get(ip);

  if (!entry) {
    requests.set(ip, {
      count: 1,
      expires: now + WINDOW,
    });

    return true;
  }

  if (entry.count >= LIMIT) {
    return false;
  }

  entry.count += 1;
  return true;
}

function validateAnswers(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  ) {
    return null;
  }

  const answers = {};

  for (const [field, values] of Object.entries(ALLOWED)) {
    if (!values.includes(input[field])) {
      return null;
    }

    answers[field] = input[field];
  }

  if (input.budget === null) {
    answers.budget = null;
  } else if (
    typeof input.budget === "number" &&
    Number.isFinite(input.budget) &&
    input.budget > 0
  ) {
    answers.budget = input.budget;
  } else {
    return null;
  }

  return answers;
}

export async function POST(request) {
  if (!rateLimit(request)) {
    return NextResponse.json(
      {
        error:
          "Too many requests. Please try again in one minute.",
      },
      {
        status: 429,
        headers: { "Retry-After": "60" },
      }
    );
  }

  if (activeRequests >= MAX_CONCURRENT) {
    return NextResponse.json(
      {
        error:
          "Plant Match is busy. Please try again shortly.",
      },
      { status: 503 }
    );
  }

  activeRequests += 1;

  try {
    const raw = await request.text();

    if (raw.length > 4096) {
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 }
      );
    }

    let input;

    try {
      input = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const answers = validateAnswers(input);

    if (!answers) {
      return NextResponse.json(
        { error: "Invalid plant preferences." },
        { status: 400 }
      );
    }

    const catalogueResponse = await getCatalogue();

    if (!catalogueResponse.ok) {
      return NextResponse.json(
        {
          error:
            "The plant catalogue is temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    const catalogue =
      await catalogueResponse.json();

    if (!Array.isArray(catalogue.products)) {
      return NextResponse.json(
        { error: "Invalid catalogue response." },
        { status: 503 }
      );
    }

    const ranked = rankPlants(
      catalogue.products,
      answers
    );

    if (!ranked.products.length) {
      return NextResponse.json({
        mode: "rule-based",
        products: [],
        total_eligible: ranked.total_eligible,
        message:
          "No plants match your current preferences. Try adjusting your answers or budget.",
      });
    }

    const result = await explainRecommendations(
      ranked.products,
      answers
    );

    return NextResponse.json(
      {
        ...result,
        total_eligible: ranked.total_eligible,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error(
      "Plant Match request failed:",
      error?.name || "Unknown error"
    );

    return NextResponse.json(
      {
        error:
          "Unable to complete Plant Match. Please try again.",
      },
      { status: 500 }
    );
  } finally {
    activeRequests -= 1;
  }
}
