const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Employee = require('../models/Employee');
const User = require('../models/User'); // لو كنت بتستخدم User في مكان آخر
const Shift = require('../models/Shift');

// ─────────────────────────────────────────────
// Middleware: أدمن أو HR فقط (للعمليات الإدارية)
// ─────────────────────────────────────────────
const isAdminOrHR = async (req, res, next) => {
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
    if (user.role !== 'admin' && user.role !== 'hr') {
      return res.status(403).json({ message: 'غير مصرح – يجب أن تكون أدمن أو HR' });
    }
    req.currentUser = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من التوكن:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// ─────────────────────────────────────────────
// Middleware: الموظف نفسه فقط (Self)
// ─────────────────────────────────────────────
const isSelf = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.id !== req.params.id) {
      return res.status(403).json({ message: 'غير مصرح - يمكنك تعديل بياناتك أنت فقط' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    console.error('خطأ في التحقق من توكن الموظف:', err.message);
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

// ─────────────────────────────────────────────
// POST /api/employees          → أدمن أو HR فقط
// ─────────────────────────────────────────────
router.post('/', isAdminOrHR, async (req, res) => {
  try {
    const {
      employeeCode,
      name,
      password,
      email,
      phoneNumber,
      emergencyPhone,
      nationalIdAddress,
      residenceAddress,
      department,
      position,
      role,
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
    } = req.body;

    // التحقق من الحقول الأساسية
    if (!employeeCode?.trim() || !name?.trim() || !password?.trim()) {
      return res.status(400).json({
        message: 'كود الموظف والاسم وكلمة المرور مطلوبة',
      });
    }

    // منع تكرار كود الموظف
    const existingCode = await Employee.findOne({ employeeCode: employeeCode.trim() });
    if (existingCode) {
      return res.status(400).json({ message: 'كود الموظف موجود مسبقًا' });
    }

    // التحقق من صيغة الإيميل (اختياري)
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'الإيميل غير صالح' });
    }

    // التحقق من رقم الهاتف
    if (phoneNumber && !/^01[0125][0-9]{8}$/.test(phoneNumber.trim())) {
      return res.status(400).json({ message: 'رقم الهاتف غير صالح (صيغة مصرية متوقعة)' });
    }

    // التحقق من shiftId لو HR
    if (role === 'hr' && shiftId) {
      const shiftExists = await Shift.findById(shiftId);
      if (!shiftExists) {
        return res.status(400).json({ message: 'الشيفت المختار غير موجود' });
      }
    }

    const hashedPassword = await bcrypt.hash(password.trim(), 10);

    const employee = new Employee({
      employeeCode: employeeCode.trim(),
      name: name.trim(),
      password: hashedPassword,
      email: email ? email.toLowerCase().trim() : undefined,
      phoneNumber: phoneNumber ? phoneNumber.trim() : undefined,
      emergencyPhone: emergencyPhone ? emergencyPhone.trim() : undefined,
      nationalIdAddress: nationalIdAddress ? nationalIdAddress.trim() : undefined,
      residenceAddress: residenceAddress ? residenceAddress.trim() : undefined,
      department: department ? department.trim() : undefined,
      position: position ? position.trim() : undefined,
      role: role || 'employee',
      shiftId: role === 'hr' && shiftId ? shiftId : undefined,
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
      workLocation: workLocation ? workLocation.trim() : undefined,
      annualLeaveBalance: Number(annualLeaveBalance) || 30,
      createdBy: req.currentUser.id,
      isActive: true, // افتراضيًا نشط
    });

    await employee.save();

    res.status(201).json({
      message: 'تم إنشاء حساب الموظف بنجاح',
      employee: {
        _id: employee._id,
        employeeCode: employee.employeeCode,
        name: employee.name,
        role: employee.role,
        department: employee.department,
        position: employee.position,
        phoneNumber: employee.phoneNumber,
        isActive: employee.isActive,
      },
    });
  } catch (err) {
    console.error('خطأ في إنشاء الموظف:', err);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'كود الموظف مكرر' });
    }
    res.status(500).json({
      message: 'حدث خطأ أثناء إنشاء الموظف',
      error: err.message,
    });
  }
});

// ─────────────────────────────────────────────
// GET /api/employees           → أدمن + HR فقط
// ─────────────────────────────────────────────
router.get('/', isAdminOrHR, async (req, res) => {
  try {
    const employees = await Employee.find()
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime')
      .populate('createdBy', 'name employeeCode')
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) {
    console.error('خطأ في جلب الموظفين:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب البيانات' });
  }
});

// ─────────────────────────────────────────────
// GET /api/employees/me        → الموظف نفسه فقط
// ─────────────────────────────────────────────
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'لا يوجد توكن' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const employee = await Employee.findById(decoded.id)
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime');

    if (!employee) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }

    res.json(employee);
  } catch (err) {
    console.error('خطأ في جلب بيانات الملف الشخصي:', err.message);
    res.status(401).json({ message: 'توكن غير صالح' });
  }
});

// ─────────────────────────────────────────────
// GET /api/employees/:id       → أدمن + HR فقط
// ─────────────────────────────────────────────
router.get('/:id', isAdminOrHR, async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .select('-password')
      .populate('shiftId', 'shiftName startTime endTime')
      .populate('createdBy', 'name employeeCode');

    if (!employee) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }

    res.json(employee);
  } catch (err) {
    console.error('خطأ في جلب الموظف:', err);
    res.status(500).json({ message: 'حدث خطأ' });
  }
});

