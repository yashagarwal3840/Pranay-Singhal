import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json({ limit: "10mb" }));

// Lazy initializer for Google GenAI SDK to make sure we don't crash on startup when missing key
let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
  }
  return aiClient;
}

// Ensure database falls back to pre-defined items dynamically if no API key is specified.
const FALLBACK_RECIPES = [
  {
    id: "fb_recipe_1",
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
      { name: "Olive Oil", quantity: "1 tbsp" },
      { name: "Salt & Black Pepper", quantity: "To taste" },
    ],
    instructions: [
      "Boil the pasta in salted water according to package directions, then drain.",
      "In a skillet, heat olive oil over medium-high heat. Add minced garlic and sliced mushrooms. Sauté for 5-6 minutes until golden brown.",
      "Reduce heat to medium, pour in heavy cream, and bring to a gentle simmer. Cook for 2-3 minutes to allow the sauce to thicken.",
      "Toss in the cooked pasta, season generously with salt and pepper, and stir for another minute until evenly coated.",
      "Serve warm, optionally garnished with fresh herbs."
    ],
    matchType: "high"
  },
  {
    id: "fb_recipe_2",
    name: "Super Green Salad",
    description: "A crisp and refreshing nutrient-packed salad complete with avocado, cucumbers, and spinach.",
    matchPercent: 88,
    usesIngredients: ["Spinach", "Cucumber", "Seeds", "Oil"],
    missingIngredients: ["Avocado", "Lemon"],
    prepTime: 5,
    calories: 180,
    imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&auto=format&fit=crop&q=60",
    ingredients: [
      { name: "Fresh Baby Spinach", quantity: "2 cups" },
      { name: "Cucumber", quantity: "1/2, sliced thin" },
      { name: "Avocado", quantity: "1, cubed" },
      { name: "Mixed Seeds (Sunflower/Pumpkin)", quantity: "1 tbsp" },
      { name: "Olive Oil", quantity: "1 tbsp" },
      { name: "Lemon Juice", quantity: "1 tsp" },
    ],
    instructions: [
      "Wash and dry the baby spinach thoroughly, then place in a medium mixing bowl.",
      "Arrange sliced cucumbers and cubed avocado evenly over the spinach base.",
      "In a small bowl, whisk olive oil and fresh lemon juice together. Drizzle uniformly over the salad.",
      "Garnish with mixed seeds for added crunch. Season with salt and pepper as desired, and toss gently."
    ],
    matchType: "high"
  }
];

const FALLBACK_SCANNED_ITEMS = [
  { name: "Fresh Whole Milk", category: "Dairy & Eggs", quantity: 1, unit: "bottle", expiryDays: 2 },
  { name: "Avocados", category: "Vegetables & Fruits", quantity: 3, unit: "pcs", expiryDays: 5 },
  { name: "Boneless Chicken Breast", category: "Meat & Seafood", quantity: 1, unit: "pack", expiryDays: 4 },
  { name: "Loaf of Sourdough", category: "Bakery", quantity: 1, unit: "pcs", expiryDays: 3 }
];

// 1. API: Health Check
app.get("/api/health", (req, res) => {
  const isKeyAvailable = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY";
  res.json({
    status: "ok",
    aiEnabled: isKeyAvailable,
    timestamp: new Date().toISOString()
  });
});

