import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { FiUserPlus, FiUser, FiLock } from 'react-icons/fi';

const RegisterHR = () => {
  const [employeeCode, setEmployeeCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';
  const role = 'hr'; // ثابت → فقط HR

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!employeeCode.trim() || !password.trim()) {
      toast.error('يرجى ملء جميع الحقول');
      return;
    }

    if (password.length < 6) {
      toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token');

      await axios.post(
        `${API_URL}/api/auth/register`,
        {
          employeeCode: employeeCode.trim(),
          password,
          role, // دائمًا hr
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast.success('تم إنشاء حساب الموارد البشرية بنجاح');

      // إعادة تعيين الحقول
      setEmployeeCode('');
      setPassword('');
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'حدث خطأ أثناء إنشاء الحساب';
      toast.error(errorMsg);
      console.error('Register error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-950 flex items-center justify-center p-4 text-gray-100">
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1f2937',
            color: '#f3f4f6',
            border: '1px solid #374151',
          },
        }}
      />

      <div className="w-full max-w-md">
        <div className="bg-gray-800 rounded-2xl shadow-2xl overflow-hidden border border-gray-700">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-700 to-purple-800 p-8 text-center">
            <div className="w-16 h-16 mx-auto bg-gray-900 rounded-full flex items-center justify-center shadow-lg mb-4 border border-indigo-500">
              <FiUserPlus className="w-8 h-8 text-indigo-300" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">إنشاء حساب موارد بشرية</h2>
            <p className="text-indigo-200 mt-2 text-sm md:text-base">
              متاح للأدمن فقط
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleRegister} className="p-8 space-y-6">
            {/* Employee Code */}
            <div className="relative">
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                <FiUser className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="كود الموظف"
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className="w-full pr-12 py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                dir="rtl"
                disabled={loading}
              />
            </div>

            {/* Password */}
            <div className="relative">
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                <FiLock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="password"
                placeholder="كلمة المرور"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pr-12 py-3 px-4 bg-gray-700 border border-gray-600 rounded-lg text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                dir="rtl"
                disabled={loading}
              />
            </div>

            {/* ملاحظة أن الدور ثابت (HR) */}
            <div className="text-sm text-gray-400 text-center bg-gray-700/50 p-3 rounded-lg border border-gray-600">
              سيتم إنشاء الحساب كـ <span className="text-indigo-400 font-medium">موارد بشرية (HR)</span>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg
                ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <span>جاري الإنشاء...</span>
                </>
              ) : (
                'إنشاء حساب HR'
              )}
            </button>
          </form>

          <div className="px-8 py-4 bg-gray-900 text-center text-sm text-gray-500 border-t border-gray-700">
            © {new Date().getFullYear()} نظام الحضور والانصراف
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterHR;
