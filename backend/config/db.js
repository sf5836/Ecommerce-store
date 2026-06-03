const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      // options can be added if needed
    });
    console.log('MongoDB Connected: ' + conn.connection.host);
  } catch (error) {
    console.error('DB Error: ' + error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
