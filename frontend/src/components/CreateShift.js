import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import {
  FiPlusCircle,
  FiClock,
  FiCalendar,
  FiDollarSign,
  FiEdit,
  FiSave,
  FiTrash2,
} from 'react-icons/fi';

const CreateShift = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    shiftName: '',
    shiftType: 'morning',
    basicHours: '',
    startTime: '',
    endTime: '',
    maxOvertimeHours: '',
    gracePeriodMinutes: '',
    workingDays: {
      sunday: true,
      monday: true,
      tuesday: true,
      wednesday: true,
      thursday: true,
      friday: false,
      saturday: false,
    },
    lateDeductions: [
      {
        startLate: '',
        endLate: '',
        deductionType: 'quarter',
        deductionMinutes: '',
      },
    ],
    sickLeaveDeduction: 'none',
    overtimeCalculation: {
      base: 'basicSalary',
      rate: '1.5',
    },
    fridayOvertime: {
      base: 'basicSalary',
      rate: '1.5',
    },
  });

  const [loading, setLoading] = useState(false);
  const [shifts, setShifts] = useState([]);
  const [editingShiftId, setEditingShiftId] = useState(null);
  const [editingFormData, setEditingFormData] = useState(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/shifts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setShifts(res.data);
    } catch (err) {
      toast.error('حدث خطأ أثناء جلب الشيفتات');
      console.error('Fetch shifts error:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      setFormData((prev) => ({
        ...prev,
        workingDays: {
          ...prev.workingDays,
          [name]: checked,
        },
      }));
    } else if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleDeductionChange = (e, index) => {
    const { name, value } = e.target;
    const newDeductions = [...formData.lateDeductions];
    newDeductions[index][name] = value;
    setFormData((prev) => ({
      ...prev,
      lateDeductions: newDeductions,
    }));
  };

  const addDeduction = () => {
    setFormData((prev) => ({
      ...prev,
      lateDeductions: [
        ...prev.lateDeductions,
        {
          startLate: '',
          endLate: '',
          deductionType: 'quarter',
          deductionMinutes: '',
        },
      ],
    }));
  };

  const removeDeduction = (index) => {
    const newDeductions = formData.lateDeductions.filter((_, i) => i !== index);
    setFormData((prev) => ({
      ...prev,
      lateDeductions: newDeductions,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/api/shifts`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('تم إنشاء الشيفت بنجاح');
      // Reset form
      setFormData({
        shiftName: '',
        shiftType: 'morning',
        basicHours: '',
        startTime: '',
        endTime: '',
        maxOvertimeHours: '',
        gracePeriodMinutes: '',
        workingDays: {
          sunday: true,
          monday: true,
          tuesday: true,
          wednesday: true,
          thursday: true,
          friday: false,
          saturday: false,
        },
        lateDeductions: [
          {
            startLate: '',
            endLate: '',
            deductionType: 'quarter',
            deductionMinutes: '',
          },
        ],
        sickLeaveDeduction: 'none',
        overtimeCalculation: {
          base: 'basicSalary',
          rate: '1.5',
        },
        fridayOvertime: {
          base: 'basicSalary',
          rate: '1.5',
        },
      });
      fetchShifts();
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'حدث خطأ أثناء إنشاء الشيفت';
      toast.error(errorMsg);
      console.error('Create shift error:', err);
    } finally {
      setLoading(false);
    }
  };

  // ────────────────────────────────────────────────
  //               وضع التعديل
  // ────────────────────────────────────────────────

  const startEditing = (shift) => {
    setEditingShiftId(shift._id);
    setEditingFormData({
      ...shift,
      lateDeductions:
        shift.lateDeductions && shift.lateDeductions.length > 0
          ? shift.lateDeductions
          : [
              {
                startLate: '',
                endLate: '',
                deductionType: 'quarter',
                deductionMinutes: '',
              },
            ],
    });
  };

  const handleEditChange = (e, index = null) => {
    const { name, value, type, checked } = e.target;

    if (type === 'checkbox') {
      setEditingFormData((prev) => ({
        ...prev,
        workingDays: {
          ...prev.workingDays,
          [name]: checked,
        },
      }));
      return;
    }

    if (index !== null) {
      // تعديل حقل داخل مصفوفة الخصومات
      const newDeductions = [...editingFormData.lateDeductions];
      newDeductions[index][name] = value;
      setEditingFormData((prev) => ({
        ...prev,
        lateDeductions: newDeductions,
      }));
      return;
    }

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setEditingFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
      return;
    }

    setEditingFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const addEditDeduction = () => {
    setEditingFormData((prev) => ({
      ...prev,
      lateDeductions: [
        ...prev.lateDeductions,
        {
          startLate: '',
          endLate: '',
          deductionType: 'quarter',
          deductionMinutes: '',
        },
      ],
    }));
  };

  const removeEditDeduction = (index) => {
    const newDeductions = editingFormData.lateDeductions.filter((_, i) => i !== index);
    setEditingFormData((prev) => ({
      ...prev,
      lateDeductions: newDeductions,
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/shifts/${editingShiftId}`, editingFormData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('تم تحديث الشيفت بنجاح');
      setEditingShiftId(null);
      setEditingFormData(null);
      fetchShifts();
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'حدث خطأ أثناء تحديث الشيفت';
      toast.error(errorMsg);
      console.error('Update shift error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الشيفت؟')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/shifts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('تم حذف الشيفت بنجاح');
      fetchShifts();
    } catch (err) {
      toast.error('حدث خطأ أثناء الحذف');
      console.error('Delete shift error:', err);
    }
  };

  const isEditing = !!editingShiftId;
  const currentData = isEditing ? editingFormData : formData;
  const currentHandleChange = isEditing ? handleEditChange : handleChange;
  const currentHandleDeductionChange = isEditing ? handleEditChange : handleDeductionChange;
  const currentAddDeduction = isEditing ? addEditDeduction : addDeduction;
  const currentRemoveDeduction = isEditing ? removeEditDeduction : removeDeduction;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-950 text-gray-100 py-8 px-4">
      <Toaster position="top-center" toastOptions={{ duration: 4000 }} />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-block bg-gray-900 p-4 rounded-full shadow-lg border border-indigo-500 mb-4">
            <FiPlusCircle className="w-12 h-12 md:w-16 md:h-16 text-indigo-400" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">إنشاء وإدارة الشيفتات</h1>
          <p className="text-indigo-300 text-lg">متاح للأدمن و HR فقط</p>
        </div>

        {/* Create / Edit Form */}
        <div className="bg-gray-800 rounded-2xl shadow-2xl overflow-hidden border border-gray-700 mb-12">
          <div className="p-6 md:p-10 lg:p-12">
            <form onSubmit={isEditing ? handleUpdate : handleSubmit} className="space-y-8">
              {/* اسم الشيفت */}
              <div>
                <label className="block text-gray-300 font-medium mb-2 text-lg">اسم الشيفت</label>
                <input
                  type="text"
                  name="shiftName"
                  value={currentData.shiftName || ''}
                  onChange={currentHandleChange}
                  placeholder="مثال: شيفت صباحي A"
                  className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 outline-none text-base"
                  required
                />
              </div>

              {/* نوع الشيفت */}
              <div>
                <label className="block text-gray-300 font-medium mb-2 text-lg">نوع الشيفت</label>
                <select
                  name="shiftType"
                  value={currentData.shiftType || 'morning'}
                  onChange={currentHandleChange}
                  className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 outline-none text-base"
                  required
                >
                  <option value="morning">صباحي (حضور وانصراف نفس اليوم)</option>
                  <option value="evening">مسائي (حضور يوم وانصراف تاني يوم)</option>
                  <option value="24h">24/24 (حضور يوم وانصراف تاني يوم)</option>
                </select>
              </div>

              {/* الساعات + وقت البداية + النهاية */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-gray-300 font-medium mb-2 text-lg">الساعات الأساسية</label>
                  <input
                    type="number"
                    name="basicHours"
                    value={currentData.basicHours || ''}
                    onChange={currentHandleChange}
                    placeholder="8"
                    className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 text-base"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-medium mb-2 text-lg">بداية الشيفت</label>
                  <input
                    type="time"
                    name="startTime"
                    value={currentData.startTime || ''}
                    onChange={currentHandleChange}
                    className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 text-base"
                    required
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-medium mb-2 text-lg">نهاية الشيفت</label>
                  <input
                    type="time"
                    name="endTime"
                    value={currentData.endTime || ''}
                    onChange={currentHandleChange}
                    className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 text-base"
                    required
                  />
                </div>
              </div>

              {/* الحد الأقصى + فترة السماح */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-gray-300 font-medium mb-2 text-lg">
                    الحد الأقصى للساعات الإضافية
                  </label>
                  <input
                    type="number"
                    name="maxOvertimeHours"
                    value={currentData.maxOvertimeHours || ''}
                    onChange={currentHandleChange}
                    placeholder="2"
                    className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 text-base"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 font-medium mb-2 text-lg">
                    فترة السماح بالدقائق خلال الشهر
                  </label>
                  <input
                    type="number"
                    name="gracePeriodMinutes"
                    value={currentData.gracePeriodMinutes || ''}
                    onChange={currentHandleChange}
                    placeholder="60"
                    className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 text-base"
                  />
                </div>
              </div>

              {/* أيام العمل */}
              <div>
                <label className="block text-gray-300 font-medium mb-3 text-lg">أيام العمل</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
                  {['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].map(
                    (day) => (
                      <label
                        key={day}
                        className="flex items-center gap-2 text-gray-300 text-sm md:text-base"
                      >
                        <input
                          type="checkbox"
                          name={day}
                          checked={currentData.workingDays?.[day] ?? false}
                          onChange={currentHandleChange}
                          className="h-5 w-5 text-indigo-500 focus:ring-indigo-500 border-gray-600 rounded bg-gray-700"
                        />
                        <span>
                          {day === 'sunday'
                            ? 'الأحد'
                            : day === 'monday'
                            ? 'الإثنين'
                            : day === 'tuesday'
                            ? 'الثلاثاء'
                            : day === 'wednesday'
                            ? 'الأربعاء'
                            : day === 'thursday'
                            ? 'الخميس'
                            : day === 'friday'
                            ? 'الجمعة'
                            : 'السبت'}
                        </span>
                      </label>
                    )
                  )}
                </div>
              </div>

              {/* خصومات التأخير */}
              <div className="bg-gray-700 p-6 md:p-8 rounded-xl border border-gray-600">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg md:text-xl font-semibold text-amber-300 flex items-center gap-2">
                    <FiClock className="w-5 h-5 md:w-6 md:h-6" /> خصومات التأخير
                  </h3>
                  <button
                    type="button"
                    onClick={currentAddDeduction}
                    className="text-indigo-400 hover:text-indigo-300 flex items-center gap-2 text-sm md:text-base"
                  >
                    <FiPlusCircle className="w-5 h-5" /> إضافة خصم جديد
                  </button>
                </div>

                {currentData.lateDeductions?.map((deduction, index) => (
                  <div
                    key={index}
                    className="mb-6 border-b border-gray-600 pb-6 last:border-b-0"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-gray-300 mb-2 text-sm md:text-base">
                          بداية التأخير
                        </label>
                        <input
                          type="time"
                          name="startLate"
                          value={deduction.startLate || ''}
                          onChange={(e) => currentHandleDeductionChange(e, index)}
                          className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-amber-500 text-base"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-300 mb-2 text-sm md:text-base">
                          نهاية التأخير
                        </label>
                        <input
                          type="time"
                          name="endLate"
                          value={deduction.endLate || ''}
                          onChange={(e) => currentHandleDeductionChange(e, index)}
                          className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-amber-500 text-base"
                        />
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="block text-gray-300 mb-2 text-sm md:text-base">
                        نوع الخصم
                      </label>
                      <select
                        name="deductionType"
                        value={deduction.deductionType || 'quarter'}
                        onChange={(e) => currentHandleDeductionChange(e, index)}
                        className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-amber-500 text-base"
                      >
                        <option value="quarter">ربع يوم</option>
                        <option value="half">نص يوم</option>
                        <option value="full">يوم كامل</option>
                        <option value="minutes">بالدقائق</option>
                      </select>
                    </div>

                    {deduction.deductionType === 'minutes' && (
                      <div className="mt-4">
                        <label className="block text-gray-300 mb-2 text-sm md:text-base">
                          عدد الدقائق
                        </label>
                        <input
                          type="number"
                          name="deductionMinutes"
                          value={deduction.deductionMinutes || ''}
                          onChange={(e) => currentHandleDeductionChange(e, index)}
                          className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-amber-500 text-base"
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => currentRemoveDeduction(index)}
                      className="mt-4 text-red-400 hover:text-red-300 flex items-center gap-2 text-sm md:text-base"
                    >
                      <FiTrash2 className="w-5 h-5" /> حذف هذا الخصم
                    </button>
                  </div>
                ))}
              </div>

              {/* خصم الإجازة المرضية */}
              <div>
                <label className="block text-gray-300 font-medium mb-2 text-lg">
                  خصم الإجازة المرضية
                </label>
                <select
                  name="sickLeaveDeduction"
                  value={currentData.sickLeaveDeduction || 'none'}
                  onChange={currentHandleChange}
                  className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 focus:ring-2 focus:ring-indigo-500 text-base"
                >
                  <option value="none">بدون خصم</option>
                  <option value="quarter">ربع يوم</option>
                  <option value="half">نص يوم</option>
                  <option value="full">يوم كامل</option>
                </select>
              </div>

              {/* حساب الساعات الإضافية */}
              <div className="bg-gray-700 p-6 rounded-xl border border-gray-600">
                <h3 className="text-lg md:text-xl font-semibold text-green-300 mb-4 flex items-center gap-2">
                  <FiDollarSign className="w-5 h-5 md:w-6 md:h-6" /> حساب الساعات الإضافية
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-gray-300 mb-2 text-base">على أساس</label>
                    <select
                      name="overtimeCalculation.base"
                      value={currentData.overtimeCalculation?.base || 'basicSalary'}
                      onChange={currentHandleChange}
                      className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-green-500 text-base"
                    >
                      <option value="basicSalary">الراتب الأساسي</option>
                      <option value="totalSalary">الراتب الإجمالي بالبدلات</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-300 mb-2 text-base">معدل الساعة</label>
                    <select
                      name="overtimeCalculation.rate"
                      value={currentData.overtimeCalculation?.rate || '1.5'}
                      onChange={currentHandleChange}
                      className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-green-500 text-base"
                    >
                      <option value="1.5">ساعة ونص</option>
                      <option value="2">ساعتين</option>
                      <option value="1.25">ساعة وربع</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* حساب الساعات الإضافية يوم الجمعة */}
              <div className="bg-gray-700 p-6 rounded-xl border border-gray-600">
                <h3 className="text-lg md:text-xl font-semibold text-green-300 mb-4 flex items-center gap-2">
                  <FiDollarSign className="w-5 h-5 md:w-6 md:h-6" /> الساعات الإضافية يوم الجمعة
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-gray-300 mb-2 text-base">على أساس</label>
                    <select
                      name="fridayOvertime.base"
                      value={currentData.fridayOvertime?.base || 'basicSalary'}
                      onChange={currentHandleChange}
                      className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-green-500 text-base"
                    >
                      <option value="basicSalary">الراتب الأساسي</option>
                      <option value="totalSalary">الراتب الإجمالي</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-300 mb-2 text-base">معدل الساعة</label>
                    <select
                      name="fridayOvertime.rate"
                      value={currentData.fridayOvertime?.rate || '1.5'}
                      onChange={currentHandleChange}
                      className="w-full py-3 px-4 bg-gray-600 border border-gray-500 rounded-lg text-gray-100 focus:ring-2 focus:ring-green-500 text-base"
                    >
                      <option value="1.5">ساعة ونص</option>
                      <option value="2">ساعتين</option>
                      <option value="1.25">ساعة وربع</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* أزرار الإرسال */}
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-4 px-6 mt-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-3 text-lg ${
                  loading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin h-6 w-6 text-white"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8z"
                      />
                    </svg>
                    <span>جاري العملية...</span>
                  </>
                ) : isEditing ? (
                  <>
                    <FiSave className="w-6 h-6" />
                    <span>حفظ التعديلات</span>
                  </>
                ) : (
                  <>
                    <FiPlusCircle className="w-6 h-6" />
                    <span>إنشاء الشيفت</span>
                  </>
                )}
              </button>

              {isEditing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingShiftId(null);
                    setEditingFormData(null);
                  }}
                  className="w-full py-4 px-6 mt-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all shadow-lg text-lg"
                >
                  إلغاء التعديل
                </button>
              )}
            </form>
          </div>
        </div>

        {/* قائمة الشيفتات */}
        <div className="mt-12">
          <h2 className="text-3xl font-bold text-white mb-8 text-center">الشيفتات الموجودة</h2>

          {shifts.length === 0 ? (
            <p className="text-center text-gray-400 text-xl">لا توجد شيفتات بعد</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
              {shifts.map((shift) => (
                <div
                  key={shift._id}
                  className="bg-gray-800 rounded-2xl shadow-xl border border-gray-700 overflow-hidden hover:shadow-2xl transition-all duration-300"
                >
                  <div className="p-6">
                    <h3 className="text-2xl font-bold text-indigo-300 mb-3">
                      {shift.shiftName}
                    </h3>
                    <p className="text-gray-400 mb-2">
                      نوع: <span className="text-indigo-200">{shift.shiftType}</span>
                    </p>
                    <p className="text-gray-400 mb-2">
                      ساعات أساسية: <span className="text-green-300">{shift.basicHours}</span>
                    </p>
                    <p className="text-gray-400 mb-4">
                      وقت:{' '}
                      <span className="text-teal-300">
                        {shift.startTime} - {shift.endTime}
                      </span>
                    </p>

                    <div className="flex gap-3">
                      <button
                        onClick={() => startEditing(shift)}
                        className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all flex items-center justify-center gap-2"
                      >
                        <FiEdit className="w-5 h-5" /> تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(shift._id)}
                        className="flex-1 py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all flex items-center justify-center gap-2"
                      >
                        <FiTrash2 className="w-5 h-5" /> حذف
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateShift;
