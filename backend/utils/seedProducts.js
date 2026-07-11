// Seeds (or destroys) the Product collection from the frontend's real catalog.
// Usage: npm run seed          (upsert all products)
//        npm run seed:destroy  (delete all products)
require('dotenv').config();
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');

const TRENDORA_PRODUCTS = require(
  path.join(__dirname, '..', '..', 'frontend', 'js', 'products-data.js')
);

async function seed() {
  await connectDB();

  if (process.argv.includes('--destroy')) {
    const { deletedCount } = await Product.deleteMany({});
    console.log(`Deleted ${deletedCount} products`);
    await mongoose.disconnect();
    return;
  }

  const ops = TRENDORA_PRODUCTS.map((p) => ({
    updateOne: {
      filter: { slug: p.id },
      update: {
        $set: {
          slug: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          category: p.category,
          image: p.image,
          featured: Boolean(p.featured),
        },
      },
      upsert: true,
    },
  }));

  const result = await Product.bulkWrite(ops);
  console.log(
    `Seeded products — inserted: ${result.upsertedCount}, updated: ${result.modifiedCount}, unchanged: ${
      TRENDORA_PRODUCTS.length - result.upsertedCount - result.modifiedCount
    }`
  );

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
