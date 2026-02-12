// backend/routes/insurance.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');

// ─────────────────────────────────────────────
// Middleware: أدمن أو hrInsurance فقط
// ─────────────────────────────────────────────
const isAdminOrInsuranceHR = async (req, res, next) => {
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

    if (!['admin', 'hrInsurance'].includes(user.role)) {
      return res.status(403).json({
        message: 'غير مصرح – هذه العملية متاحة للأدمن أو HR التأمين فقط'
      });
    }

    req.currentUser = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من توكن التأمينات:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// ─────────────────────────────────────────────
// GET /api/insurance/employees
// جلب الموظفين مع بيانات التأمينات فقط
// ─────────────────────────────────────────────
router.get('/employees', isAdminOrInsuranceHR, async (req, res) => {
  try {
    const employees = await User.find(
      { role: 'employee' }, // أو يمكنك إزالة الفلتر ده لو عايز كل الأدوار
      'employeeCode name phoneNumber isActive medicalInsurance socialInsurance resignedAt'
    )
      .sort({ name: 1 })
      .lean();

    // تحويل isActive + resignedAt إلى حالة نصية سهلة القراءة
    const formatted = employees.map(emp => ({
      _id: emp._id,
      employeeCode: emp.employeeCode,
      name: emp.name,
      phoneNumber: emp.phoneNumber,
      medicalInsurance: emp.medicalInsurance || 0,
      socialInsurance: emp.socialInsurance || 0,
      status: !emp.isActive
        ? (emp.resignedAt ? 'مستقيل' : 'غير نشط')
        : 'مستمر'
    }));

    res.json(formatted);
  } catch (err) {
    console.error('خطأ في جلب موظفي التأمينات:', err);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// ─────────────────────────────────────────────
// PUT /api/insurance/update/:id
// تحديث تأمين طبي أو اجتماعي لموظف معين
// ─────────────────────────────────────────────
router.put('/update/:id', isAdminOrInsuranceHR, async (req, res) => {
  const { medicalInsurance, socialInsurance } = req.body;

  if (medicalInsurance === undefined && socialInsurance === undefined) {
    return res.status(400).json({ message: 'يجب إرسال قيمة واحدة على الأقل (medical أو social)' });
  }

  try {
    const updateFields = {};
    if (medicalInsurance !== undefined) {
      updateFields.medicalInsurance = Number(medicalInsurance);
    }
    if (socialInsurance !== undefined) {
      updateFields.socialInsurance = Number(socialInsurance);
    }

    const updated = await User.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true, runValidators: true }
    ).select('employeeCode name medicalInsurance socialInsurance');

    if (!updated) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }

    res.json({
      message: 'تم تحديث بيانات التأمين بنجاح',
      employee: {
        employeeCode: updated.employeeCode,
        name: updated.name,
        medicalInsurance: updated.medicalInsurance,
        socialInsurance: updated.socialInsurance
      }
    });
  } catch (err) {
    console.error('خطأ في تحديث التأمين:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء التحديث' });
  }
});

module.exports = router;
