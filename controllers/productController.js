import Product from "../models/Product.js";

export const createProduct = async (req, res) => {
  try {
    let imageUrl = null;
    console.log("--- Create Product Request ---");
    console.log("Body:", req.body);
    console.log("File:", req.file);
    console.log("----------------------------");

    if (req.file) {
      imageUrl = req.file.path; 
    } else {
      return res.status(400).json({ message: "Image is required" });
    }
    
    
    const productData = { ...req.body };

    
    if (productData.category && typeof productData.category === 'string') {
        try {
            productData.category = JSON.parse(productData.category);
        } catch (e) {
            
            productData.category = productData.category.split(',').map(c => c.trim());
        }
    }

    
    if (productData.tags && typeof productData.tags === 'string') {
        try {
            productData.tags = JSON.parse(productData.tags);
        } catch (e) {
             productData.tags = productData.tags.split(',').map(t => t.trim());
        }
    }

    const product = await Product.create({
      ...productData,
      image: imageUrl
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};


export const getProducts = async (req, res) => {
  const products = await Product.find();
  res.json(products);
};



export const updateProduct = async (req, res) => {
  try {
    let updateData = { ...req.body };
    
    if (req.file) {
      updateData.image = req.file.path;
    }

    
    const parseField = (fieldValue) => {
        if (!fieldValue) return [];
        if (Array.isArray(fieldValue)) return fieldValue;
        if (typeof fieldValue === 'string') {
            try {
                const parsed = JSON.parse(fieldValue);
                if (Array.isArray(parsed)) return parsed;
                return [parsed];
            } catch (e) {
                return fieldValue.split(',').map(item => item.trim()).filter(Boolean);
            }
        }
        return [fieldValue];
    };

    
    if (updateData.category !== undefined) {
        updateData.category = parseField(updateData.category);
    }

    
    if (updateData.tags !== undefined) {
        updateData.tags = parseField(updateData.tags);
    }

    const updated = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    
    if (!updated) {
        return res.status(404).json({ message: "Product not found" });
    }

    res.json(updated);
  } catch (err) {
      console.error("Update Error:", err);
      res.status(400).json({ message: err.message });
  }
};


export const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
      return res.status(404).json({ message: "Product not found" });
  }
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: "Product deleted" });
};

export const getSingleProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
        return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (err) {
    console.error("Error fetching single product:", err);
    res.status(500).json({ message: "Server error" });
  }
};

export const createProductReview = async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);

  if (product) {
    const alreadyReviewed = product.reviews.find(
      (r) => r.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
      return res.status(400).json({ message: "Product already reviewed" });
    }

    const review = {
      name: req.user.username || req.user.email, 
      rating: Number(rating),
      comment,
      user: req.user._id,
    };

    product.reviews.push(review);

    product.numReviews = product.reviews.length;

    product.rating =
      product.reviews.reduce((acc, item) => item.rating + acc, 0) /
      product.reviews.length;

    await product.save();
    res.status(201).json({ message: "Review added" });
  } else {
    res.status(404).json({ message: "Product not found" });
  }
};