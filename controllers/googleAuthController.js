import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library"; 

import sendEmail from "../utils/sendEmail.js";



const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


export const googleAuth = async (req, res) => {
  try {
    
    const { credential } = req.body;

    
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    
    const payload = ticket.getPayload();
    const { email, name, sub: googleId } = payload; 

    
    let user = await User.findOne({ email });

    if (user && user.isBanned) {
      return res.status(403).json({ message: "Access denied. Your account has been banned." });
    }

    if (!user) {
      
      user = await User.create({
        name: name,
        email: email,
        password: "google-" + googleId, 
        googleId: googleId,
        isVerified: true 
      });

      
      const welcomeMessage = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #4CAF50;">Welcome to E-Commerce!</h2>
          <p>Hi ${user.name},</p>
          <p>You have successfully signed up using Google. We are thrilled to have you on board!</p>
          <p>Start shopping now and discover amazing deals.</p>
          <a href="${process.env.FRONTEND_URL}" style="display: inline-block; background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 20px 0;">Go to Store</a>
        </div>
      `;

      try {
        await sendEmail({
          email: user.email,
          subject: "Welcome to E-Commerce!",
          message: welcomeMessage,
        });
      } catch (emailError) {
        console.error("Failed to send Google welcome email:", emailError.message);
        
      }
    }

    
    
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    
    res.status(200).json({
      message: "Google login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role, // Ensure role is included if available
      }
    });

  } catch (error) {
    console.error("Google auth error:", error);
    res.status(500).json({ message: "Google login failed", error: error.message });
  }
};
