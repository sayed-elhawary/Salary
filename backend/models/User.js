// backend/models/User.js
// النسخة الكاملة المعدلة والمحسنة (copy-paste جاهز)
// أضفنا الحقول الخاصة بالاستقالة والتعليق المؤقت
// أضفنا indexes مناسبة لتحسين البحث عن الموظفين النشطين/غير النشطين
// أضفنا virtual لعرض حالة الموظف (نشط/مستقيل/معلق)
// أصلحنا مشكلة التكرار في الـ indexes
// ────────────────────────────────────────────────
// تم تعديل حقل role ليشمل الدور الجديد: 'hrInsurance'
// ────────────────────────────────────────────────

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    employeeCode: {
      type: String,
      unique: true,
      required: [true, 'كود الموظف مطلوب'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'اسم الموظف مطلوب'],
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },
    // ────────────────────────────────────────────────
    // الحقول الجديدة المضافة
    phoneNumber: {
      type: String,
      required: [true, 'رقم الهاتف مطلوب'],
      trim: true,
    },
    emergencyPhone: {
      type: String,
      trim: true,
    },
    nationalIdAddress: {
      type: String,
      trim: true,
    },
    residenceAddress: {
      type: String,
      trim: true,
    },
    // ────────────────────────────────────────────────
    password: {
      type: String,
      required: [true, 'كلمة المرور مطلوبة'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'hr', 'employee', 'archive', 'hrInsurance'],
      required: [true, 'الدور مطلوب'],
      default: 'employee',
    },
    department: {
      type: String,
      trim: true,
    },
    position: {
      type: String,
      trim: true,
    },
    // الحقول المالية
    basicSalary: { type: Number, default: 0, min: 0 },
    totalSalary: { type: Number, default: 0, min: 0 },
    basicIncentive: { type: Number, default: 0, min: 0 },
    incentivePercentage: { type: Number, default: 0, min: 0, max: 100 },
    medicalInsurance: { type: Number, default: 0, min: 0 },
    socialInsurance: { type: Number, default: 0, min: 0 },
    mealAllowance: { type: Number, default: 0, min: 0 },
    transportationAllowance: { type: Number, default: 0, min: 0 },
    expatAllowance: { type: Number, default: 0, min: 0 },
    creditAllowance: { type: Number, default: 0, min: 0 },
    otherAllowances: { type: Number, default: 0, min: 0 },
    // بيانات إضافية
    shiftId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shift',
    },
    workLocation: {
      type: String,
      trim: true,
    },
    annualLeaveBalance: {
      type: Number,
      default: 30,
      min: 0,
    },
    // حالة الموظف (نشط / استقال / معلق مؤقت)
    isActive: {
      type: Boolean,
      default: true,
      index: true, // لتحسين البحث عن النشطين/غير النشطين
    },
    resignedAt: {
      type: Date,
      default: null,
    },
    suspendedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    profilePicture: {
      type: String,
      default: null,
    },
    // حقل الوثائق (مسارات الملفات)
    documents: [{
      type: String, // مثل '/uploads/documents/doc-1234567890.png'
    }],
    // حقول الأمان والتتبع
    lastLogin: {
      type: Date,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────
// Indexes لتحسين الأداء (تم إزالة التكرار)
// ─────────────────────────────────────────────
userSchema.index({ employeeCode: 1 });
userSchema.index({ email: 1 });
userSchema.index({ phoneNumber: 1 });
userSchema.index({ role: 1, department: 1 });
userSchema.index({ isActive: 1 }); // مهم للبحث عن النشطين/غير النشطين
userSchema.index({ resignedAt: 1 }); // للبحث عن المستقيلين
userSchema.index({ suspendedAt: 1 }); // للبحث عن المعلقين

// ─────────────────────────────────────────────
// Virtual field لعرض الحالة (نشط/مستقيل/معلق)
// ─────────────────────────────────────────────
userSchema.virtual('status').get(function () {
  if (!this.isActive) {
    if (this.resignedAt) return 'مستقيل';
    if (this.suspendedAt) return 'معلق مؤقتًا';
    return 'غير نشط';
  }
  return 'نشط';
});

// ─────────────────────────────────────────────
// Virtual لعرض الاسم مع الكود
// ─────────────────────────────────────────────
userSchema.virtual('displayName').get(function () {
  return `${this.name} (${this.employeeCode})`;
});

// ─────────────────────────────────────────────
// Validator لرقم الهاتف (مصري - 11 رقم)
// ─────────────────────────────────────────────
userSchema.path('phoneNumber').validate(function (value) {
  if (!value) return true;
  return /^01[0125][0-9]{8}$/.test(value);
}, 'رقم الهاتف غير صالح (يجب أن يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015)');

// ─────────────────────────────────────────────
// Pre-save hook (اختياري) - للتأكد من الحقول
// ─────────────────────────────────────────────
userSchema.pre('save', function (next) {
  if (this.isActive === false && !this.resignedAt && !this.suspendedAt) {
    this.resignedAt = new Date(); // افتراضي لو غير نشط بدون سبب
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
