const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

console.log('Starting backend server...');
console.log('Current directory:', __dirname);
console.log('MONGO_URI from env:', process.env.MONGO_URI || 'غير موجود');
console.log('PORT from env:', process.env.PORT || 'غير موجود');

dotenv.config();

const app = express();

console.log('Applying middleware...');

// Middleware
app.use(express.json());
app.use(cors({ origin: '*' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

console.log('Checking environment variables...');

// التحقق من المتغيرات
if (!process.env.JWT_SECRET) {
  console.error('Error: JWT_SECRET is not defined');
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error('Error: MONGO_URI is not defined');
  process.exit(1);
}
if (!process.env.PORT) {
  console.warn('PORT not defined in .env, using default 5000');
}

console.log('Starting MongoDB connection...');

// MongoDB Connection مع طباعة أكثر
const connectDB = async () => {
  try {
    console.log('Attempting to connect to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4,
    });
    console.log('MongoDB connected successfully');
  } catch (err) {
    console.error('MongoDB connection FAILED:', err.message);
    console.log('Will retry in 5 seconds...');
    setTimeout(connectDB, 5000);
  }
};

connectDB();

// Routes
console.log('Loading routes...');
app.use('/api/auth', require('./routes/auth'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/shifts', require('./routes/shifts'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/devices', require('./routes/device'));
app.use('/api/archive', require('./routes/archive'));
const leaveRoutes = require('./routes/leaves');
app.use('/api/leaves', leaveRoutes);

app.use('/api/insurance', require('./routes/insurance'));
// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'نظام الحضور والانصراف - API يعمل',
    status: 'online',
    time: new Date().toISOString(),
  });
});

console.log('Routes loaded successfully');

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Static files served at: http://localhost:${PORT}/uploads/`);
  console.log('Backend startup completed');
});
