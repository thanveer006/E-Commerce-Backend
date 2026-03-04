import express from "express";
import { registerUser, loginUser, getProfile, verifyEmailToken, updateUserProfile } from "../controllers/userController.js";
import { protectUser } from "../middlewares/authMiddleware.js";
import { googleAuth } from "../controllers/googleAuthController.js";

const router = express.Router();

router.post("/register", registerUser);

router.get("/verify-email", verifyEmailToken); 
router.post("/login", loginUser);
router.post("/google", googleAuth); 
router.get("/profile", protectUser, getProfile);
router.put("/profile", protectUser, updateUserProfile);

export default router;
