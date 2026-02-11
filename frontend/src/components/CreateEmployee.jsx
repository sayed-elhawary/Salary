import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import {
  FiUserPlus,
  FiSave,
  FiEdit,
  FiTrash2,
  FiUsers,
  FiDollarSign,
  FiLock,
  FiPhone,
  FiHome,
} from 'react-icons/fi';

const CreateEmployee = () => {
  const navigate = useNavigate();
  const [shifts, setShifts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingFormData, setEditingFormData] = useState(null);

  const [formData, setFormData] = useState({
    employeeCode: '',
    name: '',
    password: '',
    department: '',
    position: '',
    role: 'employee',
    shiftId: '', // ← string فقط
    basicSalary: '',
    totalSalary: '',
    basicIncentive: '',
    incentivePercentage: '',
    medicalInsurance: '',
    socialInsurance: '',
    mealAllowance: '',
    transportationAllowance: '',
    expatAllowance: '',
    creditAllowance: '',
    otherAllowances: '',
    workLocation: '',
    annualLeaveBalance: 30,
    phoneNumber: '',
    emergencyPhone: '',
    nationalIdAddress: '',
    residenceAddress: '',
  });

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchShifts();
    fetchUsers();
  }, []);

  const fetchShifts = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/shifts`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setShifts(res.data);
    } catch (err) {
      toast.error('فشل في جلب الشيفتات');
      console.error(err);
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data);
    } catch (err) {
      toast.error('فشل في جلب المستخدمين');
      console.error('Fetch users error:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditingFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');

      // تنظيف shiftId حسب الدور
      const submitData = { ...formData };

      if (submitData.role !== 'employee' && submitData.role !== 'hr') {
        delete submitData.shiftId;
      } else if (!submitData.shiftId?.trim()) {
        toast.error('يجب اختيار شيفت للموظف أو الـ HR');
        setLoading(false);
        return;
      } else {
        submitData.shiftId = submitData.shiftId.trim();
      }

      await axios.post(`${API_URL}/api/auth/register`, submitData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success('تم إنشاء حساب الموظف بنجاح');
      fetchUsers();

      // إعادة تعيين النموذج
      setFormData({
        employeeCode: '',
        name: '',
        password: '',
        department: '',
        position: '',
        role: 'employee',
        shiftId: '',
        basicSalary: '',
        totalSalary: '',
        basicIncentive: '',
        incentivePercentage: '',
        medicalInsurance: '',
        socialInsurance: '',
        mealAllowance: '',
        transportationAllowance: '',
        expatAllowance: '',
        creditAllowance: '',
        otherAllowances: '',
        workLocation: '',
        annualLeaveBalance: 30,
        phoneNumber: '',
        emergencyPhone: '',
        nationalIdAddress: '',
        residenceAddress: '',
      });
    } catch (err) {
      const msg = err.response?.data?.message || 'حدث خطأ أثناء الإنشاء';
      toast.error(msg);
      console.error('Create user error:', err);
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (user) => {
    setEditingUserId(user._id);
    setEditingFormData({
      ...user,
      password: '', // حقل الباسورد الجديد فارغ في التعديل
      phoneNumber: user.phoneNumber || '',
      emergencyPhone: user.emergencyPhone || '',
      nationalIdAddress: user.nationalIdAddress || '',
      residenceAddress: user.residenceAddress || '',
      shiftId: user.shiftId?._id || user.shiftId || '', // ← مهم: نأخذ _id فقط
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const updatePayload = { ...editingFormData };

      // تنظيف shiftId حسب الدور
      if (updatePayload.role !== 'employee' && updatePayload.role !== 'hr') {
        delete updatePayload.shiftId;
      } else if (updatePayload.shiftId) {
        updatePayload.shiftId = updatePayload.shiftId.trim();
      } else {
        delete updatePayload.shiftId;
      }

      // لو مفيش باسورد جديد، نحذفه
      if (!updatePayload.password?.trim()) {
        delete updatePayload.password;
      }

      await axios.put(`${API_URL}/api/auth/users/${editingUserId}`, updatePayload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast.success('تم تحديث بيانات الموظف بنجاح');
      setEditingUserId(null);
      setEditingFormData(null);
      fetchUsers();
    } catch (err) {
      toast.error('حدث خطأ أثناء التحديث');
      console.error('Update error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الموظف؟')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/auth/users/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('تم حذف الموظف بنجاح');
      fetchUsers();
    } catch (err) {
      toast.error('حدث خطأ أثناء الحذف');
      console.error('Delete error:', err);
    }
  };

  const cancelEdit = () => {
    setEditingUserId(null);
    setEditingFormData(null);
  };

  const isEditing = !!editingUserId;
  const currentData = isEditing ? editingFormData : formData;
  const currentHandleChange = isEditing ? handleEditChange : handleChange;

  const shouldShowShiftField = currentData.role === 'employee' || currentData.role === 'hr';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-950 text-gray-100 py-8 px-4">
      <Toaster position="top-center" toastOptions={{ duration: 4000 }} />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <FiUserPlus className="w-16 h-16 mx-auto text-emerald-400 mb-4" />
          <h1 className="text-4xl font-bold">إنشاء وإدارة الموظفين</h1>
          <p className="text-gray-400 mt-2">متاح للأدمن و HR</p>
        </div>

        {/* Form - إنشاء / تعديل */}
        <div className="bg-gray-800 rounded-3xl shadow-2xl p-8 md:p-12 border border-gray-700 mb-12">
          <form onSubmit={isEditing ? handleUpdate : handleSubmit} className="space-y-10">
            <h2 className="text-2xl font-bold text-emerald-400">
              {isEditing ? 'تعديل بيانات الموظف' : 'إنشاء موظف جديد'}
            </h2>

            {/* البيانات الأساسية + بيانات الاتصال */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="block text-gray-300 mb-2 font-medium">كود الموظف</label>
                <input
                  type="text"
                  name="employeeCode"
                  value={currentData.employeeCode || ''}
                  onChange={currentHandleChange}
                  required
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2 font-medium">الاسم الكامل</label>
                <input
                  type="text"
                  name="name"
                  value={currentData.name || ''}
                  onChange={currentHandleChange}
                  required
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {!isEditing && (
                <div>
                  <label className="block text-gray-300 mb-2 font-medium">كلمة المرور</label>
                  <input
                    type="password"
                    name="password"
                    value={currentData.password || ''}
                    onChange={currentHandleChange}
                    required
                    className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-gray-300 mb-2 font-medium flex items-center gap-2">
                  <FiPhone className="w-5 h-5" /> رقم الهاتف
                </label>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={currentData.phoneNumber || ''}
                  onChange={currentHandleChange}
                  required
                  placeholder="01xxxxxxxxx"
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2 font-medium flex items-center gap-2">
                  <FiPhone className="w-5 h-5 text-yellow-400" /> رقم قريب للطوارئ
                </label>
                <input
                  type="tel"
                  name="emergencyPhone"
                  value={currentData.emergencyPhone || ''}
                  onChange={currentHandleChange}
                  placeholder="01xxxxxxxxx"
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400"
                />
              </div>
            </div>

            {/* العناوين */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-300 mb-2 font-medium flex items-center gap-2">
                  <FiHome className="w-5 h-5" /> عنوان البطاقة (المحل المسجل في البطاقة)
                </label>
                <input
                  type="text"
                  name="nationalIdAddress"
                  value={currentData.nationalIdAddress || ''}
                  onChange={currentHandleChange}
                  placeholder="العنوان الرسمي المسجل في البطاقة الشخصية"
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2 font-medium flex items-center gap-2">
                  <FiHome className="w-5 h-5 text-cyan-400" /> محل الإقامة الحالي
                </label>
                <input
                  type="text"
                  name="residenceAddress"
                  value={currentData.residenceAddress || ''}
                  onChange={currentHandleChange}
                  placeholder="العنوان الذي يقيم فيه الموظف حالياً"
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-gray-300 mb-2 font-medium">القسم</label>
                <input
                  type="text"
                  name="department"
                  value={currentData.department || ''}
                  onChange={currentHandleChange}
                  required
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2 font-medium">الوظيفة</label>
                <input
                  type="text"
                  name="position"
                  value={currentData.position || ''}
                  onChange={currentHandleChange}
                  required
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2 font-medium">الدور</label>
                <select
                  name="role"
                  value={currentData.role || 'employee'}
                  onChange={currentHandleChange}
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="employee">موظف</option>
                  <option value="hr">HR</option>
                  <option value="admin">أدمن</option>
                </select>
              </div>
            </div>

            {/* حقل الشيفت – يظهر فقط للموظف و HR */}
            {shouldShowShiftField && (
              <div>
                <label className="block text-gray-300 mb-2 font-medium">
                  {currentData.role === 'hr' ? 'الشيفت الذي يديره' : 'الشيفت الخاص بالموظف'}
                  <span className="text-red-500 mr-1">*</span>
                </label>
                <select
                  name="shiftId"
                  value={currentData.shiftId || ''}
                  onChange={currentHandleChange}
                  required
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="">اختر الشيفت</option>
                  {shifts.map((shift) => (
                    <option key={shift._id} value={shift._id}>
                      {shift.shiftName} ({shift.startTime} - {shift.endTime})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  مطلوب لـ {currentData.role === 'hr' ? 'مديري الشيفتات (HR)' : 'الموظفين'}
                </p>
              </div>
            )}

            {/* البيانات المالية */}
            <div className="bg-gray-900 p-10 rounded-3xl border border-gray-700">
              <div className="flex items-center gap-3 mb-8">
                <FiDollarSign className="w-8 h-8 text-emerald-400" />
                <h3 className="text-2xl font-bold text-emerald-300">البيانات المالية</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
                {[
                  { label: 'الراتب الأساسي', name: 'basicSalary', required: true },
                  { label: 'إجمالي الراتب بالبدلات', name: 'totalSalary', required: true },
                  { label: 'الحافز الأساسي', name: 'basicIncentive' },
                  { label: 'نسبة الحافز (%)', name: 'incentivePercentage', step: '0.1' },
                  { label: 'التأمين الطبي', name: 'medicalInsurance' },
                  { label: 'التأمين الاجتماعي', name: 'socialInsurance' },
                  { label: 'بدل الوجبة', name: 'mealAllowance' },
                  { label: 'بدل الانتقال', name: 'transportationAllowance' },
                  { label: 'بدل الاغتراب', name: 'expatAllowance' },
                  { label: 'بدل الائتمان', name: 'creditAllowance' },
                  { label: 'بدلات أخرى', name: 'otherAllowances' },
                ].map((field) => (
                  <div key={field.name}>
                    <label className="block text-gray-300 mb-2 font-medium">{field.label}</label>
                    <input
                      type="number"
                      name={field.name}
                      value={currentData[field.name] || ''}
                      onChange={currentHandleChange}
                      required={field.required}
                      step={field.step || '1'}
                      className="w-full py-4 px-5 bg-gray-800 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500 placeholder-gray-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* مكان العمل + رصيد الإجازة */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-gray-300 mb-2 font-medium">مكان العمل</label>
                <input
                  type="text"
                  name="workLocation"
                  value={currentData.workLocation || ''}
                  onChange={currentHandleChange}
                  required
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-2 font-medium">رصيد الإجازة السنوية (يوم)</label>
                <input
                  type="number"
                  name="annualLeaveBalance"
                  value={currentData.annualLeaveBalance || 30}
                  onChange={currentHandleChange}
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* كلمة المرور الجديدة في وضع التعديل فقط */}
            {isEditing && (
              <div>
                <label className="block text-gray-300 mb-2 font-medium flex items-center gap-2">
                  <FiLock className="w-5 h-5 text-yellow-400" />
                  كلمة المرور الجديدة (اختياري)
                </label>
                <input
                  type="password"
                  name="password"
                  value={currentData.password || ''}
                  onChange={currentHandleChange}
                  placeholder="اتركه فارغًا إذا لم ترغب في تغيير كلمة المرور"
                  className="w-full py-4 px-5 bg-gray-700 border border-gray-600 rounded-2xl text-lg focus:border-yellow-500 focus:ring-2 focus:ring-yellow-500 placeholder-gray-500"
                />
                <p className="text-sm text-gray-400 mt-1">
                  إذا تركته فارغًا سيبقى كلمة المرور الحالية كما هي.
                </p>
              </div>
            )}

            {/* أزرار */}
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading}
                className={`flex-1 py-5 bg-emerald-600 hover:bg-emerald-700 rounded-2xl text-xl font-bold flex items-center justify-center gap-3 transition-all ${
                  loading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                {loading
                  ? 'جاري الحفظ...'
                  : isEditing
                  ? <>
                      <FiSave /> حفظ التعديلات
                    </>
                  : <>
                      <FiUserPlus /> إنشاء الموظف
                    </>}
              </button>

              {isEditing && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="flex-1 py-5 bg-red-600 hover:bg-red-700 rounded-2xl text-xl font-bold transition-all"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>
          </form>
        </div>

        {/* قائمة المستخدمين */}
        <div>
          <div className="flex items-center gap-3 mb-8">
            <FiUsers className="w-9 h-9 text-cyan-400" />
            <h2 className="text-3xl font-bold">الموظفين المسجلين</h2>
          </div>

          {users.length === 0 ? (
            <p className="text-center text-gray-400 text-xl py-12">لا يوجد موظفين بعد</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {users.map((user) => (
                <div
                  key={user._id}
                  className="bg-gray-800 rounded-3xl overflow-hidden border border-gray-700 hover:border-cyan-500 transition-all shadow-xl"
                >
                  <div className="p-8">
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h3 className="text-2xl font-bold text-white">
                          {user.name || user.employeeCode}
                        </h3>
                        <p className="text-emerald-400 font-medium">{user.employeeCode}</p>
                      </div>
                      <span
                        className={`px-4 py-1 rounded-full text-sm font-medium uppercase ${
                          user.role === 'hr'
                            ? 'bg-purple-500'
                            : user.role === 'admin'
                            ? 'bg-red-500'
                            : 'bg-cyan-500'
                        }`}
                      >
                        {user.role}
                      </span>
                    </div>

                    <div className="space-y-3 text-gray-300 text-sm">
                      <p>
                        <span className="text-gray-500">القسم:</span>{' '}
                        {user.department || 'غير محدد'}
                      </p>
                      <p>
                        <span className="text-gray-500">الوظيفة:</span>{' '}
                        {user.position || 'غير محدد'}
                      </p>
                      <p>
                        <span className="text-gray-500">رقم الهاتف:</span>{' '}
                        {user.phoneNumber || 'غير محدد'}
                      </p>
                      <p>
                        <span className="text-gray-500">رقم طوارئ:</span>{' '}
                        {user.emergencyPhone || 'غير محدد'}
                      </p>
                      <p>
                        <span className="text-gray-500">الراتب الأساسي:</span>{' '}
                        {user.basicSalary?.toLocaleString() || 0} جنيه
                      </p>
                      <p>
                        <span className="text-gray-500">إجمالي الراتب:</span>{' '}
                        {user.totalSalary?.toLocaleString() || 0} جنيه
                      </p>
                      {user.shiftId && (
                        <p>
                          <span className="text-gray-500">الشيفت:</span>{' '}
                          {user.shiftId.shiftName || 'غير محدد'}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-4 mt-8">
                      <button
                        onClick={() => startEditing(user)}
                        className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 rounded-2xl font-medium flex items-center justify-center gap-2 transition-all"
                      >
                        <FiEdit /> تعديل
                      </button>

                      <button
                        onClick={() => handleDelete(user._id)}
                        className="flex-1 py-3 bg-red-600 hover:bg-red-700 rounded-2xl font-medium flex items-center justify-center gap-2 transition-all"
                      >
                        <FiTrash2 /> حذف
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

export default CreateEmployee;
