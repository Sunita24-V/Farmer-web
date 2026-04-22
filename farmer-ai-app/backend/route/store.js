const express = require('express');
const OpenAI = require('openai');

const Product = require('../models/Product');
const Order = require('../models/Order');
const Cart = require('../models/Cart');

const router = express.Router();
const configuredApiKey = (process.env.OPENAI_API_KEY || '').trim();
const hasUsableApiKey =
  configuredApiKey &&
  !configuredApiKey.toLowerCase().includes('your_openai_api_key_here') &&
  !configuredApiKey.toLowerCase().includes('replace_me');
const openai = hasUsableApiKey ? new OpenAI({ apiKey: configuredApiKey }) : null;

const categories = [
  {
    id: 'fruits',
    title: 'Fruits',
    subtitle: 'Fresh produce from farmers',
    image:
      'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=900&q=80',
    blurb: 'Buy fruits directly from growers and reduce extra commission costs.',
  },
  {
    id: 'vegetables',
    title: 'Vegetables',
    subtitle: 'Daily kitchen essentials',
    image:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
    blurb: 'Daily-use vegetables listed in a simple marketplace format.',
  },
  {
    id: 'fertilizer',
    title: 'Fertilizer',
    subtitle: 'Crop nutrition support',
    image:
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
    blurb: 'Compare basic fertilizer options before buying from sellers.',
  },
  {
    id: 'pesticide',
    title: 'Pesticide',
    subtitle: 'Plant protection products',
    image:
      'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=900&q=80',
    blurb: 'View common pesticide items and combine them with plant review suggestions.',
  },
];

const defaultProductImages = {
  fruits:
    'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=900&q=80',
  vegetables:
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
  fertilizer:
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=900&q=80',
  pesticide:
    'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=900&q=80',
};

const farmingStyles = ['Organic', 'Natural', 'Residue-Free', 'Traditional', 'Hydroponic', 'Standard supply'];
const reviewModes = {
  plant: 'plant-disease',
  soil: 'soil-disease',
};
let defaultsEnsured = false;

async function ensureProductDefaults() {
  if (defaultsEnsured) {
    return;
  }

  const products = await Product.find();

  for (const [index, product] of products.entries()) {
    let changed = false;

    if (!product.originPlace) {
      product.originPlace = product.location;
      changed = true;
    }

    if (!product.deliveryDays || product.deliveryDays < 1) {
      product.deliveryDays = (index % 3) + 2;
      changed = true;
    }

    if (product.quantityAvailable === undefined || product.quantityAvailable === null) {
      product.quantityAvailable = ((index % 5) + 3) * 10;
      changed = true;
    }

    if (!product.farmingStyle) {
      product.farmingStyle =
        product.category === 'fertilizer' || product.category === 'pesticide'
          ? 'Standard supply'
          : index % 2 === 0
            ? 'Organic'
            : 'Natural';
      changed = true;
    }

    if (!product.ownerName) {
      product.ownerName = product.seller;
      changed = true;
    }

    if (!product.ownerLocation) {
      product.ownerLocation = product.location;
      changed = true;
    }

    if (product.createdByUser === undefined) {
      product.createdByUser = false;
      changed = true;
    }

    if (changed) {
      await product.save();
    }
  }

  defaultsEnsured = true;
}