// ─────────────────────────────────────────────
// PUT /api/employees/:id
// ─────────────────────────────────────────────
// يسمح لـ:
//   • أدمن / HR → تعديل كل شيء
//   • الموظف نفسه → تعديل بيانات شخصية + كلمة مرور (مع التحقق)
// ─────────────────────────────────────────────
router.put('/:id', async (req, res) => {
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

  const isAdminOrHR = ['admin', 'hr'].includes(decoded.role);
  const isSelf = decoded.id === req.params.id;

  if (!isAdminOrHR && !isSelf) {
    return res.status(403).json({ message: 'غير مصرح بهذا التعديل' });
  }

  try {
    let updateData = { ...req.body };

    // ─── تقييد الحقول للموظف العادي ────────────────────────────────
    if (!isAdminOrHR) {
      const allowedFields = [
        'name',
        'phoneNumber',
        'emergencyPhone',
        'nationalIdAddress',
        'residenceAddress',
        'password',
        'currentPassword', // للتحقق
      ];

      Object.keys(updateData).forEach(key => {
        if (!allowedFields.includes(key)) {
          delete updateData[key];
        }
      });
    }

    // ─── معالجة تغيير كلمة المرور ────────────────────────────────
    if (updateData.password && updateData.password.trim()) {
      if (isSelf && !isAdminOrHR) {
        if (!updateData.currentPassword) {
          return res.status(400).json({ message: 'يجب إدخال كلمة المرور الحالية لتغييرها' });
        }

        const employeeDoc = await Employee.findById(req.params.id).select('+password');
        if (!employeeDoc) return res.status(404).json({ message: 'الموظف غير موجود' });

        const isMatch = await bcrypt.compare(updateData.currentPassword, employeeDoc.password);
        if (!isMatch) {
          return res.status(401).json({ message: 'كلمة المرور الحالية غير صحيحة' });
        }
      }

      updateData.password = await bcrypt.hash(updateData.password.trim(), 10);
      delete updateData.currentPassword; // مش لازم نحفظه
    } else {
      delete updateData.password;
    }

    // ─── التحقق من employeeCode (للأدمن/HR فقط) ───────────────────────
    if (updateData.employeeCode && isAdminOrHR) {
      const existing = await Employee.findOne({
        employeeCode: updateData.employeeCode.trim(),
        _id: { $ne: req.params.id },
      });
      if (existing) {
        return res.status(400).json({ message: 'كود الموظف مستخدم من قبل موظف آخر' });
      }
      updateData.employeeCode = updateData.employeeCode.trim();
    }

    // ─── تنظيف وتحقق من رقم الهاتف ────────────────────────────────
    if (updateData.phoneNumber !== undefined) {
      if (updateData.phoneNumber) {
        updateData.phoneNumber = updateData.phoneNumber.trim();
        if (!/^01[0125][0-9]{8}$/.test(updateData.phoneNumber)) {
          return res.status(400).json({ message: 'رقم الهاتف غير صالح' });
        }
      } else {
        updateData.phoneNumber = undefined;
      }
    }

    // تنظيف الحقول النصية
    ['emergencyPhone', 'nationalIdAddress', 'residenceAddress', 'department', 'position', 'workLocation']
      .forEach(field => {
        if (field in updateData) {
          updateData[field] = updateData[field] ? updateData[field].trim() : undefined;
        }
      });

    // ─── تحويل الأرقام (للأدمن/HR فقط) ───────────────────────────────
    if (isAdminOrHR) {
      [
        'basicSalary', 'totalSalary', 'basicIncentive', 'incentivePercentage',
        'medicalInsurance', 'socialInsurance', 'mealAllowance',
        'transportationAllowance', 'expatAllowance', 'creditAllowance',
        'otherAllowances', 'annualLeaveBalance'
      ].forEach(field => {
        if (field in updateData) {
          updateData[field] = Number(updateData[field]) || 0;
        }
      });
    }

    // ─── منطق shiftId ────────────────────────────────
    if (updateData.role === 'employee') {
      updateData.shiftId = undefined;
    }
    if (updateData.role === 'hr' && updateData.shiftId) {
      const shiftExists = await Shift.findById(updateData.shiftId);
      if (!shiftExists) {
        return res.status(400).json({ message: 'الشيفت المختار غير موجود' });
      }
    }

    // ─── تنفيذ التحديث ────────────────────────────────
    const updatedEmployee = await Employee.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedEmployee) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }

    res.json({
      message: 'تم تحديث بيانات الموظف بنجاح',
      employee: updatedEmployee,
    });
  } catch (err) {
    console.error('خطأ في تعديل الموظف:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء التعديل',
      error: err.message,
    });
  }
});

// ─────────────────────────────────────────────
// DELETE /api/employees/:id     → أدمن + HR فقط
// ─────────────────────────────────────────────
router.delete('/:id', isAdminOrHR, async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'الموظف غير موجود' });
    }
    res.json({ message: 'تم حذف الموظف بنجاح' });
  } catch (err) {
    console.error('خطأ في حذف الموظف:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف' });
  }
});

module.exports = router;
