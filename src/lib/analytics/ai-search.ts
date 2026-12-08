"use client";

import { createClient } from "@/lib/supabase/client";

type SearchSource = "gemini" | "semantic" | "chatbot";

type RecommendedProduct = {
  id?: string;
};

const preferenceRules: [string, RegExp][] = [
  ["low-light", /low.light|little light|dark room/i],
  ["full-sun", /full sun|direct sunlight|sunny|bright sunlight/i],
  ["partial-shade", /partial shade|part shade/i],
  ["indirect-light", /indirect light/i],
  ["easy-care", /easy.care|easy to grow|beginner|low maintenance|little maintenance/i],
  ["moderate-care", /moderate.care/i],
  ["advanced-care", /advanced.care|high maintenance/i],
  ["drought-tolerant", /drought|little watering|low watering/i],
  ["frequent-watering", /frequent watering|regular watering/i],
  ["budget", /£|budget|cheap|affordable|under\s+\d|pounds|gbp/i],
  ["small-plants", /small|compact|desk/i],
  ["large-plants", /large|tall/i],
  ["indoor", /indoor|houseplant|bedroom|living room/i],
  ["outdoor", /outdoor|garden|patio/i],
  ["flowering", /flower|bloom/i],
  ["succulents", /succulent|cactus|cacti/i],
  ["office", /office|workspace|desk/i],
  ["highly-rated", /highly rated|stars|rating/i],
  ["in-stock", /in.stock|available/i],
];

export function classifyPreferences(query: string): string[] {
  const preferences = preferenceRules
    .filter(([, pattern]) => pattern.test(query))
    .map(([label]) => label)
    .slice(0, 10);

  return preferences.length ? preferences : ["other"];
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function trackAiSearch(
  eventId: string,
  source: SearchSource,
  query: string,
  products: RecommendedProduct[]
): Promise<void> {
  try {
    const supabase = createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      if (process.env.NODE_ENV === "development") {
        console.warn("[AI Analytics] Authentication unavailable", {
          code: authError?.code ?? "NO_USER",
        });
      }
      return;
    }

    const productIds = [
      ...new Set(
        products
          .map((product) => product.id)
          .filter(
            (id): id is string =>
              typeof id === "string" && uuidPattern.test(id)
          )
      ),
    ].slice(0, 3);

    const { error } = await supabase.rpc("record_ai_search", {
      p_event_id: eventId,
      p_source: source,
      p_preferences: classifyPreferences(query),
      p_product_ids: productIds,
    });

    if (process.env.NODE_ENV === "development") {
      if (error) {
        console.warn("[AI Analytics] Recording failed", {
          source,
          code: error.code,
          message: error.message,
        });
      } else {
        console.info("[AI Analytics] Event recorded", {
          source,
          recommendationCount: productIds.length,
        });
      }
    }
  } catch {
    if (process.env.NODE_ENV === "development") {
      console.warn("[AI Analytics] Unexpected recording failure");
    }
    // Analytics must never interrupt AI search functionality.
  }
}