// 2. API: Scan food list from dynamic receipt or photo using Gemini AI
app.post("/api/scan-receipt-or-image", async (req, res) => {
  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 data in request." });
    }

    const ai = getAIClient();
    if (!ai) {
      console.log("No valid Gemini API Key found. Returning mock scanned items.");
      // Simulating a minor delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      return res.json({
        items: FALLBACK_SCANNED_ITEMS,
        scannedViaMock: true,
        message: "Gemini Key is missing, returned standard pantry candidates!"
      });
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const promptText = `
      You are an expert kitchen AI. Scan this pantry image, food photo, or receipt, and extract a list of fresh food items or ingredients found.
      Estimate estimated expiration days from today based on default shelf lives:
      - Vegetables & Fruits (3 to 7 days)
      - Dairy & Eggs (5 to 14 days)
      - Meat & Seafood (2 to 4 days)
      - Pantry & Grains (30 to 180 days)
      - Bakery (3 to 5 days)
      - Condiments & Sauces (30 to 90 days)
      Return empty list if no items found. Make sure quantity is a positive whole number.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Data
          }
        },
        promptText
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING, description: "Must be one of: Vegetables & Fruits, Dairy & Eggs, Meat & Seafood, Pantry & Grains, Bakery, Condiments & Sauces" },
              quantity: { type: Type.INTEGER },
              unit: { type: Type.STRING, description: "e.g. bottle, pcs, pack, g, bag" },
              expiryDays: { type: Type.INTEGER }
            },
            required: ["name", "category", "quantity", "unit", "expiryDays"]
          }
        }
      }
    });

    const parsedText = response.text ? response.text.trim() : "[]";
    const parsedItems = JSON.parse(parsedText);
    res.json({ items: parsedItems, scannedViaMock: false });

  } catch (error: any) {
    console.error("Scanning Error:", error);
    res.status(500).json({ error: "Failed to parse receipt or image: " + error.message });
  }
});

// 3. API: Generate dynamic recipes list matching current pantry inventories
app.post("/api/generate-recipes", async (req, res) => {
  try {
    const { availableIngredients } = req.body;
    if (!availableIngredients || !Array.isArray(availableIngredients) || availableIngredients.length === 0) {
      return res.json({ recipes: FALLBACK_RECIPES, isFallback: true });
    }

    const ai = getAIClient();
    if (!ai) {
      console.log("No valid Gemini API Key. Returning fallback matching recipes.");
      return res.json({ recipes: FALLBACK_RECIPES, isFallback: true });
    }

    const ingredientsString = availableIngredients.map(i => `${i.name} (${i.status})`).join(", ");

    const prompt = `
      Given these available ingredients in the user's pantry: [${ingredientsString}].
      Generate a list of 2 or 3 gourmet recipes they can cooks.
      Be realistic and prefer utilizing ingredients marked 'expiring', 'expired' to minimize kitchen food waste!
      Calculate match percent: what % of elements in recipe's ingredients are covered by available pantry items.
      Generate beautiful description, caloric counts, time requirements, and exact steps/ingredients.
      Set missingIngredients to things the user must get. Keep instructions practical.
      Provide high-quality Unsplash food image urls or similar for the 'imageUrl' parameter (e.g. food with specific theme).
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              description: { type: Type.STRING },
              matchPercent: { type: Type.INTEGER },
              usesIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingIngredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              prepTime: { type: Type.INTEGER },
              calories: { type: Type.INTEGER },
              imageUrl: { type: Type.STRING },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.STRING }
                  },
                  required: ["name", "quantity"]
                }
              },
              instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
              matchType: { type: Type.STRING, description: "Must be 'perfect', 'high', or 'possible'" }
            },
            required: ["id", "name", "description", "matchPercent", "usesIngredients", "missingIngredients", "prepTime", "calories", "ingredients", "instructions", "matchType"]
          }
        }
      }
    });

    const parsedText = response.text ? response.text.trim() : "[]";
    const recipes = JSON.parse(parsedText);
    res.json({ recipes, isFallback: false });

  } catch (error: any) {
    console.error("Generate Recipes Error:", error);
    res.json({ recipes: FALLBACK_RECIPES, isFallback: true, error: error.message });
  }
});

// 4. API: Smart Kitchen green tips and sustainability analytics
app.post("/api/ai-insights", async (req, res) => {
  try {
    const { totalWastePreventedKg, expiringItemsCount } = req.body;
    const ai = getAIClient();

    if (!ai) {
      return res.json({
        tips: [
          "Wrap your leafy greens in warm damp towels or store in an airtight container to double their freshness window.",
          "Label shelf segments specifically to hold soon-expiring items so they remain visible for immediate meals.",
          "Freeze surplus milk, cheese, or sourdough to preserve them for high-quality baking and future breakfasts."
        ],
        sustainabilityScore: "A+"
      });
    }

    const promptText = `
      Provide exactly 3 custom, highly specific kitchen storage hacks or food saving tips.
      Context: The user has prevented ${totalWastePreventedKg || 2.4}kg of food waste so far, and has ${expiringItemsCount || 2} items expiring soon.
      Phrase them in a brief, delightful, and crisp tone. Do not use markdown labels, return them as a clean array of strings.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    const parsedText = response.text ? response.text.trim() : "[]";
    const tips = JSON.parse(parsedText);

    res.json({
      tips,
      sustainabilityScore: (totalWastePreventedKg || 2.4) > 5 ? "A++ Elite" : "A+ Master"
    });

  } catch (error: any) {
    console.error("AI Insights Error:", error);
    res.json({
      tips: [
        "Wrap your leafy greens in warm damp towels or store in an airtight container to double their freshness window.",
        "Label shelf segments specifically to hold soon-expiring items so they remain visible for immediate meals.",
        "Freeze surplus milk, cheese, or sourdough to preserve them."
      ]
    });
  }
});

// Serve frontend assets
const PORT = 3000;

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SmartPantry AI listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
