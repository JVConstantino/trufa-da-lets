export enum UnitType {
  GRAMS = 'g',
  MILLILITERS = 'ml',
  UNITS = 'un',
  KILOGRAMS = 'kg',
  LITERS = 'l'
}

export interface Ingredient {
  id: string;
  name: string;
  price: number; // Total price paid
  quantity: number; // Total quantity bought
  unit: UnitType;
  supplier: string;
}

export interface RecipeItem {
  ingredientId: string;
  quantityUsed: number; // Amount used in recipe based on base unit (g, ml, un)
}

export interface Recipe {
  id: string;
  name: string;
  items: RecipeItem[];
  yields: number; // How many truffles this batch makes
  salePrice: number; // Price per truffle
  description?: string;
}

export interface Sale {
  id: string;
  recipeId: string;
  quantity: number;
  totalValue: number;
  date: string; // ISO date string
}

export interface CostBreakdown {
  totalBatchCost: number;
  costPerUnit: number;
  profitMargin: number; // Percentage
  profitPerUnit: number;
}