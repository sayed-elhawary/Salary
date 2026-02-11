const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const Shift = require('../models/Shift');

const router = express.Router();

// ─────────────────────────────────────────────
// إعداد Multer لحفظ صور الملف الشخصي
// ─────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/profile-pictures';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `profile-${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('الملف يجب أن يكون صورة فقط'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 ميجا بايت
  fileFilter
});

// ─────────────────────────────────────────────
// Middleware: أدمن فقط
// ─────────────────────────────────────────────
const isAdmin = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن - غير مصرح' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح - هذه العملية متاحة للأدمن فقط' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من توكن الأدمن:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح أو منتهي الصلاحية' });
  }
};

// ─────────────────────────────────────────────
// Middleware: أدمن أو HR أو Archive
// ─────────────────────────────────────────────
const isAdminOrHRorArchive = async (req, res, next) => {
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
    if (!['admin', 'hr', 'archive'].includes(user.role)) {
      return res.status(403).json({ message: 'غير مصرح – يجب أن تكون أدمن أو HR أو أرشيف' });
    }
    req.currentUser = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من التوكن:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// ─────────────────────────────────────────────
// Middleware: المستخدم نفسه فقط (معدل ليدعم /profile بدون :id)
// ─────────────────────────────────────────────
const isSelf = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // لو الروت فيه :id (مثل /users/:id) → قارن الـ IDs
    if (req.params.id) {
      if (decoded.id !== req.params.id) {
        return res.status(403).json({ message: 'غير مصرح - يمكنك تعديل بياناتك أنت فقط' });
      }
    }
    // لو الروت بدون :id (مثل /profile) → كفاية إن التوكن صالح
    req.user = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من توكن المستخدم:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// ─────────────────────────────────────────────
// POST /api/auth/register → أدمن أو HR أو Archive فقط
// ─────────────────────────────────────────────
router.post('/register', isAdminOrHRorArchive, async (req, res) => {
  try {
    const {
      employeeCode,
      name,
      password,
      role,
      department,
      position,
      shiftId,
      basicSalary,
      totalSalary,
      basicIncentive,
      incentivePercentage,
      medicalInsurance,
      socialInsurance,
      mealAllowance,
      transportationAllowance,
      expatAllowance,
      creditAllowance,
      otherAllowances,
      workLocation,
      annualLeaveBalance,
      phoneNumber,
      emergencyPhone,
      nationalIdAddress,
      residenceAddress,
    } = req.body;

    if (!employeeCode?.trim() || !name?.trim() || !password || !role) {
      return res.status(400).json({
        message: 'الحقول المطلوبة: كود الموظف، الاسم، كلمة المرور، الدور',
      });
    }

    if (!['admin', 'hr', 'employee', 'archive'].includes(role)) {
      return res.status(400).json({ message: 'الدور غير صالح' });
    }

    // ─── حماية أمنية: منع HR و Archive من إنشاء حساب أدمن ───────
    const requester = await User.findById(req.currentUser.id).select('role');
    if ((requester.role === 'hr' || requester.role === 'archive') && role === 'admin') {
      return res.status(403).json({ message: 'غير مصرح لـ HR أو أرشيف بإنشاء حساب أدمن' });
    }

    const existingUser = await User.findOne({ employeeCode: employeeCode.trim() });
    if (existingUser) {
      return res.status(400).json({ message: 'كود الموظف موجود مسبقاً' });
    }

    if (phoneNumber && !/^01[0-2,5][0-9]{8}$/.test(phoneNumber.trim())) {
      return res.status(400).json({ message: 'صيغة رقم الهاتف غير صحيحة' });
    }

    if (role === 'hr' && shiftId) {
      const shiftExists = await Shift.findById(shiftId);
      if (!shiftExists) {
        return res.status(400).json({ message: 'الشيفت المختار غير موجود' });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      employeeCode: employeeCode.trim(),
      name: name.trim(),
      password: hashedPassword,
      role,
      department: department?.trim() || undefined,
      position: position?.trim() || undefined,
      shiftId: role === 'hr' ? shiftId : undefined,
      basicSalary: Number(basicSalary) || 0,
      totalSalary: Number(totalSalary) || 0,
      basicIncentive: Number(basicIncentive) || 0,
      incentivePercentage: Number(incentivePercentage) || 0,
      medicalInsurance: Number(medicalInsurance) || 0,
      socialInsurance: Number(socialInsurance) || 0,
      mealAllowance: Number(mealAllowance) || 0,
      transportationAllowance: Number(transportationAllowance) || 0,
      expatAllowance: Number(expatAllowance) || 0,
      creditAllowance: Number(creditAllowance) || 0,
      otherAllowances: Number(otherAllowances) || 0,
      workLocation: workLocation?.trim() || undefined,
      annualLeaveBalance: Number(annualLeaveBalance) || 30,
      phoneNumber: phoneNumber?.trim() || undefined,
      emergencyPhone: emergencyPhone?.trim() || undefined,
      nationalIdAddress: nationalIdAddress?.trim() || undefined,
      residenceAddress: residenceAddress?.trim() || undefined,
      createdBy: req.currentUser.id,
      profilePicture: null,
    });

    await user.save();

    res.status(201).json({
      message: `تم إنشاء حساب ${
        role === 'admin' ? 'أدمن' :
        role === 'hr' ? 'HR' :
        role === 'archive' ? 'أرشيف' : 'موظف'
      } بنجاح`,
      user: {
        _id: user._id,
        employeeCode: user.employeeCode,
        name: user.name,
        role: user.role,
        department: user.department,
        position: user.position,
        phoneNumber: user.phoneNumber || null,
      },
    });
  } catch (error) {
    console.error('خطأ في عملية التسجيل:', error);
    if (error.code === 11000) {
      return res.status(400).json({ message: 'كود الموظف مكرر' });
    }
    res.status(500).json({
      message: 'حدث خطأ في السيرفر أثناء إنشاء الحساب',
      error: error.message,
    });
  }
});

// ─────────────────────────────────────────────
// PUT /api/auth/profile → تعديل الملف الشخصي للمستخدم نفسه فقط
// ─────────────────────────────────────────────
router.put(
  '/profile',
  isSelf,
  upload.single('profilePicture'),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const currentUser = await User.findById(userId);
      if (!currentUser) {
        return res.status(404).json({ message: 'المستخدم غير موجود' });
      }

      let updateData = { ...req.body };

      if (req.file) {
        if (currentUser.profilePicture) {
          const oldImagePath = path.join(__dirname, '..', currentUser.profilePicture);
          if (fs.existsSync(oldImagePath)) {
            try {
              fs.unlinkSync(oldImagePath);
            } catch (unlinkErr) {
              console.warn('تعذر حذف الصورة القديمة:', unlinkErr);
            }
          }
        }
        updateData.profilePicture = `/uploads/profile-pictures/${req.file.filename}`;
      }

      const allowedProfileFields = [
        'name',
        'phoneNumber',
        'emergencyPhone',
        'nationalIdAddress',
        'residenceAddress',
        'department',
        'position',
        'profilePicture'
      ];

      Object.keys(updateData).forEach(key => {
        if (!allowedProfileFields.includes(key)) {
          delete updateData[key];
        }
      });

      if (updateData.password && updateData.password.trim()) {
        if (!updateData.currentPassword) {
          return res.status(400).json({ message: 'يجب تقديم كلمة المرور الحالية لتغييرها' });
        }
        const passwordMatch = await bcrypt.compare(updateData.currentPassword, currentUser.password);
        if (!passwordMatch) {
          return res.status(401).json({ message: 'كلمة المرور الحالية غير صحيحة' });
        }
        updateData.password = await bcrypt.hash(updateData.password.trim(), 10);
        delete updateData.currentPassword;
      } else {
        delete updateData.password;
      }

      ['phoneNumber', 'emergencyPhone', 'nationalIdAddress', 'residenceAddress', 'department', 'position'].forEach(key => {
        if (key in updateData) {
          updateData[key] = updateData[key] ? updateData[key].trim() : undefined;
        }
      });

      if (updateData.phoneNumber && !/^01[0-2,5][0-9]{8}$/.test(updateData.phoneNumber)) {
        return res.status(400).json({ message: 'صيغة رقم الهاتف غير صحيحة' });
      }

      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updateData },
        { new: true, runValidators: true }
      ).select('-password');

      res.json({
        message: 'تم تحديث الملف الشخصي بنجاح',
        user: updatedUser
      });
    } catch (err) {
      console.error('خطأ في تعديل الملف الشخصي:', err);
      res.status(500).json({ message: 'حدث خطأ أثناء تحديث الملف الشخصي', error: err.message });
    }
  }
);

