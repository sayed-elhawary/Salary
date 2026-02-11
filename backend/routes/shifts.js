const express = require('express');
const router = express.Router();
const Shift = require('../models/Shift');
const jwt = require('jsonwebtoken');

// Middleware للتحقق من أن المستخدم أدمن أو HR
const isAdminOrHR = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن أو صيغته غير صحيحة' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // طباعة الدور للـ debug (شوف اللوجز في الـ console)
    console.log(`[Shift Route] User role: ${decoded.role}, ID: ${decoded.id}`);

    if (decoded.role !== 'admin' && decoded.role !== 'hr') {
      return res.status(403).json({ message: 'غير مصرح - يجب أن تكون أدمن أو HR' });
    }

    // نخزن الـ user في req عشان نستخدمه لو احتجناه (مثل createdBy)
    req.user = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من التوكن في routes/shifts:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح أو منتهي الصلاحية' });
  }
};

// POST /api/shifts - إنشاء شيفت جديد
router.post('/', isAdminOrHR, async (req, res) => {
  try {
    const shiftData = {
      ...req.body,
      createdBy: req.user.id, // ربط الشيفت باليوزر اللي أنشأه
    };

    const shift = new Shift(shiftData);
    await shift.save();

    console.log(`[Shift Created] ID: ${shift._id}, Name: ${shift.shiftName}`);

    res.status(201).json({
      message: 'تم إنشاء الشيفت بنجاح',
      shift,
    });
  } catch (err) {
    console.error('خطأ في إنشاء الشيفت:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء إنشاء الشيفت',
      error: err.message,
    });
  }
});

// GET /api/shifts - جلب كل الشيفتات (للأدمن و HR)
router.get('/', isAdminOrHR, async (req, res) => {
  try {
    const shifts = await Shift.find().sort({ createdAt: -1 }); // أحدث أولاً
    res.status(200).json(shifts);
  } catch (err) {
    console.error('خطأ في جلب الشيفتات:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب الشيفتات', error: err.message });
  }
});

// GET /api/shifts/:id - جلب شيفت واحد (للتعديل)
router.get('/:id', isAdminOrHR, async (req, res) => {
  try {
    const shift = await Shift.findById(req.params.id);
    if (!shift) {
      return res.status(404).json({ message: 'الشيفت غير موجود' });
    }
    res.status(200).json(shift);
  } catch (err) {
    console.error('خطأ في جلب الشيفت:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب الشيفت', error: err.message });
  }
});

// PUT /api/shifts/:id - تعديل شيفت
router.put('/:id', isAdminOrHR, async (req, res) => {
  try {
    const shift = await Shift.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!shift) {
      return res.status(404).json({ message: 'الشيفت غير موجود' });
    }

    console.log(`[Shift Updated] ID: ${shift._id}, Name: ${shift.shiftName}`);

    res.status(200).json({
      message: 'تم تحديث الشيفت بنجاح',
      shift,
    });
  } catch (err) {
    console.error('خطأ في تعديل الشيفت:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء تعديل الشيفت',
      error: err.message,
    });
  }
});

// DELETE /api/shifts/:id - حذف شيفت
router.delete('/:id', isAdminOrHR, async (req, res) => {
  try {
    const shift = await Shift.findByIdAndDelete(req.params.id);

    if (!shift) {
      return res.status(404).json({ message: 'الشيفت غير موجود' });
    }

    console.log(`[Shift Deleted] ID: ${req.params.id}`);

    res.status(200).json({ message: 'تم حذف الشيفت بنجاح' });
  } catch (err) {
    console.error('خطأ في حذف الشيفت:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء حذف الشيفت',
      error: err.message,
    });
  }
});

module.exports = router;
