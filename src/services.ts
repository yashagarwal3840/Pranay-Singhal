import { PantryItem, Recipe, ShoppingItem, WasteRecord } from "./types";

export interface ScanResult {
  items: {
    name: string;
    category: string;
    quantity: number;
    unit: string;
    expiryDays: number;
  }[];
  scannedViaMock: boolean;
}

export async function scanReceiptOrImage(imageBase64: string): Promise<ScanResult> {
  try {
    const res = await fetch("/api/scan-receipt-or-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64 }),
    });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.warn("Scan API failed, falling back to client-side simulator:", error);
    // client-side local fallback
    return {
      items: [
        { name: "Organic Spinach", category: "Vegetables & Fruits", quantity: 2, unit: "bag", expiryDays: 3 },
        { name: "Greek Yogurt", category: "Dairy & Eggs", quantity: 1, unit: "container", expiryDays: 4 },
        { name: "Fresh Mushrooms", category: "Vegetables & Fruits", quantity: 1, unit: "pack", expiryDays: 5 },
        { name: "Eggs", category: "Dairy & Eggs", quantity: 12, unit: "pcs", expiryDays: 10 }
      ],
      scannedViaMock: true
    };
  }
}

export async function generateRecipesList(availableIngredients: { name: string; status: string }[]): Promise<{ recipes: Recipe[]; isFallback: boolean }> {
  try {
    const res = await fetch("/api/generate-recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ availableIngredients }),
    });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.warn("Generate Recipes API failed:", error);
    return {
      isFallback: true,
      recipes: [
        {
          id: "local_recipe_1",
          name: "Creamy Mushroom Pasta",
          description: "A rich, velvety pasta combined with pan-seared mushrooms and a silky cream sauce.",
          matchPercent: 94,
          usesIngredients: ["Mushrooms", "Cream", "Pasta", "Garlic"],
          missingIngredients: ["Parmesan Cheese"],
          prepTime: 15,
          calories: 420,
          imageUrl: "https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=800&auto=format&fit=crop&q=60",
          ingredients: [
            { name: "Pasta", quantity: "200g" },
            { name: "Mushrooms", quantity: "150g, sliced" },
            { name: "Heavy Cream", quantity: "120ml" },
            { name: "Garlic", quantity: "2 cloves, minced" },
            { name: "Olive Oil", quantity: "1 tbsp" }
          ],
          instructions: [
            "Boil the pasta in salted water, then drain.",
            "In a skillet, heat olive oil. Sauté minced garlic and sliced mushrooms for 5 minutes.",
            "Pour in heavy cream and simmer for 2-3 minutes to thicken.",
            "Toss in pasta, season with salt and pepper, and stir."
          ],
          matchType: "high"
        }
      ]
    };
  }
}

export async function fetchAIInsights(totalWastePreventedKg: number, expiringItemsCount: number): Promise<{ tips: string[]; sustainabilityScore: string }> {
  try {
    const res = await fetch("/api/ai-insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ totalWastePreventedKg, expiringItemsCount }),
    });
    if (!res.ok) {
      throw new Error(`HTTP error ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.warn("Insights API failed:", error);
    return {
      tips: [
        "Store potatoes and onions separately to prevent potatoes from sprouting prematurely.",
        "Rinse berries in a light vinegar-water solution before storing to double their shelf life.",
        "Put soon-expiring milk into pudding or baked recipes to consume it promptly."
      ],
      sustainabilityScore: "A+"
    };
  }
}
