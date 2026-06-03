/**
 * Simple seeder script to populate products collection with sample data
 * Run: node seeder.js
 */
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const Product = require('./models/Product');
const fs = require('fs');

const run = async () => {
  try {
    await connectDB();
    const dataPath = path.join(__dirname, 'data', 'products.json');
    const raw = fs.readFileSync(dataPath, 'utf8');
    const products = JSON.parse(raw);

    await Product.deleteMany({});
    await Product.insertMany(products);
    console.log('Seeded products:', products.length);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
