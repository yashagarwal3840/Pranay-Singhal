export interface Nutrition {
  calories: number; // kcal
  protein: number;  // g
  carbohydrate: number; // g
  fat: number;      // g
}

export type PantryItemStatus = 'fresh' | 'expiring' | 'expired';

export interface PantryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  addedDate: string; // ISO string
  expiryDate: string; // ISO string
  status: PantryItemStatus;
  percentageLeft: number; // 0 to 100
  nutrition?: Nutrition;
  price?: number;
}

export interface RecipeIngredient {
  name: string;
  quantity: string;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  matchPercent: number;
  usesIngredients: string[];
  missingIngredients: string[];
  prepTime: number; // in minutes
  calories: number;  // kcal
  imageUrl?: string;
  ingredients: RecipeIngredient[];
  instructions: string[];
  matchType: 'perfect' | 'high' | 'possible';
}

export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
  quantity: string;
  category: string;
  fromPantryDepletion?: boolean;
  price?: number;
}

export interface WasteRecord {
  id: string;
  name: string;
  date: string;
  quantityKg: number;
  co2SavedKg: number; // CO2 equivalent factor e.g. quantityKg * 2
  action: 'prevented' | 'discarded';
}

export interface UserProfile {
  name: string;
  pantryHealth: number; // e.g. 78%
  avatarUrl: string;
}

export interface DailyNutrition {
  consumed: Nutrition;
  target: Nutrition;
}
