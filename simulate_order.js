import fetch from 'node-fetch';

const runTest = async () => {
    try {
        console.log("1. Logging in...");
        const loginRes = await fetch("http://localhost:3000/api/users/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "thanveerahd06@gmail.com", password: "123456" }) 
        });
        
        const userData = await loginRes.json();
        if (!loginRes.ok) {
            console.error("Login failed:", userData);
            return;
        }
        
        const token = userData.token;
        console.log("Logged in, got token:", token);

        console.log("3. Placing order...");
        const orderData = {
            orderItems: [
                {
                    product: "64db73f6b45a6c001f2b1a1a", // Might fail validation if not exist, let's see
                    name: "Test item",
                    quantity: 1,
                    image: "test.jpg",
                    price: 100
                }
            ],
            shippingAddress: {
                address: "123 Test",
                city: "City",
                postalCode: "12345",
                country: "India"
            },
            paymentMethod: "Cash On Delivery",
            itemsPrice: 100,
            shippingPrice: 0,
            taxPrice: 5,
            totalPrice: 105
        };

        const orderRes = await fetch("http://localhost:3000/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(orderData)
        });

        const orderDataRes = await orderRes.json();
        console.log("Order Response Status:", orderRes.status);
        console.log("Order Response Body:", orderDataRes);

    } catch (err) {
        console.error("Test Script Error:", err);
    }
};

runTest();
