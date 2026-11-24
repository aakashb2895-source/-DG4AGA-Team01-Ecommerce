
export type Product = {
  id: string;
  name: string;
  short_description: string | null;
  origin: string | null;
  size: string | null;
  care: string | null;
  light_requirements: string | null;
  watering: string | null;
  soil_type: string | null;
  care_level: string | null;
  price: number;
  stock_quantity: number;
  image_url: string | null;
  category: { name: string } | null;
};
