# Luxury E-Commerce Backend API

The backend for a high-performance, visually stunning e-commerce platform. Built with Node.js, Express, and MongoDB, featuring AI integration and secure authentication.

## 🚀 Key Features

- **AI Chatbot API**: Intelligent product search powered by Google Gemini AI.
- **Authentication**: JWT-based auth with Email Verification and Google OAuth.
- **Order Processing**: Integrated with PhonePe payment gateway.
- **Admin API**: Secure endpoints for managing products, categories, users, and orders.
- **Security**: Implementation of Helmet, Compression, and environmental secret protection.

## 🛠️ Technology Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose)
- **AI**: Google Generative AI (Gemini)
- **Cloud Storage**: Cloudinary (Image storage)
- **Payments**: PhonePe PG API

## 📦 Getting Started

### Prerequisites

- Node.js installed
- MongoDB URI
- Cloudinary Credentials
- Gemini API Key

### Installation

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Environment Setup**:
   - Create a `.env` file based on `.env.example`.
   - Fill in your database, AI, and storage credentials.

3. **Run the server**:
   ```bash
   npm start
   ```

## 🔒 Security

- Sensitive credentials are excluded via `.gitignore`.
- Security headers are enabled via `helmet`.
- Use `.env.example` as a template for production deployments.
