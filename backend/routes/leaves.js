// backend/routes/leaves.js
const express = require('express');
const router = express.Router();
const LeaveRequest = require('../models/LeaveRequest');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ──────────────────────────────────────────────────────────────
// إنشاء مجلدات الرفع إذا لم تكن موجودة
// ──────────────────────────────────────────────────────────────
const uploadBaseDir = '/app/uploads';
const leavesDir = path.join(uploadBaseDir, 'leaves');

[uploadBaseDir, leavesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true, mode: 0o755 });
      console.log(`[Uploads] تم إنشاء المجلد: ${dir}`);
    } catch (err) {
      console.error(`[Uploads] فشل إنشاء المجلد ${dir}:`, err.message);
    }
  }
});

// ──────────────────────────────────────────────────────────────
// إعداد Multer
// ──────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, leavesDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `leave-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf'
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('نوع الملف غير مدعوم (صور أو PDF فقط)'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 ميجا
  fileFilter,
});

// ──────────────────────────────────────────────────────────────
// Middleware: التحقق من التوكن
// ──────────────────────────────────────────────────────────────
const auth = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التوكن:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح أو منتهي' });
  }
};

// ──────────────────────────────────────────────────────────────
// Middleware: HR أو Admin فقط
// ──────────────────────────────────────────────────────────────
const isHRorAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('role');
    if (!user || !['hr', 'admin'].includes(user.role?.toLowerCase())) {
      return res.status(403).json({ message: 'غير مصرح – HR أو Admin فقط' });
    }
    next();
  } catch (err) {
    console.error('خطأ في التحقق من الدور:', err.message);
    res.status(500).json({ message: 'خطأ في السيرفر' });
  }
};

