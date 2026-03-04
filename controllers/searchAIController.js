import { GoogleGenerativeAI } from "@google/generative-ai";
import Product from "../models/Product.js";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const searchAI = async (req, res) => {
  try {
    const { message } = req.body;    

    
    if (!message || typeof message !== "string") {
      return res.status(400).json({
        success: false,
        message: "Search query is required",
      });
    }

    const lowerMessage = message.toLowerCase();

    const needsAI =
      lowerMessage.includes("under") ||
      lowerMessage.includes("above") ||
      lowerMessage.includes("between") ||
      lowerMessage.includes("cheap") ||
      lowerMessage.includes("expensive") ||
      lowerMessage.includes("budget");

   
    if (!needsAI) {
      const regex = new RegExp(message, "i");

      const products = await Product.find({
        $or: [
          { title: regex },
          { description: regex },
          { category: regex },
          { tags: regex },
        ],
      });

      return res.json({
        success: true,
        source: "normal",
        total: products.length,
        products,
      });
    }

    

    const prompt = `
Extract search keywords (convert to singular root form, e.g. "shoes" -> "shoe") and price filters. Correct spelling errors.

Return ONLY valid JSON in this format:

{
  "keywords": ["...", "..."],
  "price": {
    "min": number | null,
    "max": number | null
  }
}

Examples:

Input: "shoes under 5000"
Output:
{
  "keywords": ["shoe"],
  "price": { "min": null, "max": 5000 }
}

Input: "cheap hedfones"
Output:
{
  "keywords": ["headphone"],
  "price": { "min": null, "max": null }
}

User Query: ${message}
    `;

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const result = await model.generateContent(prompt);
    const rawText = result.response.text();

    
    let parsed;
    try {
      const cleanedText = rawText.replace(/```json|```/g, "").trim();
      parsed = JSON.parse(cleanedText);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "AI response parsing failed",
      });
    }

    const keywords = Array.isArray(parsed.keywords) ? parsed.keywords : [];
    const minPrice = parsed.price?.min ?? null;
    const maxPrice = parsed.price?.max ?? null;

    
    const query = {};

    if (keywords.length > 0) {
      query.$or = [];

      keywords.forEach((word) => {
        const regex = new RegExp(word, "i");
        query.$or.push(
          { title: regex },
          { description: regex },
          { category: regex },
          { tags: regex }
        );
      });
    }

    if (minPrice !== null || maxPrice !== null) {
      query.price = {};
      if (minPrice !== null) query.price.$gte = minPrice;
      if (maxPrice !== null) query.price.$lte = maxPrice;
    }

    
    const products = await Product.find(query);

    return res.json({
      success: true,
      source: "ai",
      total: products.length,
      products,
    });

  } catch (err) {
    console.error("Search AI Error:", err.message);

    if (err.message.includes("Quota exceeded")) {
      return res.status(429).json({
        success: false,
        type: "quota",
        message: "AI search limit reached. Please try again in a minute.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};