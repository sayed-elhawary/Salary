// backend/routes/recruitment.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Middleware: أدمن أو أرشيف فقط
const isAdminOrArchive = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('role');
    if (!user) {
      return res.status(401).json({ message: 'المستخدم غير موجود' });
    }

    // ← التأكد من الكتابة بالضبط زي الداتابيز (lowercase)
    if (user.role !== 'admin' && user.role !== 'archive') {
      return res.status(403).json({ message: 'غير مصرح – هذه العملية متاحة للأدمن والأرشيف فقط' });
    }

    req.currentUser = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من التوكن:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// الروتات
router.get('/applicants', isAdminOrArchive, async (req, res) => {
  try {
    // مثال بسيط - عدّله حسب احتياجك
    const applicants = []; // ← لو مفيش موديل Applicants بعد، ارجع مصفوفة فاضية أو وهمية
    res.json(applicants);
  } catch (err) {
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

module.exports = router;
