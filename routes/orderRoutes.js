import express from "express";
import {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  checkPaymentStatus,
  cancelOrder,
  deleteOrder
} from "../controllers/orderController.js";
import { protectUser, protectAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();



router.post("/", protectUser, createOrder);


router.get("/mine", protectUser, getMyOrders);
router.get("/my-orders", protectUser, getMyOrders);


router.get("/status/:transactionId", protectUser, checkPaymentStatus);


router.put("/:id/cancel", protectUser, cancelOrder);


router.delete("/:id", protectUser, deleteOrder);


router.get("/:id", protectUser, getOrderById);




router.get("/admin/all", protectAdmin, getAllOrders);


router.put("/admin/:id/status", protectAdmin, updateOrderStatus);

export default router;
