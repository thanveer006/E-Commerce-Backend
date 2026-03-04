import mongoose from "mongoose";
import dotenv from "dotenv";
import fetch from "node-fetch"; // Or we can use native fetch since Node 18+
import Product from "./models/Product.js";

dotenv.config();

const seedProducts = async () => {
    try {
        console.log("Connecting to database...");
        await mongoose.connect(process.env.MONGO_URI, { dbName: 'ecommerce' });
        console.log(`MongoDB Connected`);

        console.log("Fetching products from Fake Store API...");
        // Node 18+ has native fetch
        const response = await fetch("https://fakestoreapi.com/products");
        const productsFromApi = await response.json();

        console.log(`Fetched ${productsFromApi.length} products. Formatting data...`);

        const formattedProducts = productsFromApi.map(prod => ({
            title: prod.title,
            price: prod.price,
            description: prod.description,
            category: [prod.category],
            tags: [prod.category],
            stock: 50, // Default stock
            image: prod.image,
            rating: prod.rating ? prod.rating.rate : 0,
            numReviews: prod.rating ? prod.rating.count : 0,
        }));

        console.log("Clearing existing products...");
        // Optional: you can choose not to clear, or to clear. Let's not clear to avoid destroying existing data, or maybe we just add them.
        // Actually, to avoid importing duplicates, let's clear it, or just insert. 
        // I will just append them.
        
        console.log("Inserting new products...");
        await Product.insertMany(formattedProducts);
        
        console.log("Products seeded successfully!");
        process.exit(0);
    } catch (error) {
        console.error(`Error with seeding data: ${error.message}`);
        process.exit(1);
    }
};

seedProducts();
