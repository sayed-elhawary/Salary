// backend/routes/archive.js
// النسخة الكاملة النهائية (copy-paste جاهز)
// تم تحسين multer لدعم رفع متعدد الملفات
// تم إضافة endpoint PATCH /resign/:id و PATCH /suspend/:id
// أضفنا logging أفضل للتشخيص
// تم تعديل DELETE ليحذف الملف من الـ disk داخل الحاوية

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ─────────────────────────────────────────────
// إعداد multer – مسار مطلق داخل الحاوية مطابق للـ volume
// ─────────────────────────────────────────────
const uploadDir = '/app/uploads/documents';

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('[DEBUG MULTER] Created upload directory inside container:', uploadDir);
} else {
  console.log('[DEBUG MULTER] Upload directory already exists:', uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    console.log('[DEBUG MULTER] Saving file to destination:', uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `doc-${uniqueSuffix}${ext}`;
    console.log('[DEBUG MULTER] Generated filename:', filename);
    console.log('[DEBUG MULTER] Original filename:', file.originalname);
    console.log('[DEBUG MULTER] File type:', file.mimetype);
    cb(null, filename);
  },
});

const fileFilter = (req, file, cb) => {
  // دعم واسع لأنواع الملفات (صور + pdf + word + excel + powerpoint + txt + rar + zip + ...)
  const allowedTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // doc, docx
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xls, xlsx
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', // ppt, pptx
    'text/plain', // txt
    'application/zip', 'application/x-rar-compressed', // zip, rar
  ];

  if (allowedTypes.includes(file.mimetype)) {
    console.log('[DEBUG MULTER] File type allowed:', file.mimetype);
    cb(null, true);
  } else {
    console.log('[DEBUG MULTER] File type rejected:', file.mimetype);
    cb(new Error('نوع الملف غير مدعوم'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 ميجا لكل ملف (يمكن تعديله)
  fileFilter,
});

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
    if (!user) return res.status(401).json({ message: 'المستخدم غير موجود' });
    const role = user.role?.toLowerCase() || '';
    if (role !== 'admin' && role !== 'archive') {
      return res.status(403).json({
        message: 'غير مصرح – هذه الصفحة متاحة للأدمن والأرشيف فقط',
        yourRole: user.role,
      });
    }
    req.currentUser = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من التوكن (Archive):', err.message);
    return res.status(401).json({ message: 'توكن غير صالح أو منتهي الصلاحية' });
  }
};

// ─────────────────────────────────────────────
// GET /api/archive/employees
// جلب جميع الموظفين (نشطين أو غير نشطين)
// ─────────────────────────────────────────────
router.get('/employees', isAdminOrArchive, async (req, res) => {
  try {
    const employees = await User.find()
      .select('-password -documents') // نستبعد الوثائق لتخفيف الحمل
      .populate('shiftId', 'shiftName startTime endTime')
      .populate('createdBy', 'name employeeCode')
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) {
    console.error('خطأ في جلب الموظفين:', err);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// ─────────────────────────────────────────────
// GET /api/archive/employee/:id
// جلب تفاصيل موظف واحد + وثائقه
// ─────────────────────────────────────────────
router.get('/employee/:id', isAdminOrArchive, async (req, res) => {
  try {
    const employee = await User.findById(req.params.id)
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime')
      .populate('createdBy', 'name employeeCode');
    if (!employee) return res.status(404).json({ message: 'الموظف غير موجود' });
    res.json(employee);
  } catch (err) {
    console.error('خطأ في جلب تفاصيل الموظف:', err);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// ─────────────────────────────────────────────
// POST /api/archive/upload/:id
// رفع متعدد الملفات (array)
// ─────────────────────────────────────────────
router.post('/upload/:id', isAdminOrArchive, upload.array('documents', 10), async (req, res) => {
  try {
    console.log('[UPLOAD REQUEST] Received upload request for employee ID:', req.params.id);
    console.log('[UPLOAD REQUEST] Number of files:', req.files?.length || 0);

    const employee = await User.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'الموظف غير موجود' });

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'لم يتم رفع أي ملف' });
    }

    const uploadedFiles = [];
    req.files.forEach((file) => {
      const filePath = `/uploads/documents/${file.filename}`;
      employee.documents = employee.documents || [];
      employee.documents.push(filePath);

      uploadedFiles.push({
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimetype: file.mimetype,
        path: file.path,
      });

      console.log('[UPLOAD SUCCESS] File saved at:', file.path);
      console.log('[UPLOAD SUCCESS] Relative path:', filePath);
    });

    await employee.save();

    res.json({
      message: `تم رفع ${req.files.length} ملف بنجاح`,
      uploadedFiles,
    });
  } catch (err) {
    console.error('[UPLOAD ERROR] خطأ في رفع الوثائق:', err.message);
    console.error('[UPLOAD ERROR] Stack:', err.stack);
    if (err.message.includes('نوع الملف غير مدعوم')) {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'حدث خطأ أثناء رفع الوثائق' });
  }
});

