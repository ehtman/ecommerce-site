/**
 * Adds preview-only sample review content to existing products.
 * Run with `npm run seed:reviews` from the server directory.
 *
 * Sample entries are stored separately from customer reviews, do not affect product ratings,
 * and are never labeled as verified purchases. This script refuses production environments.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import env from '../../config/env.js';
import { Product, SampleReview } from '../../modules/models.js';

const SAMPLE_REVIEWS_PER_PRODUCT = 4;

const REVIEWER_NAMES = [
  'Areeba Malik',
  'Hamza Raza',
  'Noor Siddiqui',
  'Zain Ahmed',
  'Mariam Shah',
  'Bilal Hussain',
  'Hira Khan',
  'Saad Iqbal',
  'Mehak Ali',
  'Daniyal Tariq',
  'Sana Farooq',
  'Usman Qureshi',
];

const TITLES = [
  'A nice everyday option',
  'Good quality so far',
  'Happy with this purchase',
  'Works well for me',
  'A practical choice',
  'Better than I expected',
];

const COMMENTS = [
  'The {product} has been easy to use so far. The quality feels good, and it suits what I needed.',
  'I like the look and finish of the {product}. It feels thoughtfully made and good value overall.',
  'The {product} works as expected and has been a useful addition to my routine. No complaints so far.',
  'After using the {product} for a while, I am pleased with the quality. It is a solid option for the price.',
  'The {product} is practical and feels well put together. I would consider it again for a similar purchase.',
  'Overall, the {product} has been a good experience for me. It does the job and looks nice too.',
  'I was looking for something straightforward, and the {product} has worked well for that. Happy with it.',
  'The {product} feels like a dependable everyday choice. The details are nice and it has met my expectations.',
];

const pick = (items) => items[Math.floor(Math.random() * items.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function makeSampleReview(product, slot) {
  const daysAgo = randomInt(20, 360);
  const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return {
    product: product._id,
    seedKey: `sample-seed-v1-${slot}`,
    reviewerName: pick(REVIEWER_NAMES),
    rating: pick([5, 4, 4, 5, 3, 4, 5]),
    title: pick(TITLES),
    comment: pick(COMMENTS).replaceAll('{product}', product.name),
    createdAt,
    updatedAt: createdAt,
  };
}

/**
 * Seeds four random sample entries per product.
 * Re-running fills any missing slots without duplicating or overwriting entries.
 */
export async function seedSampleReviews() {
  if (env.isProduction) {
    throw new Error('Sample reviews can only be seeded outside production.');
  }

  const products = await Product.find().select('_id name').lean();
  let added = 0;
  let existing = 0;

  for (const product of products) {
    const seedKeyPrefix = 'sample-seed-v1-';
    for (let slot = 1; slot <= SAMPLE_REVIEWS_PER_PRODUCT; slot += 1) {
      const result = await SampleReview.updateOne(
        { product: product._id, seedKey: `${seedKeyPrefix}${slot}` },
        { $setOnInsert: makeSampleReview(product, slot) },
        { upsert: true, timestamps: false },
      );
      if (result.upsertedCount) added += 1;
      else existing += 1;
    }
  }

  return { products: products.length, added, existing };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    if (env.isProduction) throw new Error('Sample reviews can only be seeded outside production.');
    await mongoose.connect(env.MONGO_URI);
    console.log('Connected. Seeding sample reviews…');
    const result = await seedSampleReviews();
    console.log(
      `✔ Sample reviews: ${result.added} added, ${result.existing} already existed across ${result.products} products`,
    );
    console.log('✔ Sample content is labeled as preview material and does not affect ratings');
  } catch (err) {
    console.error(`❌ Sample review seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}