// ──────────────────────────────────────────────────────────────
// 1. تقديم طلب إجازة جديد
// ──────────────────────────────────────────────────────────────
router.post('/', auth, upload.single('attachment'), async (req, res) => {
  try {
    console.log('[POST /api/leaves] طلب جديد من المستخدم:', req.user.id);
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'المستخدم غير موجود' });

    const { leaveType, startDate, endDate, reason } = req.body;
    if (!leaveType || !startDate || !endDate) {
      return res.status(400).json({ message: 'نوع الإجازة وتواريخ البداية والنهاية مطلوبة' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({ message: 'صيغة التاريخ غير صحيحة' });
    }
    if (end < start) {
      return res.status(400).json({ message: 'تاريخ النهاية لا يمكن أن يكون قبل تاريخ البداية' });
    }

    let daysRequested;
    try {
      const diffTime = Math.abs(end - start);
      daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
      if (daysRequested < 1) daysRequested = 1;
    } catch (calcErr) {
      console.error('[POST /api/leaves] خطأ في حساب الأيام:', calcErr.message);
      daysRequested = 1;
    }

    console.log('[POST /api/leaves] البيانات المرسلة:', {
      leaveType,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      daysRequested,
      hasFile: !!req.file,
    });

    const leave = new LeaveRequest({
      employee: user._id,
      employeeName: user.name,
      employeeCode: user.employeeCode,
      leaveType,
      startDate: start,
      endDate: end,
      daysRequested,
      reason: reason?.trim() || '',
      attachment: req.file ? `/uploads/leaves/${req.file.filename}` : null,
    });

    await leave.save();
    console.log('[POST /api/leaves] تم حفظ الطلب بنجاح:', leave._id);

    res.status(201).json({
      message: 'تم تقديم طلب الإجازة بنجاح',
      leaveId: leave._id,
      leave: {
        _id: leave._id,
        leaveType: leave.leaveType,
        startDate: leave.startDate.toISOString(),
        endDate: leave.endDate.toISOString(),
        daysRequested: leave.daysRequested,
        status: leave.status,
      },
    });
  } catch (err) {
    console.error('[POST /api/leaves] خطأ حرج:', err.message);
    console.error('Stack trace:', err.stack);

    let errorMessage = 'حدث خطأ أثناء تقديم الطلب';
    let statusCode = 500;

    if (err.name === 'ValidationError') {
      errorMessage = Object.values(err.errors)[0]?.message || 'بيانات غير صالحة';
      statusCode = 400;
    } else if (err.message.includes('نوع الملف غير مدعوم')) {
      errorMessage = err.message;
      statusCode = 400;
    }

    res.status(statusCode).json({
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }
});

// ──────────────────────────────────────────────────────────────
// 2. جلب طلبات الموظف الحالي
// ──────────────────────────────────────────────────────────────
router.get('/my-requests', auth, async (req, res) => {
  try {
    const requests = await LeaveRequest.find({ employee: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(requests);
  } catch (err) {
    console.error('[GET /my-requests] خطأ:', err.message);
    res.status(500).json({ message: 'خطأ في جلب طلباتك' });
  }
});

// ──────────────────────────────────────────────────────────────
// 3. جلب الطلبات المعلقة فقط (لـ HR و Admin)
// ──────────────────────────────────────────────────────────────
router.get('/pending', auth, isHRorAdmin, async (req, res) => {
  try {
    const requests = await LeaveRequest.find({ status: 'pending' })
      .populate('employee', 'name employeeCode')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error('[GET /pending] خطأ:', err.message);
    res.status(500).json({ message: 'خطأ في جلب الطلبات المعلقة' });
  }
});

// ──────────────────────────────────────────────────────────────
// 4. جلب كل الطلبات (معلقة + موافق + مرفوض) – جديد
// ──────────────────────────────────────────────────────────────
router.get('/all', auth, isHRorAdmin, async (req, res) => {
  try {
    const requests = await LeaveRequest.find({})
      .populate('employee', 'name employeeCode')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error('[GET /all] خطأ:', err.message);
    res.status(500).json({ message: 'خطأ في جلب كل طلبات الإجازات' });
  }
});

// ──────────────────────────────────────────────────────────────
// 5. الموافقة أو الرفض
// ──────────────────────────────────────────────────────────────
router.patch('/:id/:action', auth, isHRorAdmin, async (req, res) => {
  const { id, action } = req.params;
  const { comment } = req.body;

  if (!['approve', 'reject'].includes(action)) {
    return res.status(400).json({ message: 'الإجراء غير صحيح' });
  }

  try {
    const leave = await LeaveRequest.findById(id);
    if (!leave) return res.status(404).json({ message: 'الطلب غير موجود' });

    if (leave.status !== 'pending') {
      return res.status(400).json({ message: 'هذا الطلب تم التعامل معه مسبقًا' });
    }

    if (action === 'approve') {
      leave.status = 'approved';
      leave.approvedBy = req.user.id;
      leave.approvedAt = new Date();
      leave.hrComment = comment?.trim() || 'تمت الموافقة بدون تعليق';
    } else if (action === 'reject') {
      if (!comment || comment.trim() === '') {
        return res.status(400).json({ message: 'يجب كتابة سبب الرفض' });
      }
      leave.status = 'rejected';
      leave.hrComment = comment.trim();
      leave.rejectedAt = new Date();
    }

    await leave.save();

    res.json({
      message: action === 'approve' ? 'تمت الموافقة على الطلب' : 'تم رفض الطلب بنجاح',
      leave,
    });
  } catch (err) {
    console.error('[PATCH /:id/:action] خطأ:', err.message);
    res.status(500).json({ message: 'خطأ في تحديث حالة الطلب' });
  }
});

// ──────────────────────────────────────────────────────────────
// 5. جلب إحصائيات الإجازات (للداشبورد)
// ──────────────────────────────────────────────────────────────
router.get('/stats', auth, async (req, res) => {
  try {
    const myPending = await LeaveRequest.countDocuments({
      employee: req.user.id,
      status: 'pending'
    });

    const pending = await LeaveRequest.countDocuments({ status: 'pending' });
    const approved = await LeaveRequest.countDocuments({ status: 'approved' });
    const rejected = await LeaveRequest.countDocuments({ status: 'rejected' });

    res.json({
      pending,
      approved,
      rejected,
      myPending,
    });
  } catch (err) {
    console.error('[GET /stats] خطأ:', err.message);
    res.status(500).json({ message: 'خطأ في جلب إحصائيات الإجازات' });
  }
});
module.exports = router;
