import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import crypto from "crypto";
import axios from "axios";



const MERCHANT_ID = "PGTESTPAYUAT86";
const SALT_KEY = "96434309-7796-489d-8924-ab56988a6076";
const SALT_INDEX = 1;
const PHONEPE_HOST_URL = "https://api-preprod.phonepe.com/apis/pg-sandbox";


export const createOrder = async (req, res) => {
  try {
    console.log("=== CREATE ORDER CALLED ===");
    console.log("Request Body:", req.body);
    const { orderItems, shippingAddress, paymentMethod, totalAmount } = req.body;

    if (!req.user) {
        console.error("User authentication failed - missing req.user");
        return res.status(401).json({ message: "User authentication failed" });
    }

    
    if (shippingAddress) {
        await User.findByIdAndUpdate(req.user._id, { address: shippingAddress });
    }

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({ message: "No order items" });
    }

    
    
    console.log("Formatting Order Items...");
    console.log("Formatting Order Items...");
    const dbOrderItems = orderItems.map((item) => {
        if (!item._id && !item.product) {
            console.error("Item is missing _id or product id:", item);
            throw new Error(`Product ID missing for item: ${item.name}`);
        }
        return {
            name: item.name,
            qty: item.quantity || item.qty, // handle both cases
            image: item.image,
            price: item.price,
            product: item._id || item.product, 
        };
    });
    console.log("Mapped Items:", dbOrderItems);

    
    console.log("Validating products and stock...");
    for (const item of dbOrderItems) {
      console.log(`Checking product ${item.product}`);
      const product = await Product.findById(item.product);
      if (!product) {
        console.error(`Product not found in DB: ${item.product}`);
        return res.status(404).json({ message: `Product not found: ${item.name}` });
      }
      if (product.stock < item.qty) {
        console.error(`Insufficient stock for ${product.title}. Needed: ${item.qty}, Have: ${product.stock}`);
        return res.status(400).json({ message: `Insufficient stock for: ${item.name}` });
      }
    }

    console.log("Validation passed. Creating Order object...");
    const transactionId = `T${Date.now()}`;

    
    const newOrder = new Order({
      user: req.user._id,
      orderItems: dbOrderItems,
      shippingAddress,
      paymentMethod: paymentMethod || "PhonePe",
      totalAmount,
      paymentStatus: paymentMethod === "Cash On Delivery" ? "pending" : "pending",
      paymentResult: {
        id: transactionId,
        status: "pending"
      },
      orderStatus: "pending",
    });

    let savedOrder;
    try {
        console.log("Saving new order to DB...");
        savedOrder = await newOrder.save();
        console.log("Order saved successfully:", savedOrder._id);

        console.log("Updating stock...");
        for (const item of dbOrderItems) {
            await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.qty } });
        }
        console.log("Stock updated.");

    } catch (dbError) {
        console.error("Database Save Error:", dbError);
        return res.status(400).json({ message: "Order creation failed (DB)", error: dbError.message });
    }

    
    if (paymentMethod === "Cash On Delivery") {
        return res.status(201).json({
            success: true,
            order: savedOrder,
            message: "Order placed successfully (Cash on Delivery)"
        });
    }

    // PhonePe expects amount in paise (integers only)
    const parsedAmount = parseFloat(totalAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
        return res.status(400).json({ message: "Invalid total amount" });
    }
    const amountInPaise = Math.round(parsedAmount * 100);

    
    const payload = {
      merchantId: MERCHANT_ID,
      merchantTransactionId: transactionId,
      merchantUserId: req.user._id.toString(),
      amount: amountInPaise, 
      redirectUrl: `${process.env.FRONTEND_URL}/payment/success/${transactionId}`,
      redirectMode: "REDIRECT",
      callbackUrl: "https://www.google.com", 
      mobileNumber: "9999999999", 
      paymentInstrument: {
        type: "PAY_PAGE", 
      },
    };

    const payloadString = JSON.stringify(payload);
    const base64EncodedPayload = Buffer.from(payloadString).toString("base64");

    const xVerify = crypto
      .createHash("sha256")
      .update(base64EncodedPayload + "/pg/v1/pay" + SALT_KEY)
      .digest("hex") + "###" + SALT_INDEX;

    try {
        const response = await axios.post(
            `${PHONEPE_HOST_URL}/pg/v1/pay`,
            { request: base64EncodedPayload },
            {
                headers: {
                    "Content-Type": "application/json",
                    "X-VERIFY": xVerify,
                    "Accept": "application/json"
                },
            }
        );

        
        res.status(201).json({
            success: true,
            order: savedOrder,
            paymentUrl: response.data.data.instrumentResponse.redirectInfo.url, 
            transactionId: transactionId 
        });

    } catch (apiError) {
        
        for (const item of dbOrderItems) {
            await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty } });
        }
        await Order.findByIdAndDelete(savedOrder._id);
        
        console.error("PhonePe API Error:", apiError.response ? apiError.response.data : apiError.message);
        
        
        const phonePeMsg = apiError.response?.data?.message || apiError.message;
        const phonePeCode = apiError.response?.data?.code || "UNKNOWN_ERROR";

        return res.status(500).json({ 
            message: `Payment Error: ${phonePeCode} - ${phonePeMsg}`, 
            details: apiError.response ? apiError.response.data : null
        });
    }

  } catch (error) {
    console.error("General Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};



export const getMyOrders = async (req, res) => {
  try {
    
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};



export const getOrderById = async (req, res) => {
  try {
    
    const order = await Order.findById(req.params.id).populate("user", "name email");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    
    
    if (req.user.role !== "admin" && order.user._id.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "Not authorized to view this order" });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch order", error: error.message });
  }
};



export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({}).populate("user", "id name").sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};



export const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    
    order.orderStatus = req.body.status || order.orderStatus;

    if (req.body.status === "delivered") {
      order.deliveredAt = Date.now();
    }

    const updatedOrder = await order.save();
    res.json(updatedOrder);

  } catch (error) {
    res.status(500).json({ message: "Update failed", error: error.message });
  }
};