// ─────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { employeeCode, password } = req.body;
    if (!employeeCode?.trim() || !password) {
      return res.status(400).json({ message: 'كود الموظف وكلمة المرور مطلوبين' });
    }

    const user = await User.findOne({ employeeCode: employeeCode.trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'كود الموظف غير موجود' });
    }

    if (!user.password) {
      console.error(`محاولة دخول بدون باسورد لحساب: ${employeeCode}`);
      return res.status(403).json({
        message: 'حسابك غير مكتمل (كلمة مرور غير موجودة)، يرجى التواصل مع مطور النظام أو إعادة تعيين كلمة المرور',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'كلمة المرور غير صحيحة' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      role: user.role,
      employeeCode: user.employeeCode,
      name: user.name || employeeCode,
      message: 'تم تسجيل الدخول بنجاح',
    });
  } catch (error) {
    console.error('خطأ في عملية تسجيل الدخول:', error);
    res.status(500).json({ message: 'حدث خطأ في السيرفر أثناء تسجيل الدخول' });
  }
});

// ─────────────────────────────────────────────
// GET /api/auth/users → أدمن أو HR أو Archive
// ─────────────────────────────────────────────
router.get('/users', isAdminOrHRorArchive, async (req, res) => {
  try {
    const users = await User.find()
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime')
      .populate('createdBy', 'name employeeCode')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error('خطأ في جلب المستخدمين:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب البيانات' });
  }
});

