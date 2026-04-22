const Product = require('../models/Product');

const seedData = [
  {
    category: 'fruits',
    name: 'Mango',
    image:
      'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=900&q=80',
    price: 120,
    unit: 'kg',
    seller: 'Patil Farms',
    location: 'Ratnagiri',
    originPlace: 'Ratnagiri',
    deliveryDays: 2,
    quantityAvailable: 60,
    farmingStyle: 'Organic',
    details: 'Sweet export quality mango directly from farmer stock.',
  },
  {
    category: 'fruits',
    name: 'Banana',
    image:
      'https://images.unsplash.com/photo-1574226516831-e1dff420e37f?auto=format&fit=crop&w=900&q=80',
    price: 55,
    unit: 'dozen',
    seller: 'Green Leaf Growers',
    location: 'Jalgaon',
    originPlace: 'Jalgaon',
    deliveryDays: 2,
    quantityAvailable: 90,
    farmingStyle: 'Natural',
    details: 'Fresh banana bunches for daily retail and shop supply.',
  },
  {
    category: 'vegetables',
    name: 'Tomato',
    image:
      'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80',
    price: 24,
    unit: 'kg',
    seller: 'Sai Vegetables',
    location: 'Pune',
    originPlace: 'Pune',
    deliveryDays: 1,
    quantityAvailable: 85,
    farmingStyle: 'Residue-Free',
    details: 'Fresh tomato stock for local buyers and shops.',
  },
  {
    category: 'fertilizer',
    name: 'Urea Bag',
    image:
      'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=900&q=80',
    price: 280,
    unit: 'bag',
    seller: 'Kisan Input Store',
    location: 'Ahmednagar',
    originPlace: 'Ahmednagar',
    deliveryDays: 2,
    quantityAvailable: 40,
    farmingStyle: 'Standard supply',
    details: 'Standard nitrogen fertilizer for common field use.',
  },
  {
    category: 'pesticide',
    name: 'Neem Based Spray',
    image:
      'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=900&q=80',
    price: 480,
    unit: 'litre',
    seller: 'Plant Guard Shop',
    location: 'Pune',
    originPlace: 'Pune',
    deliveryDays: 2,
    quantityAvailable: 25,
    farmingStyle: 'Standard supply',
    details: 'Used for light pest management in many crop types.',
  },
];

async function initializeMarketplaceData() {
  const count = await Product.countDocuments();

  if (count > 0) {
    return;
  }

  await Product.insertMany(
    seedData.map((product) => ({
      ...product,
      createdByUser: false,
      ownerName: product.seller,
      ownerLocation: product.location,
    }))
  );
}

module.exports = {
  initializeMarketplaceData,
};
