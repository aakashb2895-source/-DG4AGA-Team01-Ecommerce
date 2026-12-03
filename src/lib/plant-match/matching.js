import {
  extractFilters,
  matchesFilters,
  normalize,
} from "../../app/ai-search/search-rules";

const WEIGHTS = {
  light: 30,
  experience: 25,
  watering: 20,
  size: 15,
  category: 10,
};

const INDOOR_CATEGORIES = [
  "Indoor Plants",
  "Air Plants",
];

const OUTDOOR_CATEGORIES = [
  "Outdoor Plants",
  "Trees and Shrubs",
  "Vegetable Plants",
];

function matchesLocation(product, location) {
  if (location === "any") return true;

  if (location === "indoor") {
    return INDOOR_CATEGORIES.includes(product.category);
  }

  if (location === "outdoor") {
    return OUTDOOR_CATEGORIES.includes(product.category);
  }

  return false;
}

function matchesLight(product, preference) {
  const queries = {
    low: "low light",
    indirect: "indirect light",
    "partial-shade": "partial shade",
    direct: "full sun",
  };

  const value = normalize(product.light_requirements);

  if (!value) return false;

  if (preference === "direct") {
    if (
      /avoid direct|sensitive to direct|protect from.*sun|protect from.*heat|morning sun only/.test(value)
    ) {
      return false;
    }
  }

  if (preference === "low") {
    return /\blow light\b|\blow to medium indirect\b|\bmedium to low indirect\b|\blow to moderate light\b|\blow or bright light\b/.test(value);
  }

  if (preference === "partial-shade") {
    return /partial shade|part shade|light shade|dappled shade/.test(value);
  }

  if (!queries[preference]) return false;

  return matchesFilters(
    product,
    extractFilters(queries[preference])
  );
}

function matchesExperience(product, experience) {
  const level = normalize(product.care_level);

  const allowed = {
    beginner: ["easy"],
    intermediate: ["easy", "moderate"],
    experienced: ["easy", "moderate", "advanced"],
  };

  return allowed[experience]?.includes(level) ?? false;
}

function matchesWatering(product, preference) {
  const value = normalize(product.watering);

  if (!value) return false;

  const highDemand =
    /consistently moist|constantly wet|continuous deep moisture|daily|frequently|never let dry|never allow.*dry|regular watering|regular water|regular moisture|abundant water|standing water|submerged/.test(value);

  const lowDemand =
    /drought tolerant|drought hardy|drought resilient|minimal water|infrequent|low water|sparingly|bone dry|dry completely|low moisture/.test(value);

  const weekly =
    /weekly|once a week|once per week/.test(value);

  const moderate =
    /moderate watering|moderate moisture|light watering/.test(value);

  if (preference === "rarely") {
    return (
      lowDemand &&
      !highDemand &&
      !weekly &&
      !moderate &&
      !/once established|once settled/.test(value)
    );
  }

  if (preference === "weekly") {
    return (
      weekly &&
      !highDemand &&
      !/twice weekly|[123]\s*[-–]\s*[23] times weekly/.test(value)
    );
  }

  if (preference === "frequently") {
    return highDemand;
  }

  return false;
}

function getMaximumSize(size) {
  const text = String(size ?? "")
    .toLowerCase()
    .replace(/[–—−]/g, "-");

  if (
    /\d\s*\+/.test(text) ||
    /spreads widely|root spread|roots reach/.test(text)
  ) {
    return null;
  }

  const pattern =
    /(\d+(?:\.\d+)?)\s*(?:-\s*(\d+(?:\.\d+)?))?\s*(feet|foot|ft|inches|inch|in|centimetres?|centimeters?|cm|metres?|meters?|m)\b/g;

  const measurements = [];

  for (const match of text.matchAll(pattern)) {
    let value = Number(match[2] || match[1]);
    const unit = match[3];

    if (/^(feet|foot|ft)$/.test(unit)) {
      value *= 30.48;
    } else if (/^(inches|inch|in)$/.test(unit)) {
      value *= 2.54;
    } else if (/^(metres?|meters?|m)$/.test(unit)) {
      value *= 100;
    }

    measurements.push(value);
  }

  return measurements.length
    ? Math.max(...measurements)
    : null;
}

function matchesSize(product, preference) {
  const size = getMaximumSize(product.size);

  if (size === null) return false;

  if (preference === "small") return size <= 30;
  if (preference === "medium") return size > 30 && size <= 100;
  if (preference === "large") return size > 100;

  return false;
}

function isEligible(product, answers) {
  if (
    answers.category !== "any" &&
    product.category !== answers.category
  ) {
    return false;
  }

  if (
    product.price == null ||
    !Number.isFinite(Number(product.price)) ||
    Number(product.price) < 0
  ) {
    return false;
  }

  if (!(Number(product.stock_quantity) > 0)) {
    return false;
  }

  if (
    answers.budget !== null &&
    Number(product.price) > answers.budget
  ) {
    return false;
  }

  if (!matchesLocation(product, answers.location)) {
    return false;
  }

  // Lighting is an essential growing requirement.
  if (
    answers.light !== "any" &&
    !matchesLight(product, answers.light)
  ) {
    return false;
  }

  return true;
}

function calculateScore(product, answers) {
  let earned = 0;
  let possible = 0;
  const reasons = [];

  function evaluate(field, label, value, matched) {
    if (answers[field] === "any") return;

    const weight = WEIGHTS[field];

    possible += weight;

    if (matched) {
      earned += weight;
    }

    reasons.push({
      field,
      label,
      value: String(value || "Not specified"),
      matched,
    });
  }

  evaluate(
    "light",
    "Light requirements",
    product.light_requirements,
    matchesLight(product, answers.light)
  );

  evaluate(
    "experience",
    "Care level",
    product.care_level,
    matchesExperience(product, answers.experience)
  );

  evaluate(
    "watering",
    "Watering requirements",
    product.watering,
    matchesWatering(product, answers.watering)
  );

  evaluate(
    "size",
    "Plant size",
    product.size,
    matchesSize(product, answers.size)
  );

  evaluate(
    "category",
    "Plant category",
    product.category,
    product.category === answers.category
  );

  return {
    match_score:
      possible > 0
        ? Math.round((earned / possible) * 100)
        : null,
    reasons,
  };
}

export function rankPlants(products, answers) {
  const eligible = products.filter((product) =>
    isEligible(product, answers)
  );

  const ranked = eligible
    .map((product) => ({
      ...product,
      ...calculateScore(product, answers),
    }))
    .filter(
      (product) =>
        product.match_score === null ||
        product.match_score > 0
    )
    .sort((a, b) => {
      return (
        (b.match_score ?? 0) -
          (a.match_score ?? 0) ||
        (b.rating ?? 0) -
          (a.rating ?? 0) ||
        (b.review_count ?? 0) -
          (a.review_count ?? 0) ||
        a.price - b.price ||
        a.name.localeCompare(b.name)
      );
    });

  return {
    products: ranked.slice(0, 3),
    total_eligible: eligible.length,
  };
}
