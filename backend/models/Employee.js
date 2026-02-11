const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true, // تحسين البحث
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true, // يسمح بـ null ولكن unique إذا وُجد
    },
    phone: {
      type: String,
      trim: true,
      sparse: true,
    },
    password: {
      type: String,
      required: true,
      select: false, // لا يُرجع في الـ find الافتراضي
    },
    department: String,
    position: String,
    role: {
      type: String,
      enum: ['employee', 'hr'],
      default: 'employee',
    },
    shiftId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shift',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    basicSalary: {
      type: Number,
      default: 0,
    },
    totalSalary: {
      type: Number,
      default: 0,
    },
    basicIncentive: Number,
    incentivePercentage: Number,
    medicalInsurance: Number,
    socialInsurance: Number,
    mealAllowance: Number,
    transportationAllowance: Number,
    expatAllowance: Number,
    creditAllowance: Number,
    otherAllowances: Number,
    workLocation: String,
    annualLeaveBalance: {
      type: Number,
      default: 30,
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

// Compound index مفيد للبحث الشائع
employeeSchema.index({ department: 1, role: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
