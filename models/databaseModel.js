const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config(); // Make sure this line is at the top

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Database running successfully'))
  .catch((err) => console.log('❌ Database connection error:', err));