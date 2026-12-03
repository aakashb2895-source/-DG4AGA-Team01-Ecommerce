export type PlantMatchAnswers = {
  location: string;
  light: string;
  experience: string;
  watering: string;
  size: string;
  category: string;
  budget: number | null;
};

export type PlantMatchProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock_quantity: number;
  image: string;
  rating: number | null;
  review_count: number | null;
  short_description: string | null;
  origin: string | null;
  size: string | null;
  care: string | null;
  care_level: string | null;
  light_requirements: string | null;
  watering: string | null;
  soil_type: string | null;
};

export type PlantMatchReason = {
  field: string;
  label: string;
  value: string;
  matched: boolean;
};

export type PlantMatchResult = PlantMatchProduct & {
  match_score: number | null;
  reasons: PlantMatchReason[];
  explanation: string;
};

export type PlantMatchResponse = {
  mode: "gemini" | "rule-based";
  products: PlantMatchResult[];
  total_eligible: number;
  message?: string;
};
