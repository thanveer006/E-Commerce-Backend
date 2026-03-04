import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/Product.js';
import Category from './models/Category.js';
import Order from './models/Order.js';
import User from './models/User.js';

dotenv.config();

const MONGO_URI = 'mongodb+srv://thanveerahd06_db_user:rem0Oy9p6WzlaUXf@cluster0.jhym3vu.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGO_URI, { dbName: 'ecommerce' })
  .then(async () => {
    console.log("Connected to MongoDB!");

    // 1. Create categories based on existing products
    const products = await Product.find({});
    console.log(`Found ${products.length} products.`);
    
    const uniqueCategories = new Set();
    products.forEach(p => {
        if(p.category && p.category.length > 0) {
            p.category.forEach(c => uniqueCategories.add(c));
        }
    });

    console.log("Unique categories found in products:", Array.from(uniqueCategories));

    for (const catName of Array.from(uniqueCategories)) {
        const existingCat = await Category.findOne({ name: catName });
        if (!existingCat) {
            await Category.create({ 
                name: catName, 
                slug: catName.toLowerCase().replace(/ /g, "-"),
                description: `Category for ${catName}`
            });
            console.log(`Created category: ${catName}`);
        } else {
             console.log(`Category ${catName} already exists`);
        }
    }

    // 2. Find any user to assign orders to
    const adminUser = await User.findOne({ email: "thanveerahd06@gmail.com" });
    const anyUser = adminUser || await User.findOne({});
    if(!anyUser) {
        console.error("No users found to create orders for.");
        process.exit(1);
    }
    
    // 3. Create a couple of random orders
    const orders = await Order.find({});
    if(products.length > 0) {
        const p1 = products[0];
        const p2 = products.length > 1 ? products[1] : products[0];
        const p3 = products.length > 2 ? products[2] : products[0];

        const o1 = new Order({
            user: anyUser._id,
            orderItems: [
                {
                    name: p1.title,
                    qty: 1,
                    image: p1.image,
                    price: p1.price,
                    product: p1._id
                }
            ],
            shippingAddress: {
                address: "123 Main St",
                city: "Metropolis",
                postalCode: "10001",
                country: "US",
                phone: "1234567890"
            },
            paymentMethod: "Cash On Delivery",
            totalAmount: p1.price,
            paymentStatus: "paid",
            paymentResult: { id: "T123456789", status: "success" },
            orderStatus: "processing"
        });
        await o1.save();
        console.log(`Created order for user ${anyUser.email} with amount ${o1.totalAmount}`);

        const o2 = new Order({
            user: anyUser._id,
            orderItems: [
                {
                    name: p2.title,
                    qty: 2,
                    image: p2.image,
                    price: p2.price,
                    product: p2._id
                }
            ],
            shippingAddress: {
                address: "456 Market St",
                city: "Gotham",
                postalCode: "10002",
                country: "US",
                phone: "0987654321"
            },
            paymentMethod: "Credit Card",
            totalAmount: p2.price * 2,
            paymentStatus: "paid",
            paymentResult: { id: "T987654321", status: "success" },
            orderStatus: "shipped"
        });
        await o2.save();
        console.log(`Created order for user ${anyUser.email} with amount ${o2.totalAmount}`);

        const o3 = new Order({
            user: anyUser._id,
            orderItems: [
                {
                    name: p3.title,
                    qty: 1,
                    image: p3.image,
                    price: p3.price,
                    product: p3._id
                }
            ],
            shippingAddress: {
                address: "789 Broadway",
                city: "Star City",
                postalCode: "10003",
                country: "US",
                phone: "1122334455"
            },
            paymentMethod: "PhonePe",
            totalAmount: p3.price,
            paymentStatus: "pending",
            paymentResult: { id: "T753951268", status: "pending" },
            orderStatus: "pending"
        });
        await o3.save();
        console.log(`Created order for user ${anyUser.email} with amount ${o3.totalAmount}`);
    } else {
        console.log(`Already have ${orders.length} orders. Skipping order creation.`);
    }

    console.log("Seeding complete.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Failed to connect:", err);
    process.exit(1);
  });