function slugify(value) {
  return value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizeProduct(product) {
  return {
    id: product._id.toString(),
    category: product.category,
    name: product.name,
    image: product.image,
    price: product.price,
    unit: product.unit,
    seller: product.seller,
    location: product.location,
    originPlace: product.originPlace,
    deliveryDays: product.deliveryDays,
    quantityAvailable: product.quantityAvailable,
    farmingStyle: product.farmingStyle,
    details: product.details,
    createdByUser: product.createdByUser,
    ownerName: product.ownerName,
    ownerLocation: product.ownerLocation,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

function buildProductRecord(data) {
  const role = (data.role || '').toString().trim().toLowerCase();
  const category = categories.find((item) => item.id === data.category);

  if (role !== 'farmer') {
    return { error: 'Only farmers can add products to the marketplace.' };
  }

  if (!category) {
    return { error: 'Choose a valid product category.' };
  }

  const name = (data.name || '').toString().trim();
  const seller = (data.seller || '').toString().trim();
  const location = (data.location || '').toString().trim();
  const originPlace = (data.originPlace || '').toString().trim();
  const details = (data.details || '').toString().trim();
  const unit = (data.unit || '').toString().trim();
  const image = (data.image || '').toString().trim();
  const farmingStyle = (data.farmingStyle || '').toString().trim();
  const price = Number(data.price);
  const deliveryDays = Number(data.deliveryDays);
  const quantityAvailable = Number(data.quantityAvailable);

  if (
    !name ||
    !seller ||
    !location ||
    !originPlace ||
    !details ||
    !unit ||
    !farmingStyle ||
    Number.isNaN(price) ||
    price <= 0 ||
    Number.isNaN(deliveryDays) ||
    deliveryDays <= 0 ||
    Number.isNaN(quantityAvailable) ||
    quantityAvailable <= 0
  ) {
    return {
      error:
        'Name, seller, location, origin place, details, unit, farming style, delivery days, quantity, and a valid price are required.',
    };
  }

  return {
    category: category.id,
    name,
    image: image || defaultProductImages[category.id],
    price,
    unit,
    seller,
    location,
    originPlace,
    deliveryDays,
    quantityAvailable,
    farmingStyle: farmingStyles.includes(farmingStyle) ? farmingStyle : farmingStyle,
    details,
    createdByUser: true,
    ownerName: seller,
    ownerLocation: location,
    slug: `${category.id}-${slugify(name) || 'item'}`,
  };
}

async function getBuyerCartDocument(buyerName, buyerLocation) {
  if (!buyerName || !buyerLocation) {
    return null;
  }

  let cart = await Cart.findOne({ buyerName, buyerLocation });

  if (!cart) {
    cart = await Cart.create({ buyerName, buyerLocation, items: [] });
  }

  return cart;
}

async function formatCart(cartDocument) {
  if (!cartDocument || !cartDocument.items.length) {
    return {
      items: [],
      totalItems: 0,
      totalAmount: 0,
    };
  }

  const products = await Product.find({
    _id: { $in: cartDocument.items.map((item) => item.productId) },
  });
  const productMap = new Map(products.map((product) => [product._id.toString(), product]));

  const items = cartDocument.items
    .map((entry) => {
      const product = productMap.get(entry.productId.toString());

      if (!product) {
        return null;
      }

      return {
        id: product._id.toString(),
        name: product.name,
        price: product.price,
        unit: product.unit,
        seller: product.seller,
        image: product.image,
        location: product.location,
        originPlace: product.originPlace,
        deliveryDays: product.deliveryDays,
        farmingStyle: product.farmingStyle,
        quantity: entry.quantity,
        availableQuantity: product.quantityAvailable,
        total: product.price * entry.quantity,
      };
    })
    .filter(Boolean);

  return {
    items,
    totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    totalAmount: items.reduce((sum, item) => sum + item.total, 0),
  };
}

function buildFallbackDiagnosis(data) {
  const description = (data.description || '').toLowerCase();
  const reviewType = data.reviewType === reviewModes.soil ? reviewModes.soil : reviewModes.plant;
  const cropName = (data.cropName || 'the crop').trim();

  if (reviewType === reviewModes.soil) {
    if (description.includes('white') || description.includes('salt')) {
      return {
        source: 'fallback',
        mode: reviewModes.soil,
        title: 'Likely soil salinity stress',
        diseaseName: 'Soil salinity build-up',
        confidence: 72,
        damagePercent: 34,
        severity: 'Moderate',
        summary:
          `The soil pattern for ${cropName} most closely matches salinity stress, which often limits root water uptake and slows growth.`,
        causes: [
          'Repeated irrigation with mineral-heavy water.',
          'Poor drainage causing salts to remain near the root zone.',
          'Surface crusting after evaporation.',
        ],
        actions: [
          'Flush the root zone with good-quality water if drainage is available.',
          'Add organic matter and gypsum only after checking soil pH and EC.',
          'Pause high-salt fertilizer application until the soil test is reviewed.',
        ],
        prevention: [
          'Test EC and pH before the next fertigation cycle.',
          'Improve drainage channels and avoid standing water.',
          'Use split fertilizer doses instead of heavy single applications.',
        ],
      };
    }

    return {
      source: 'fallback',
      mode: reviewModes.soil,
      title: 'Likely soil nutrient imbalance',
      diseaseName: 'Soil fertility imbalance',
      confidence: 68,
      damagePercent: 28,
      severity: 'Moderate',
      summary:
        `The soil issue around ${cropName} appears closer to a nutrient imbalance or poor soil condition rather than a clear infection.`,
      causes: [
        'Low organic matter and uneven nutrient supply.',
        'Compaction reducing root activity.',
        'Irrigation inconsistency around the root zone.',
      ],
      actions: [
        'Test soil for pH, EC, nitrogen, phosphorus, and potassium.',
        'Add well-decomposed compost and improve aeration near the crop base.',
        'Adjust fertilizer application only after test results confirm the shortage.',
      ],
      prevention: [
        'Keep a regular soil testing schedule.',
        'Rotate crops and use organic amendments.',
        'Monitor moisture evenly across the field.',
      ],
    };
  }

  if (description.includes('yellow') && description.includes('spot')) {
    return {
      source: 'fallback',
      mode: reviewModes.plant,
      title: 'Likely early blight infection',
      diseaseName: 'Early blight',
      confidence: 78,
      damagePercent: 32,
      severity: 'Moderate',
      summary:
        `The leaf symptoms on ${cropName} are most consistent with early blight, especially when yellowing and brown spotting appear together.`,
      causes: [
        'High leaf wetness after rain or overhead watering.',
        'Fungal spread from infected plant debris.',
        'Poor airflow between plants.',
      ],
      actions: [
        'Remove heavily infected leaves and keep them away from the field.',
        'Use a crop-safe fungicide after confirming compatibility with the crop stage.',
        'Reduce leaf wetness by improving spacing and watering at the soil level.',
      ],
      prevention: [
        'Avoid repeated overhead irrigation.',
        'Rotate crops and remove infected residue after harvest.',
        'Monitor disease spread every 2 to 3 days.',
      ],
    };
  }

  return {
    source: 'fallback',
    mode: reviewModes.plant,
    title: 'Likely nutrient or stress-related leaf disorder',
    diseaseName: 'General leaf stress',
    confidence: 64,
    damagePercent: 22,
    severity: 'Moderate',
    summary:
      `The visible issue on ${cropName} is more likely a moderate stress pattern, but the exact disease is still uncertain from the current input.`,
    causes: [
      'Uneven irrigation or heat stress.',
      'Possible nutrient deficiency.',
      'Early-stage pest or fungal pressure.',
    ],
    actions: [
      'Inspect both upper and lower leaf surfaces for insects, spots, or fungal growth.',
      'Compare 10 to 15 plants in different sections to estimate spread.',
      'Use fertilizer or pesticide only after confirming the dominant symptom pattern.',
    ],
    prevention: [
      'Keep moisture levels stable.',
      'Maintain a weekly field scouting routine.',
      'Use balanced nutrition based on crop stage.',
    ],
  };
}

function normalizeList(values, fallbackValues) {
  if (!Array.isArray(values) || !values.length) {
    return fallbackValues;
  }

  const cleaned = values
    .map((value) => String(value || '').trim())
    .filter(Boolean)
    .slice(0, 3);

  if (!cleaned.length) {
    return fallbackValues;
  }

  while (cleaned.length < 3) {
    cleaned.push(fallbackValues[cleaned.length]);
  }

  return cleaned;
}

function extractJsonObject(rawText) {
  const text = String(rawText || '').trim();

  if (!text) {
    return '{}';
  }

  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    return '{}';
  }

  return text.slice(start, end + 1);
}

function normalizeDiagnosis(parsed, fallback) {
  const allowedSeverities = ['Low', 'Moderate', 'High', 'Severe'];
  const severity = allowedSeverities.includes(parsed.severity) ? parsed.severity : fallback.severity;

  return {
    source: 'ai',
    mode: parsed.mode === reviewModes.soil ? reviewModes.soil : parsed.mode === reviewModes.plant ? reviewModes.plant : fallback.mode,
    title: String(parsed.title || fallback.title).trim(),
    diseaseName: String(parsed.diseaseName || fallback.diseaseName).trim(),
    confidence: Math.max(0, Math.min(100, Number(parsed.confidence) || fallback.confidence)),
    damagePercent: Math.max(0, Math.min(100, Number(parsed.damagePercent) || fallback.damagePercent)),
    severity,
    summary: String(parsed.summary || fallback.summary).trim(),
    causes: normalizeList(parsed.causes, fallback.causes),
    actions: normalizeList(parsed.actions, fallback.actions),
    prevention: normalizeList(parsed.prevention, fallback.prevention),
  };
}

async function buildAiDiagnosis(data) {
  if (!openai) {
    return buildFallbackDiagnosis(data);
  }

  const reviewType = data.reviewType === reviewModes.soil ? reviewModes.soil : reviewModes.plant;
  const analysisFocus =
    reviewType === reviewModes.soil
      ? 'soil disease, soil disorder, nutrient imbalance, salinity, toxicity, compaction, or root-zone issue'
      : 'plant disease, visible infection, pest-linked disease pattern, or nutrient-related leaf disorder';

  const input = [
    {
      role: 'system',
      content: [
        {
          type: 'input_text',
          text:
            'You are an expert agriculture diagnostician. Return only valid JSON with keys: mode, title, diseaseName, confidence, damagePercent, severity, summary, causes, actions, prevention. confidence and damagePercent must be integers from 0 to 100. severity must be one of Low, Moderate, High, Severe. causes/actions/prevention must each be arrays of exactly 3 concise farmer-friendly strings. Make the diagnosis as specific as possible from the evidence, but if uncertain choose the most likely problem and explain it clearly.',
        },
      ],
    },
    {
      role: 'user',
      content: [
        {
          type: 'input_text',
          text: `Diagnosis mode: ${reviewType}. Analyze for ${analysisFocus}. Crop: ${(data.cropName || 'Not provided').trim() || 'Not provided'}. Description: ${(data.description || 'No description provided.').trim()}.`,
        },
      ],
    },
  ];

  if (data.imageDataUrl) {
    input[1].content.push({
      type: 'input_image',
      image_url: data.imageDataUrl,
    });
  }

  const response = await openai.responses.create({
    model: 'gpt-4.1-mini',
    input,
  });

  try {
    const parsed = JSON.parse(extractJsonObject(response.output_text));
    const fallback = buildFallbackDiagnosis(data);
    return normalizeDiagnosis(parsed, fallback);
  } catch (error) {
    return buildFallbackDiagnosis(data);
  }
}

router.use(async (request, response, next) => {
  try {
    await ensureProductDefaults();
    next();
  } catch (error) {
    next(error);
  }
});

router.get('/categories', (request, response) => {
  response.json(categories);
});

router.get('/products', async (request, response) => {
  const { category } = request.query;
  const query = category ? { category } : {};
  const products = await Product.find(query).sort({ createdAt: -1 });
  response.json(products.map(normalizeProduct));
});

router.post('/products', async (request, response) => {
  const payload = buildProductRecord(request.body || {});

  if (payload.error) {
    response.status(400).json({ message: payload.error });
    return;
  }

  const product = await Product.create(payload);

  response.status(201).json({
    message: `${product.name} has been added to the marketplace.`,
    product: normalizeProduct(product),
  });
});

router.get('/cart', async (request, response) => {
  const buyerName = (request.query.buyerName || '').toString().trim();
  const buyerLocation = (request.query.buyerLocation || '').toString().trim();
  const cart = await getBuyerCartDocument(buyerName, buyerLocation);
  response.json(await formatCart(cart));
});

router.post('/cart', async (request, response) => {
  const { productId } = request.body || {};
  const buyerName = (request.body?.buyerName || '').toString().trim();
  const buyerLocation = (request.body?.buyerLocation || '').toString().trim();
  const requestedQuantity = Math.max(1, Number(request.body?.quantity || 1));
  const product = await Product.findById(productId);

  if (!buyerName || !buyerLocation) {
    response.status(400).json({ message: 'Buyer name and location are required.' });
    return;
  }

  if (!product) {
    response.status(404).json({ message: 'Product not found' });
    return;
  }

  if (product.quantityAvailable <= 0) {
    response.status(400).json({ message: 'This product is currently sold out.' });
    return;
  }

  const cart = await getBuyerCartDocument(buyerName, buyerLocation);
  const existing = cart.items.find((item) => item.productId.toString() === productId);
  const nextQuantity = (existing ? existing.quantity : 0) + requestedQuantity;

  if (nextQuantity > product.quantityAvailable) {
    response.status(400).json({ message: `Only ${product.quantityAvailable} ${product.unit} available right now.` });
    return;
  }

  if (existing) {
    existing.quantity = nextQuantity;
  } else {
    cart.items.push({
      productId: product._id,
      quantity: requestedQuantity,
    });
  }

  await cart.save();

  response.json({
    message: `${product.name} added to cart`,
    cart: await formatCart(cart),
  });
});

router.patch('/cart/:productId', async (request, response) => {
  const { productId } = request.params;
  const buyerName = (request.body?.buyerName || '').toString().trim();
  const buyerLocation = (request.body?.buyerLocation || '').toString().trim();
  const quantity = Number(request.body?.quantity || 1);
  const product = await Product.findById(productId);
  const cart = await getBuyerCartDocument(buyerName, buyerLocation);
  const item = cart?.items.find((entry) => entry.productId.toString() === productId);

  if (!buyerName || !buyerLocation) {
    response.status(400).json({ message: 'Buyer name and location are required.' });
    return;
  }

  if (!item || !product) {
    response.status(404).json({ message: 'Cart item not found' });
    return;
  }

  if (quantity <= 0) {
    cart.items = cart.items.filter((entry) => entry.productId.toString() !== productId);
  } else {
    if (quantity > product.quantityAvailable) {
      response.status(400).json({ message: `Only ${product.quantityAvailable} ${product.unit} available right now.` });
      return;
    }

    item.quantity = quantity;
  }

  await cart.save();

  response.json({
    message: 'Cart updated',
    cart: await formatCart(cart),
  });
});

router.delete('/cart/:productId', async (request, response) => {
  const buyerName = (request.query.buyerName || '').toString().trim();
  const buyerLocation = (request.query.buyerLocation || '').toString().trim();
  const cart = await getBuyerCartDocument(buyerName, buyerLocation);

  if (!buyerName || !buyerLocation) {
    response.status(400).json({ message: 'Buyer name and location are required.' });
    return;
  }

  cart.items = cart.items.filter((entry) => entry.productId.toString() !== request.params.productId);
  await cart.save();

  response.json({
    message: 'Item removed from cart',
    cart: await formatCart(cart),
  });
});

router.post('/checkout', async (request, response) => {
  const { customerName = 'Customer', location = 'Not provided' } = request.body || {};
  const buyerName = customerName.toString().trim();
  const buyerLocation = location.toString().trim();
  const cart = await getBuyerCartDocument(buyerName, buyerLocation);

  if (!cart || !cart.items.length) {
    response.status(400).json({ message: 'Cart is empty' });
    return;
  }

  const productIds = cart.items.map((item) => item.productId);
  const dbProducts = await Product.find({ _id: { $in: productIds } });
  const productMap = new Map(dbProducts.map((product) => [product._id.toString(), product]));

  for (const cartItem of cart.items) {
    const product = productMap.get(cartItem.productId.toString());

    if (!product || product.quantityAvailable < cartItem.quantity) {
      response.status(400).json({
        message: `${product?.name || 'A product'} does not have enough stock to complete checkout.`,
      });
      return;
    }
  }

  const orderItems = [];
  let totalItems = 0;
  let totalAmount = 0;
  let maxDeliveryDays = 0;

  for (const cartItem of cart.items) {
    const product = productMap.get(cartItem.productId.toString());

    product.quantityAvailable -= cartItem.quantity;
    await product.save();

    const total = product.price * cartItem.quantity;
    totalItems += cartItem.quantity;
    totalAmount += total;
    maxDeliveryDays = Math.max(maxDeliveryDays, Number(product.deliveryDays) || 0);
    const estimatedDeliveryDate = new Date();
    estimatedDeliveryDate.setDate(estimatedDeliveryDate.getDate() + (Number(product.deliveryDays) || 0));

    orderItems.push({
      productId: product._id,
      name: product.name,
      price: product.price,
      unit: product.unit,
      seller: product.seller,
      location: product.location,
      originPlace: product.originPlace,
      farmingStyle: product.farmingStyle,
      image: product.image,
      quantity: cartItem.quantity,
      total,
      estimatedDeliveryDate,
      ownerName: product.ownerName,
      ownerLocation: product.ownerLocation,
    });
  }

  const orderEstimatedDeliveryDate = new Date();
  orderEstimatedDeliveryDate.setDate(orderEstimatedDeliveryDate.getDate() + maxDeliveryDays);

  const order = await Order.create({
    orderId: `ORD-${Date.now()}`,
    customerName: buyerName,
    location: buyerLocation,
    totalAmount,
    totalItems,
    estimatedDeliveryDate: orderEstimatedDeliveryDate,
    items: orderItems,
  });

  cart.items = [];
  await cart.save();

  response.json({
    message: 'Order placed successfully',
    order,
    cart: await formatCart(cart),
  });
});

router.get('/orders', async (request, response) => {
  const customerName = (request.query.customerName || '').toString().trim();
  const location = (request.query.location || '').toString().trim();
  const query = {};

  if (customerName) {
    query.customerName = customerName;
  }

  if (location) {
    query.location = location;
  }

  const orders = await Order.find(query).sort({ createdAt: -1 }).limit(50);
  response.json(orders);
});

router.get('/farmer-dashboard', async (request, response) => {
  const ownerName = (request.query.ownerName || '').toString().trim();
  const ownerLocation = (request.query.ownerLocation || '').toString().trim();

  if (!ownerName || !ownerLocation) {
    response.status(400).json({ message: 'ownerName and ownerLocation are required.' });
    return;
  }

  const products = await Product.find({
    ownerName,
    ownerLocation,
  }).sort({ createdAt: -1 });

  const orders = await Order.find({
    items: {
      $elemMatch: {
        ownerName,
        ownerLocation,
      },
    },
  }).sort({ createdAt: -1 });

  let totalUnitsSold = 0;
  let totalRevenue = 0;

  const recentSales = orders
    .map((order) => {
      const ownedItems = order.items.filter(
        (item) => item.ownerName === ownerName && item.ownerLocation === ownerLocation
      );

      const orderRevenue = ownedItems.reduce((sum, item) => sum + item.total, 0);
      const unitsSold = ownedItems.reduce((sum, item) => sum + item.quantity, 0);

      totalUnitsSold += unitsSold;
      totalRevenue += orderRevenue;

      return {
        orderId: order.orderId,
        customerName: order.customerName,
        createdAt: order.createdAt,
        unitsSold,
        orderRevenue,
        items: ownedItems,
      };
    })
    .filter((order) => order.items.length)
    .slice(0, 5);

  response.json({
    totalProducts: products.length,
    activeListings: products.filter((product) => product.quantityAvailable > 0).length,
    totalStockAvailable: products.reduce((sum, product) => sum + product.quantityAvailable, 0),
    totalUnitsSold,
    totalRevenue,
    products: products.map(normalizeProduct),
    recentSales,
  });
});

router.post('/plant-review', async (request, response) => {
  try {
    const result = await buildAiDiagnosis(request.body || {});
    response.json(result);
  } catch (error) {
    response.json(buildFallbackDiagnosis(request.body || {}));
  }
});

module.exports = router;
