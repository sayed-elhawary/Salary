import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { FiLogIn, FiUser, FiLock } from 'react-icons/fi';

const Login = () => {
  const [employeeCode, setEmployeeCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  const getErrorMessage = (err) => {
    if (err.response) {
      const { status, data } = err.response;
      if (status === 401) {
        return data.message || 'كود الموظف أو كلمة المرور غير صحيحة';
      }
      if (status === 400) {
        return data.message || 'البيانات المدخلة غير كاملة';
      }
      if (status === 403) {
        return data.message || 'الحساب غير مفعل أو مقفل مؤقتًا';
      }
      return data.message || 'خطأ في السيرفر';
    }

    if (err.request) {
      return 'لا يمكن الاتصال بالسيرفر، تأكد من تشغيل الباك إند';
    }

    return 'حدث خطأ غير متوقع أثناء تسجيل الدخول';
  };

  const handleLogin = useCallback(
    async (e) => {
      e.preventDefault();

      const trimmedCode = employeeCode.trim();
      const trimmedPass = password.trim();

      if (!trimmedCode || !trimmedPass) {
        toast.error('يرجى إدخال كود الموظف وكلمة المرور');
        return;
      }

      setLoading(true);

      try {
        const res = await axios.post(`${API_URL}/api/auth/login`, {
          employeeCode: trimmedCode,
          password: trimmedPass,
        });

        const { token, role, name, employeeCode: empCode } = res.data;

        localStorage.setItem('token', token);
        localStorage.setItem('userRole', role);

        // للـ debug فقط – يُفضل إزالته في الإنتاج
        console.log('[Login] تم حفظ التوكن بنجاح:', token.substring(0, 20) + '...');

        toast.success('تم تسجيل الدخول بنجاح');

        // تأخير بسيط لإظهار الـ toast بشكل مريح
        setTimeout(() => {
          navigate('/dashboard');
        }, 800);
      } catch (err) {
        const errorMsg = getErrorMessage(err);
        toast.error(errorMsg);
        console.error('Login error:', err);
      } finally {
        setLoading(false);
      }
    },
    [employeeCode, password, navigate, API_URL]
  );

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
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto bg-gray-900 rounded-full flex items-center justify-center shadow-lg mb-4 border border-indigo-500">
              <FiLogIn className="w-8 h-8 md:w-10 md:h-10 text-indigo-300" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-white">تسجيل الدخول</h2>
            <p className="text-indigo-200 mt-2 text-sm md:text-base">
              نظام الحضور والانصراف
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleLogin} className="p-6 md:p-8 space-y-6" noValidate>
            {/* Employee Code */}
            <div className="relative">
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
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
                required
                autoComplete="username"
                aria-label="كود الموظف"
              />
            </div>

            {/* Password */}
            <div className="relative">
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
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
                required
                autoComplete="current-password"
                aria-label="كلمة المرور"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-all flex items-center justify-center gap-2 shadow-md
                ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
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
                  <span>جاري التحقق...</span>
                </>
              ) : (
                'دخول'
              )}
            </button>
          </form>

          {/* Footer */}
          <div className="px-8 py-4 bg-gray-900 text-center text-sm text-gray-500 border-t border-gray-700">
            © {new Date().getFullYear()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
