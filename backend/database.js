const { resolve } = require('node:path');
const mongoose = require('mongoose');

require('dotenv').config({ path: resolve(__dirname, '.env'), quiet: true });

async function connect() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/student_housing';
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
}

module.exports = connect;
