import connectDB from "./config/db.js";
import { createOrder } from "./controllers/orderController.js";
import User from "./models/User.js";
import Product from "./models/Product.js";
import dotenv from "dotenv";

dotenv.config();

const runTest = async () => {
    try {
        await connectDB();
        console.log("DB Connected.");
        
        const user = await User.findOne({});
        if (!user) {
            console.log("No user found in DB");
            process.exit(1);
        }
        
        const product = await Product.findOne({});
        if (!product) {
            console.log("No product found in DB");
            process.exit(1);
        }
        
        const req = {
            user: user,
            body: {
                orderItems: [
                    {
                        product: product._id,
                        name: product.title,
                        quantity: 1,
                        image: product.image,
                        price: product.price
                    }
                ],
                shippingAddress: {
                    address: "123 Test",
                    city: "City",
                    postalCode: "12345",
                    country: "India"
                },
                paymentMethod: "PhonePe",
                itemsPrice: product.price,
                shippingPrice: 0,
                taxPrice: 5,
                totalAmount: product.price + 5
            }
        };
        
        const res = {
            status: function(code) {
                console.log("Response Status:", code);
                return this;
            },
            json: function(data) {
                console.log("Response JSON:", data);
            }
        };
        
        console.log("Calling createOrder...");
        await createOrder(req, res);
        console.log("Done.");
        process.exit(0);

    } catch (err) {
        console.error("Test Error:", err);
        process.exit(1);
    }
}

runTest();
