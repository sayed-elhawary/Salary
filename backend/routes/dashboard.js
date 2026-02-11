const express = require('express');
const jwt = require('jsonwebtoken');

const router = express.Router();

// Middleware بسيط للتحقق من التوكن (يمكن نقله لاحقًا إلى middleware/auth.js)
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // يمكن استخدامه في الروتات اللاحقة
    next();
  } catch (err) {
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// روت محمي - مثال
router.get('/', verifyToken, (req, res) => {
  res.json({
    message: `مرحباً ${req.user.role}!`,
    user: {
      id: req.user.id,
      role: req.user.role,
    },
  });
});

module.exports = router;
