// backend/models/LeaveRequest.js
const mongoose = require('mongoose');

const leaveRequestSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'الموظف مطلوب'],
    },
    employeeName: {
      type: String,
      required: [true, 'اسم الموظف مطلوب'],
      trim: true,
    },
    employeeCode: {
      type: String,
      required: [true, 'كود الموظف مطلوب'],
      trim: true,
    },
    leaveType: {
      type: String,
      enum: ['سنوية', 'مرضي', 'عارضة', 'وضع', 'أمومة', 'أخرى'],
      required: [true, 'نوع الإجازة مطلوب'],
    },
    startDate: {
      type: Date,
      required: [true, 'تاريخ البداية مطلوب'],
    },
    endDate: {
      type: Date,
      required: [true, 'تاريخ النهاية مطلوب'],
    },
    daysRequested: {
      type: Number,
      min: [1, 'عدد الأيام يجب أن يكون 1 على الأقل'],
      default: 1,           // قيمة افتراضية آمنة
      // ملحوظة: أزلنا required: true لأن الـ pre-save hook بيحسبه
    },
    reason: {
      type: String,
      trim: true,
      maxlength: [500, 'السبب لا يمكن أن يتجاوز 500 حرف'],
    },
    attachment: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    hrComment: {
      type: String,
      trim: true,
      maxlength: [300, 'التعليق لا يمكن أن يتجاوز 300 حرف'],
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// ─────────────────────────────────────────────
// Pre-save hook: حساب عدد الأيام تلقائيًا
// ─────────────────────────────────────────────
leaveRequestSchema.pre('save', function (next) {
  if (this.isModified('startDate') || this.isModified('endDate')) {
    if (this.startDate && this.endDate) {
      const diffTime = Math.abs(this.endDate - this.startDate);
      this.daysRequested = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

      // حماية إضافية
      if (this.daysRequested < 1) {
        this.daysRequested = 1;
      }
    }
  }
  next();
});

// ─────────────────────────────────────────────
// Virtual (اختياري): عرض عدد الأيام بشكل منسق
// ─────────────────────────────────────────────
leaveRequestSchema.virtual('durationText').get(function () {
  if (!this.daysRequested) return 'غير محدد';
  return this.daysRequested === 1 ? 'يوم واحد' : `${this.daysRequested} أيام`;
});

module.exports = mongoose.model('LeaveRequest', leaveRequestSchema);