// ─────────────────────────────────────────────
// GET /api/auth/users/me
// ─────────────────────────────────────────────
router.get('/users/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime');
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }
    res.json(user);
  } catch (err) {
    console.error('خطأ في جلب بيانات الملف الشخصي:', err.message);
    res.status(401).json({ message: 'توكن غير صالح' });
  }
});

// ─────────────────────────────────────────────
// GET /api/auth/users/:id → أدمن أو HR أو Archive
// ─────────────────────────────────────────────
router.get('/users/:id', isAdminOrHRorArchive, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime');
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }
    res.json(user);
  } catch (err) {
    console.error('خطأ في جلب بيانات المستخدم:', err);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
  }
});

// ─────────────────────────────────────────────
// PUT /api/auth/users/:id
// ─────────────────────────────────────────────
router.put(
  '/users/:id',
  upload.single('profilePicture'),
  async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'لا يوجد توكن' });
    }
    const token = authHeader.split(' ')[1];
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ message: 'توكن غير صالح' });
    }

    const isAdminOrHRorArchive = ['admin', 'hr', 'archive'].includes(decoded.role);
    const isSelf = decoded.id === req.params.id;

    if (!isAdminOrHRorArchive && !isSelf) {
      return res.status(403).json({ message: 'غير مصرح بهذا التعديل' });
    }

    try {
      const currentUser = await User.findById(req.params.id);
      if (!currentUser) {
        return res.status(404).json({ message: 'المستخدم غير موجود' });
      }

      let updateData = { ...req.body };

      if (req.file) {
        if (currentUser.profilePicture) {
          const oldImagePath = path.join(__dirname, '..', currentUser.profilePicture);
          if (fs.existsSync(oldImagePath)) {
            try {
              fs.unlinkSync(oldImagePath);
            } catch (unlinkErr) {
              console.warn('تعذر حذف الصورة القديمة:', unlinkErr);
            }
          }
        }
        updateData.profilePicture = `/uploads/profile-pictures/${req.file.filename}`;
      }

      if (!isAdminOrHRorArchive) {
        const allowedSelfUpdateFields = [
          'name',
          'phoneNumber',
          'emergencyPhone',
          'nationalIdAddress',
          'residenceAddress',
          'department',
          'position',
          'password',
          'currentPassword',
          'profilePicture'
        ];
        Object.keys(updateData).forEach(key => {
          if (!allowedSelfUpdateFields.includes(key)) {
            delete updateData[key];
          }
        });
      }

      if (updateData.password && updateData.password.trim()) {
        if (isSelf && !isAdminOrHRorArchive) {
          if (!updateData.currentPassword) {
            return res.status(400).json({ message: 'يجب تقديم كلمة المرور الحالية لتغييرها' });
          }
          const userDoc = await User.findById(req.params.id).select('+password');
          if (!userDoc) return res.status(404).json({ message: 'المستخدم غير موجود' });
          const passwordMatch = await bcrypt.compare(updateData.currentPassword, userDoc.password);
          if (!passwordMatch) {
            return res.status(401).json({ message: 'كلمة المرور الحالية غير صحيحة' });
          }
        }
        updateData.password = await bcrypt.hash(updateData.password.trim(), 10);
        delete updateData.currentPassword;
      } else {
        delete updateData.password;
      }

      if (updateData.phoneNumber !== undefined) {
        if (updateData.phoneNumber) {
          updateData.phoneNumber = updateData.phoneNumber.trim();
          if (!/^01[0-2,5][0-9]{8}$/.test(updateData.phoneNumber)) {
            return res.status(400).json({ message: 'صيغة رقم الهاتف غير صحيحة' });
          }
        } else {
          updateData.phoneNumber = undefined;
        }
      }

      ['emergencyPhone', 'nationalIdAddress', 'residenceAddress', 'department', 'position', 'workLocation']
        .forEach(key => {
          if (key in updateData) {
            updateData[key] = updateData[key] ? updateData[key].trim() : undefined;
          }
        });

      if (isAdminOrHRorArchive) {
        [
          'basicSalary', 'totalSalary', 'basicIncentive', 'incentivePercentage',
          'medicalInsurance', 'socialInsurance', 'mealAllowance',
          'transportationAllowance', 'expatAllowance', 'creditAllowance',
          'otherAllowances', 'annualLeaveBalance'
        ].forEach(key => {
          if (key in updateData) {
            updateData[key] = Number(updateData[key]) || 0;
          }
        });
      }

      if (updateData.employeeCode && isAdminOrHRorArchive) {
        const existing = await User.findOne({
          employeeCode: updateData.employeeCode.trim(),
          _id: { $ne: req.params.id },
        });
        if (existing) {
          return res.status(400).json({ message: 'كود الموظف مستخدم من قبل مستخدم آخر' });
        }
        updateData.employeeCode = updateData.employeeCode.trim();
      }

      if (updateData.role === 'employee') {
        updateData.shiftId = undefined;
      }

      if (updateData.role === 'hr' && updateData.shiftId) {
        const shiftExists = await Shift.findById(updateData.shiftId);
        if (!shiftExists) {
          return res.status(400).json({ message: 'الشيفت المختار غير موجود' });
        }
      }

      const updatedUser = await User.findByIdAndUpdate(
        req.params.id,
        { $set: updateData },
        { new: true, runValidators: true }
      ).select('-password');

      if (!updatedUser) {
        return res.status(404).json({ message: 'المستخدم غير موجود' });
      }

      res.json({
        message: 'تم تحديث بيانات المستخدم بنجاح',
        user: updatedUser
      });
    } catch (err) {
      console.error('خطأ في تعديل المستخدم:', err);
      res.status(500).json({ message: 'حدث خطأ أثناء التعديل', error: err.message });
    }
  }
);

// ─────────────────────────────────────────────
// DELETE /api/auth/users/:id → أدمن أو HR أو Archive
// ─────────────────────────────────────────────
router.delete('/users/:id', isAdminOrHRorArchive, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'المستخدم غير موجود' });
    }
    res.json({ message: 'تم حذف المستخدم بنجاح' });
  } catch (err) {
    console.error('خطأ في حذف المستخدم:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف' });
  }
});

module.exports = router;
