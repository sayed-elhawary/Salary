const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    // ربط بالموظف في نظامك (يتم ملؤه بعد مطابقة PIN مع User)
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,          // قد يأتي السجل قبل ما يتربط باليوزر
      index: true,
    },

    // رقم الموظف كما في جهاز البصمة (PIN / Employee ID)
    pin: {
      type: String,
      required: true,
      index: true,              // مهم للبحث السريع + المطابقة
    },

    // الجهاز اللي سجل منه الحضور
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Device',
      required: true,
      index: true,
    },

    // وقت الحضور / الخروج الفعلي (من الجهاز)
    timestamp: {
      type: Date,
      required: true,
      index: true,              // للترتيب والتقارير
    },

    // نوع العملية (check-in / check-out / break / etc)
    // Status من الجهاز: غالبًا 0 = Check-in, 1 = Check-out, 2 = Break-out, 3 = Break-in, 4 = OT-in, 5 = OT-out
    status: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },

    // طريقة التحقق (Verified mode)
    // 0 = Password, 1 = FP, 2 = Card, 3 = FP+Card, 10 = Face, 14 = Palm, 15 = Face+FP, إلخ
    verifiedMode: {
      type: Number,
      default: 0,
    },

    // Work code إذا كان مستخدم (غالباً للمشاريع أو الأقسام)
    workCode: {
      type: String,
      trim: true,
      default: null,
    },

    // هل تم حسابه كـ check-in / check-out في النظام؟
    // (مفيد لو في منطق auto pair أو manual correction)
    type: {
      type: String,
      enum: ['checkIn', 'checkOut', 'autoCheckIn', 'autoCheckOut', 'manual', 'ignored'],
      default: 'autoCheckIn',   // يتم تحديده لاحقًا بواسطة logic
    },

    // وقت الدخول / الخروج بعد المعالجة (إذا كان paired)
    checkIn: {
      type: Date,
      default: null,
    },

    checkOut: {
      type: Date,
      default: null,
    },

    // اليوم (للتقارير والتجميع اليومي)
    date: {
      type: Date,
      default: function () {
        const d = new Date(this.timestamp);
        d.setHours(0, 0, 0, 0);
        return d;
      },
    },

    // السجل الخام كاملاً (للdebug / audit)
    rawData: {
      type: String,
      default: null,
    },

    // حالة المعالجة (إذا كان في مشكلة مثل duplicate أو orphan)
    processingStatus: {
      type: String,
      enum: ['pending', 'processed', 'duplicate', 'error', 'ignored'],
      default: 'pending',
    },

    // ملاحظات أو خطأ إذا حدث أثناء المعالجة
    note: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,           // createdAt, updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual لعرض اسم الموظف إذا أردت (اختياري)
attendanceSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Index مركب مهم للتقارير اليومية / لكل موظف
attendanceSchema.index({ pin: 1, date: 1 });
attendanceSchema.index({ device: 1, timestamp: -1 });
attendanceSchema.index({ userId: 1, date: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
