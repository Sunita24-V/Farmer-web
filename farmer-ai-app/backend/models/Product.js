const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    seller: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    originPlace: {
      type: String,
      required: true,
      trim: true,
    },
    deliveryDays: {
      type: Number,
      required: true,
      min: 1,
    },
    quantityAvailable: {
      type: Number,
      required: true,
      min: 0,
    },
    farmingStyle: {
      type: String,
      required: true,
      trim: true,
    },
    details: {
      type: String,
      required: true,
      trim: true,
    },
    createdByUser: {
      type: Boolean,
      default: false,
    },
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },
    ownerLocation: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);