export const checkPaymentStatus = async (req, res) => {
    try {
        const { transactionId } = req.params;

        const xVerify = crypto
            .createHash("sha256")
            .update(`/pg/v1/status/${MERCHANT_ID}/${transactionId}` + SALT_KEY)
            .digest("hex") + "###" + SALT_INDEX;

        const response = await axios.get(
            `${PHONEPE_HOST_URL}/pg/v1/status/${MERCHANT_ID}/${transactionId}`,
            {
                headers: {
                    "Content-Type": "application/json",
                    "X-VERIFY": xVerify,
                    "X-MERCHANT-ID": MERCHANT_ID,
                },
            }
        );

        if (response.data.code === "PAYMENT_SUCCESS") {
            
            const order = await Order.findOne({ "paymentResult.id": transactionId });
            if (order) {
                order.paymentStatus = "paid";
                order.paymentResult.status = "success";
                order.orderStatus = "processing"; 
                order.paymentResult.update_time = Date.now();
                await order.save();
            }
            return res.status(200).json({ success: true, message: "Payment Successful" });
        } else {
            return res.status(400).json({ success: false, message: "Payment Failed or Pending" });
        }

    } catch (error) {
        console.error("Check Status Error:", error.message);
        res.status(500).json({ message: "Status check failed", error: error.message });
    }
};



export const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(401).json({ message: "Not authorized" });
    }

    if (order.orderStatus === "shipped" || order.orderStatus === "delivered") {
         return res.status(400).json({ message: "Cannot cancel order that has already been shipped or delivered." });
    }

    order.orderStatus = "cancelled";
    
    
    if (order.orderItems && order.orderItems.length > 0) {
        for (const item of order.orderItems) {
            await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.qty } });
        }
    }
    
    await order.save();
    res.json({ message: "Order cancelled successfully", order });

  } catch (error) {
    res.status(500).json({ message: "Cancel failed", error: error.message });
  }
};


export const deleteOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        
        if (order.user.toString() !== req.user._id.toString() && req.user.role !== "admin") {
            return res.status(401).json({ message: "Not authorized" });
        }

        
        if (order.orderStatus !== "cancelled" && order.orderStatus !== "delivered") {
             return res.status(400).json({ message: "Can only delete cancelled or delivered orders." });
        }

        await Order.findByIdAndDelete(req.params.id);
        res.json({ message: "Order deleted successfully" });

    } catch (error) {
        res.status(500).json({ message: "Delete failed", error: error.message });
    }
};
