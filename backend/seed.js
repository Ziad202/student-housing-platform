const mongoose = require('mongoose');
const connect = require('./database');
const { Property } = require('./models/Property');
const { listings, legacyGalleries } = require('./data');

async function seed() {
  await connect();
  await Property.init();
  let inserted = 0;
  let migrated = 0;

  for (const listing of listings) {
    await new Property(listing).validate();
    const now = new Date();
    const result = await Property.collection.updateOne(
      { slug: listing.slug },
      { $setOnInsert: { ...listing, createdAt: now, updatedAt: now } },
      { upsert: true },
    );
    inserted += result.upsertedCount;
    if (!result.upsertedCount) {
      const { slug, description, bookingUnit, capacity, beds, amenities } = listing;
      const update = await Property.collection.updateOne(
        { slug, description, bookingUnit, capacity, beds, amenities, images: legacyGalleries.get(slug) },
        { $set: { images: listing.images, updatedAt: now } },
      );
      migrated += update.modifiedCount;
    }
  }

  console.log(`Seed complete. ${inserted} added, ${migrated} existing galleries updated.`);
}

seed().catch((error) => {
  console.error('Seed failed:', error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
