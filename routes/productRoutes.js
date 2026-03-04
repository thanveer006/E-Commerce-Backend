import express from "express";
import upload from "../middlewares/upload.js";

import {
  createProduct,
  getProducts,
  updateProduct,
  deleteProduct,
  createProductReview,
  getSingleProduct
} from "../controllers/productController.js";
import { protectAdmin, adminOnly, protectUser } from "../middlewares/authMiddleware.js";


const router = express.Router();

router.get("/", getProducts);
router.get("/:id", getSingleProduct);
router.post("/:id/reviews", protectUser, createProductReview);

router.post("/", protectAdmin , adminOnly, upload.single("image"), createProduct);
router.put("/:id",protectAdmin , adminOnly, upload.single("image") ,updateProduct);
router.delete("/:id",protectAdmin , adminOnly, deleteProduct);

export default router;