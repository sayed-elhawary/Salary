// routes/attendance.js
const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const jwt = require('jsonwebtoken');

// Middleware للتحقق من التوكن (للـ GET routes فقط)
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'توكن مطلوب' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// استقبال البصمات من الجهاز (Push) - بدون توكن
router.post('/api/attendance/push', async (req, res) => {
  try {
    const data = req.body;

    // logging مفصل
    console.log('[PUSH] بصمة جديدة وصلت من:', req.ip);
    console.log('البيانات الخام:', JSON.stringify(data, null, 2));

    // توحيد الحقول من أجهزة مختلفة
    const employeeCode = data.PIN || data.UserID || data.employeeCode || data.pin || data.user_id || null;
    const timestampRaw = data.time || data.Timestamp || data.recordTime || data.datetime || data.DateTime || new Date().toISOString();
    const deviceSN = data.SN || data.serialnumber || data.deviceSN || data.DeviceSN || 'غير معروف';
    const verifyMode = data.verifyMode || data.status || data.verify_type || data.VerType || 'غير معروف';

    if (!employeeCode) {
      console.warn('[PUSH] بصمة بدون كود موظف:', data);
      return res.status(200).json({ success: true, message: 'OK - بدون كود' });
    }

    await Attendance.create({
      employeeCode,
      timestamp: new Date(timestampRaw),
      deviceSN,
      verifyMode,
      workCode: data.WorkCode || data.workcode || null,
      rawData: data,
      sourceIp: req.ip,
    });

    // رد سريع جدًا (مهم جدًا للجهاز)
    res.status(200).json({ success: true, message: 'OK' });
  } catch (err) {
    console.error('[PUSH] خطأ في الحفظ:', err.message);
    res.status(200).json({ success: true, message: 'OK - خطأ داخلي' });
  }
});

// جلب آخر السجلات (للداش بورد أو Live) - محمي بتوكن
router.get('/api/attendance/latest', verifyToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const logs = await Attendance.find()
      .sort({ timestamp: -1 })
      .limit(limit)
      .select('employeeCode timestamp deviceSN verifyMode workCode sourceIp')
      .lean(); // أسرع شوية

    res.json(logs);
  } catch (err) {
    console.error('[GET /latest] خطأ:', err);
    res.status(500).json({ message: 'حدث خطأ في جلب السجلات' });
  }
});

// جلب سجلات بفلاتر (للتقارير أو البحث) - محمي بتوكن
router.get('/api/attendance', verifyToken, async (req, res) => {
  try {
    const { employeeCode, startDate, endDate, deviceSN, limit = 50 } = req.query;

    const filter = {};
    if (employeeCode) filter.employeeCode = employeeCode;
    if (deviceSN) filter.deviceSN = deviceSN;
    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate) filter.timestamp.$gte = new Date(startDate);
      if (endDate) filter.timestamp.$lte = new Date(endDate);
    }

    const logs = await Attendance.find(filter)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .select('employeeCode timestamp deviceSN verifyMode workCode sourceIp')
      .lean();

    res.json(logs);
  } catch (err) {
    console.error('[GET /attendance] خطأ:', err);
    res.status(500).json({ message: 'حدث خطأ في جلب السجلات' });
  }
});

// عدد السجلات الكلي (اختياري - للإحصائيات)
router.get('/api/attendance/count', verifyToken, async (req, res) => {
  try {
    const count = await Attendance.countDocuments();
    res.json({ total: count });
  } catch (err) {
    res.status(500).json({ message: 'خطأ في الحساب' });
  }
});

module.exports = router;
