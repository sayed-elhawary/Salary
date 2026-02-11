const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema(
  {
    shiftName: {
      type: String,
      required: true,
      trim: true,
    },
    shiftType: {
      type: String,
      enum: ['morning', 'evening', '24h'],
      required: true,
    },
    basicHours: {
      type: Number,
      required: true,
      min: 1,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    maxOvertimeHours: {
      type: Number,
      default: 0,
    },
    gracePeriodMinutes: {
      type: Number,
      default: 0,
    },

    // أيام العمل
    workingDays: {
      sunday: { type: Boolean, default: true },
      monday: { type: Boolean, default: true },
      tuesday: { type: Boolean, default: true },
      wednesday: { type: Boolean, default: true },
      thursday: { type: Boolean, default: true },
      friday: { type: Boolean, default: false },
      saturday: { type: Boolean, default: false },
    },

    // خصومات التأخير - متعددة
    lateDeductions: [
      {
        startLate: { type: String },
        endLate: { type: String },
        deductionType: {
          type: String,
          enum: ['quarter', 'half', 'full', 'minutes'],
          default: 'quarter',
        },
        deductionMinutes: {
          type: Number,
          default: 0,
        },
      },
    ],

    // خصم الإجازة المرضية
    sickLeaveDeduction: {
      type: String,
      enum: ['none', 'quarter', 'half', 'full'],
      default: 'none',
    },

    // حساب الساعات الإضافية
    overtimeCalculation: {
      base: {
        type: String,
        enum: ['basicSalary', 'totalSalary'],
        default: 'basicSalary',
      },
      rate: {
        type: String,
        default: '1.5',
      },
    },

    // الساعات الإضافية يوم الجمعة
    fridayOvertime: {
      base: {
        type: String,
        enum: ['basicSalary', 'totalSalary'],
        default: 'basicSalary',
      },
      rate: {
        type: String,
        default: '1.5',
      },
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// دالة لحساب المدة بالساعات (تدعم الشيفتات اللي بتكمل على اليوم التاني)
const calculateDuration = (startTime, endTime) => {
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const startMin = toMinutes(startTime);
  const endMin = toMinutes(endTime);

  let durationHours;

  if (endMin >= startMin) {
    // نفس اليوم
    durationHours = (endMin - startMin) / 60;
  } else {
    // يوم تاني (overnight)
    durationHours = (24 * 60 - startMin + endMin) / 60;
  }

  return Math.round(durationHours * 100) / 100; // تنظيف الفاصلة العشرية
};

// Validation قبل الحفظ (Create + Update عبر .save())
shiftSchema.pre('save', function (next) {
  if (!this.startTime || !this.endTime || !this.basicHours) {
    return next();
  }

  const duration = calculateDuration(this.startTime, this.endTime);

  if (Math.abs(duration - this.basicHours) > 0.01) {
    return next(
      new Error(
        `مدة الشيفت (${duration} ساعة) لا تطابق الساعات الأساسية (${this.basicHours} ساعة). يرجى تعديل وقت النهاية.`
      )
    );
  }

  next();
});

// Validation عند الـ Update باستخدام findOneAndUpdate (الـ PUT route)
shiftSchema.pre('findOneAndUpdate', async function (next) {
  const update = this.getUpdate();
  const query = this.getQuery();

  // جلب الشيفت الحالي
  const currentShift = await this.model.findOne(query);
  if (!currentShift) return next();

  // دمج البيانات الجديدة مع القديمة
  const newData = {
    ...currentShift.toObject(),
    ...update.$set,
  };

  // التحقق من الحقول المطلوبة
  if (newData.startTime && newData.endTime && newData.basicHours) {
    const duration = calculateDuration(newData.startTime, newData.endTime);

    if (Math.abs(duration - newData.basicHours) > 0.01) {
      return next(
        new Error(
          `مدة الشيفت (${duration} ساعة) لا تطابق الساعات الأساسية (${newData.basicHours} ساعة).`
        )
      );
    }
  }

  next();
});

// Index للبحث السريع
shiftSchema.index({ shiftName: 1 });

module.exports = mongoose.model('Shift', shiftSchema);