// ─────────────────────────────────────────────
// PATCH /api/archive/resign/:id
// تسجيل استقالة (isActive = false + resignedAt)
// ─────────────────────────────────────────────
router.patch('/resign/:id', isAdminOrArchive, async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'الموظف غير موجود' });

    if (!employee.isActive) {
      return res.status(400).json({ message: 'الموظف بالفعل غير نشط' });
    }

    employee.isActive = false;
    employee.resignedAt = new Date();
    await employee.save();

    res.json({
      message: 'تم تسجيل الاستقالة بنجاح',
      employee: {
        _id: employee._id,
        name: employee.name,
        employeeCode: employee.employeeCode,
        isActive: employee.isActive,
        resignedAt: employee.resignedAt,
      },
    });
  } catch (err) {
    console.error('خطأ في تسجيل الاستقالة:', err.message);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// ─────────────────────────────────────────────
// PATCH /api/archive/suspend/:id
// تعليق مؤقت (isActive = false + suspendedAt)
// ─────────────────────────────────────────────
router.patch('/suspend/:id', isAdminOrArchive, async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'الموظف غير موجود' });

    if (!employee.isActive) {
      return res.status(400).json({ message: 'الموظف بالفعل غير نشط' });
    }

    employee.isActive = false;
    employee.suspendedAt = new Date(); // يمكنك إضافة حقل suspendedAt في User
    await employee.save();

    res.json({
      message: 'تم تعليق الموظف مؤقتًا بنجاح',
      employee: {
        _id: employee._id,
        name: employee.name,
        employeeCode: employee.employeeCode,
        isActive: employee.isActive,
        suspendedAt: employee.suspendedAt,
      },
    });
  } catch (err) {
    console.error('خطأ في تعليق الموظف:', err.message);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// ─────────────────────────────────────────────
// DELETE /api/archive/document/:id/:docIndex
// ─────────────────────────────────────────────
router.delete('/document/:id/:docIndex', isAdminOrArchive, async (req, res) => {
  try {
    const { id, docIndex } = req.params;
    const employee = await User.findById(id);
    if (!employee) return res.status(404).json({ message: 'الموظف غير موجود' });

    const index = parseInt(docIndex, 10);
    if (isNaN(index) || index < 0 || index >= employee.documents.length) {
      return res.status(400).json({ message: 'رقم الوثيقة غير صالح' });
    }

    const filePath = employee.documents[index];
    const fullPath = path.join('/app', filePath);

    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log('[DELETE SUCCESS] Removed file from disk:', fullPath);
    } else {
      console.log('[DELETE WARNING] File not found on disk:', fullPath);
    }

    employee.documents.splice(index, 1);
    await employee.save();

    res.json({ message: 'تم حذف الوثيقة بنجاح' });
  } catch (err) {
    console.error('خطأ في حذف الوثيقة:', err.message);
    res.status(500).json({ message: 'حدث خطأ أثناء حذف الوثيقة' });
  }
});


// ─────────────────────────────────────────────
// PATCH /api/archive/reactivate/:id
// إعادة تفعيل الموظف (isActive = true + حذف تواريخ الاستقالة/التعليق إن وجدت)
// ─────────────────────────────────────────────
router.patch('/reactivate/:id', isAdminOrArchive, async (req, res) => {
  try {
    const employee = await User.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }

    if (employee.isActive) {
      return res.status(400).json({ message: 'الموظف نشط بالفعل' });
    }

    employee.isActive = true;
    employee.resignedAt = undefined;   // اختياري – إزالة تاريخ الاستقالة
    employee.suspendedAt = undefined;  // اختياري – إزالة تاريخ التعليق

    await employee.save();

    res.json({
      message: 'تم إعادة تفعيل الموظف بنجاح',
      employee: {
        _id: employee._id,
        name: employee.name,
        employeeCode: employee.employeeCode,
        isActive: employee.isActive,
      },
    });
  } catch (err) {
    console.error('خطأ في إعادة تفعيل الموظف:', err.message);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});
module.exports = router;
