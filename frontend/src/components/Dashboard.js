import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode';
import { toast, Toaster } from 'react-hot-toast';
import {
  FiUserPlus,
  FiCalendar,
  FiCheckCircle,
  FiShield,
  FiClock,
  FiList,
  FiServer,
  FiFileText,
  FiAlertCircle,
  FiCheck,
  FiX,
  FiPlusCircle,
  FiArrowRight,
  FiHardDrive,
  FiActivity,
  FiHeart, // لإدارة التأمينات
} from 'react-icons/fi';

const Dashboard = () => {
  const [message, setMessage] = useState('مرحباً بك');
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [attendanceLogs, setAttendanceLogs] = useState([]);
  // بيانات الإجازات
  const [leaveStats, setLeaveStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    myPending: 0,
  });
  const [myRecentLeaves, setMyRecentLeaves] = useState([]);
  const [pendingLeavesHR, setPendingLeavesHR] = useState([]);

  const navigate = useNavigate();
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  // تحديث الساعة كل ثانية
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // التحقق من التوكن + جلب بيانات الداشبورد الأساسية
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/');

    try {
      const decoded = jwtDecode(token);
      setUserRole(decoded.role);

      axios
        .get(`${API_URL}/api/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => setMessage(res.data.message || 'مرحباً بك'))
        .catch((err) => {
          if (err.response?.status === 401) {
            toast.error('جلسة منتهية، يرجى تسجيل الدخول');
            localStorage.removeItem('token');
            setTimeout(() => navigate('/'), 1500);
          }
        })
        .finally(() => setLoading(false));
    } catch (err) {
      console.error('Token decode error:', err);
      toast.error('جلسة غير صالحة');
      localStorage.removeItem('token');
      navigate('/');
    }
  }, [navigate]);

  // جلب سجلات الحضور الحية (كل 3 ثواني)
  useEffect(() => {
    const fetchLatestAttendance = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const res = await axios.get(`${API_URL}/api/attendance/latest?limit=10`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setAttendanceLogs(res.data || []);
      } catch (err) {
        console.error('خطأ في جلب سجلات الحضور:', err);
      }
    };

    fetchLatestAttendance();
    const interval = setInterval(fetchLatestAttendance, 3000);
    return () => clearInterval(interval);
  }, []);

  // جلب بيانات الإجازات + تحديث كل 3 ثواني
  useEffect(() => {
    const fetchLeaveData = async () => {
      const token = localStorage.getItem('token');
      if (!token) return;

      try {
        // إحصائيات الإجازات
        const statsRes = await axios.get(`${API_URL}/api/leaves/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLeaveStats(statsRes.data || { pending: 0, approved: 0, rejected: 0, myPending: 0 });

        // آخر 5 طلباتي
        const myLeavesRes = await axios.get(`${API_URL}/api/leaves/my-requests?limit=5`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMyRecentLeaves(myLeavesRes.data || []);

        // الطلبات المعلقة (للـ HR/Admin فقط)
        if (['hr', 'admin'].includes(userRole)) {
          const pendingRes = await axios.get(`${API_URL}/api/leaves/pending?limit=5`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          setPendingLeavesHR(pendingRes.data || []);
        }
      } catch (err) {
        console.error('خطأ في جلب بيانات الإجازات:', err);
      }
    };

    if (!loading && userRole) {
      fetchLeaveData();
      const interval = setInterval(fetchLeaveData, 3000);
      return () => clearInterval(interval);
    }
  }, [loading, userRole]);

  const formattedTime = currentTime.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const getLeaveStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-600/30 text-yellow-300 border-yellow-500/50',
      approved: 'bg-green-600/30 text-green-300 border-green-500/50',
      rejected: 'bg-red-600/30 text-red-300 border-red-500/50',
    };
    const labels = {
      pending: 'معلق',
      approved: 'موافق عليه',
      rejected: 'مرفوض',
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-medium border ${
          styles[status] || 'bg-gray-600/30 text-gray-300 border-gray-500/50'
        }`}
      >
        {labels[status] || 'غير معروف'}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-gray-100">
      <Toaster position="top-center" />

      {/* Header Section */}
      <header className="bg-gradient-to-r from-indigo-950 to-purple-950 border-b border-indigo-800/50 py-8">
        <div className="container mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-3">لوحة التحكم</h1>
          <p className="text-xl text-indigo-300">{message}</p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-10 md:px-8">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-indigo-500"></div>
          </div>
        ) : (
          <>
            {/* الكروت الرئيسية */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              {/* الوقت الحالي */}
              <div className="bg-gradient-to-br from-blue-900 to-blue-950 p-6 rounded-3xl shadow-xl border border-blue-700/40 hover:border-blue-500/60 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">الوقت الحالي</h3>
                  <FiClock className="text-3xl text-blue-400" />
                </div>
                <div className="text-4xl font-bold text-center mb-2">{formattedTime}</div>
                <div className="text-center text-sm text-gray-400">
                  {currentTime.toLocaleDateString('ar-EG', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </div>
              </div>

              {/* حالة الحضور */}
              <div className="bg-gradient-to-br from-green-900 to-green-950 p-6 rounded-3xl shadow-xl border border-green-700/40 hover:border-green-500/60 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">حالة الحضور</h3>
                  <FiCheckCircle className="text-3xl text-green-400" />
                </div>
                <div className="text-2xl font-bold text-center text-green-300">غير مسجل بعد</div>
              </div>

              {/* الدور */}
              <div className="bg-gradient-to-br from-purple-900 to-purple-950 p-6 rounded-3xl shadow-xl border border-purple-700/40 hover:border-purple-500/60 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">الدور</h3>
                  <FiShield className="text-3xl text-purple-400" />
                </div>
                <div className="text-2xl font-bold text-center capitalize">{userRole || '—'}</div>
              </div>

              {/* عدد الطلبات المعلقة */}
              <div className="bg-gradient-to-br from-yellow-900 to-yellow-950 p-6 rounded-3xl shadow-xl border border-yellow-700/40 hover:border-yellow-500/60 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">طلبات معلقة</h3>
                  <FiAlertCircle className="text-3xl text-yellow-400" />
                </div>
                <div className="text-5xl font-bold text-center text-yellow-300">{leaveStats.pending || 0}</div>
                <div className="text-center text-sm mt-2">طلب إجازة تحت المراجعة</div>
              </div>
            </div>

            {/* أزرار إدارية سريعة + زر طلب إجازة بارز */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              {(userRole === 'admin' || userRole === 'hr') && (
                <>
                  <button
                    onClick={() => navigate('/create-employee')}
                    className="bg-gradient-to-br from-emerald-700 to-emerald-900 hover:from-emerald-600 hover:to-emerald-800 p-6 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-3 group"
                  >
                    <FiUserPlus className="text-4xl text-emerald-300 group-hover:scale-110 transition" />
                    <span className="text-xl font-semibold">إضافة موظف</span>
                  </button>

                  <button
                    onClick={() => navigate('/create-shift')}
                    className="bg-gradient-to-br from-teal-700 to-teal-900 hover:from-teal-600 hover:to-teal-800 p-6 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-3 group"
                  >
                    <FiCalendar className="text-4xl text-teal-300 group-hover:scale-110 transition" />
                    <span className="text-xl font-semibold">إنشاء شيفت</span>
                  </button>

                  <button
                    onClick={() => navigate('/manage-leaves')}
                    className="bg-gradient-to-br from-indigo-700 to-indigo-900 hover:from-indigo-600 hover:to-indigo-800 p-6 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-3 group"
                  >
                    <FiList className="text-4xl text-indigo-300 group-hover:scale-110 transition" />
                    <span className="text-xl font-semibold">إدارة الإجازات</span>
                  </button>
                </>
              )}

              {/* زر طلب إجازة - بارز للجميع */}
              <button
                onClick={() => navigate('/request-leave')}
                className="bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 p-6 rounded-3xl text-center transition-all shadow-2xl flex flex-col items-center justify-center gap-4 group col-span-1 md:col-span-2 lg:col-span-1"
              >
                <FiPlusCircle className="text-5xl text-white group-hover:rotate-90 transition" />
                <span className="text-2xl font-bold">طلب إجازة جديدة</span>
              </button>
            </div>

            {/* قسم أدوات إدارة النظام (منفصل) */}
            {(userRole === 'admin' || userRole === 'hr' || userRole === 'hrInsurance') && (
              <div className="mb-12">
                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                  <FiServer className="text-3xl text-indigo-400" />
                  أدوات إدارة النظام
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* كارت إدارة أجهزة البصمة */}
                  {userRole === 'admin' && (
                    <button
                      onClick={() => navigate('/manage-devices')}
                      className="bg-gradient-to-br from-indigo-800 to-indigo-950 hover:from-indigo-700 hover:to-indigo-900 p-8 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-4 group border border-indigo-500/40 hover:border-indigo-400/60"
                    >
                      <FiHardDrive className="text-5xl text-indigo-400 group-hover:scale-110 transition" />
                      <h3 className="text-xl font-semibold">إدارة أجهزة البصمة</h3>
                      <p className="text-sm text-gray-400">إضافة، تعديل، اختبار وسحب السجلات</p>
                    </button>
                  )}

                  {/* كارت إدارة التأمينات الطبية والاجتماعية */}
                  {(userRole === 'admin' || userRole === 'hrInsurance') && (
                    <button
                      onClick={() => navigate('/insurance')}
                      className="bg-gradient-to-br from-pink-800 to-rose-950 hover:from-pink-700 hover:to-rose-900 p-8 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-4 group border border-pink-500/40 hover:border-pink-400/60"
                    >
                      <FiHeart className="text-5xl text-pink-400 group-hover:scale-110 transition" />
                      <h3 className="text-xl font-semibold">إدارة التأمينات</h3>
                      <p className="text-sm text-gray-400">
                        الطبي والاجتماعي – متابعة الدفعات والشرائح
                      </p>
                    </button>
                  )}

                  {/* كارت سجلات الحضور الكاملة (مثال) */}
                  {userRole === 'admin' && (
                    <button
                      onClick={() => navigate('/attendance-logs')} // ← غيّر المسار إذا كان مختلف
                      className="bg-gradient-to-br from-cyan-800 to-cyan-950 hover:from-cyan-700 hover:to-cyan-900 p-8 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-4 group border border-cyan-500/40 hover:border-cyan-400/60"
                    >
                      <FiActivity className="text-5xl text-cyan-400 group-hover:scale-110 transition" />
                      <h3 className="text-xl font-semibold">سجلات الحضور الكاملة</h3>
                      <p className="text-sm text-gray-400">عرض جميع السجلات والتقارير</p>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* آخر طلبات الإجازة الخاصة بي */}
            <div className="bg-gray-800 rounded-2xl p-6 shadow-xl border border-gray-700 mb-10">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <FiCalendar className="text-3xl text-cyan-400" />
                  آخر طلبات إجازتي
                </h2>
                <button
                  onClick={() => navigate('/request-leave')}
                  className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-medium flex items-center gap-2 transition"
                >
                  <FiPlusCircle className="text-xl" />
                  طلب جديد
                </button>
              </div>

              {myRecentLeaves.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  لم تقم بتقديم أي طلب إجازة بعد
                </div>
              ) : (
                <div className="space-y-4">
                  {myRecentLeaves.map((leave) => (
                    <div
                      key={leave._id}
                      className="bg-gray-900 p-5 rounded-xl border border-gray-700 hover:border-cyan-500/50 transition"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-semibold text-lg">{leave.leaveType}</h4>
                          <p className="text-sm text-gray-400">
                            {new Date(leave.startDate).toLocaleDateString('ar-EG')} →{' '}
                            {new Date(leave.endDate).toLocaleDateString('ar-EG')}
                          </p>
                        </div>
                        {getLeaveStatusBadge(leave.status)}
                      </div>
                      <p className="text-sm">عدد الأيام: {leave.daysRequested}</p>
                      {leave.reason && (
                        <p className="mt-2 text-gray-300 text-sm italic">سبب: {leave.reason}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* الطلبات المعلقة – لـ HR/Admin فقط */}
            {['hr', 'admin'].includes(userRole) && (
              <div className="bg-gray-800 rounded-2xl p-6 shadow-xl border border-gray-700 mb-10">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold flex items-center gap-3">
                    <FiAlertCircle className="text-3xl text-yellow-400" />
                    طلبات إجازة معلقة ({leaveStats.pending})
                  </h2>
                  <button
                    onClick={() => navigate('/manage-leaves')}
                    className="px-6 py-3 bg-yellow-600 hover:bg-yellow-500 rounded-xl font-medium flex items-center gap-2 transition"
                  >
                    عرض الكل
                  </button>
                </div>

                {pendingLeavesHR.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    لا توجد طلبات معلقة حالياً
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingLeavesHR.map((leave) => (
                      <div
                        key={leave._id}
                        className="bg-gray-900 p-5 rounded-xl border border-gray-700 hover:border-yellow-500/50 transition"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-semibold text-lg">
                              {leave.employeeName} – {leave.employeeCode}
                            </h4>
                            <p className="text-sm text-gray-400">{leave.leaveType}</p>
                          </div>
                          {getLeaveStatusBadge(leave.status)}
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <span className="text-sm text-gray-300">
                            {new Date(leave.startDate).toLocaleDateString('ar-EG')} →{' '}
                            {new Date(leave.endDate).toLocaleDateString('ar-EG')}
                          </span>
                          <button
                            onClick={() => navigate('/manage-leaves')}
                            className="text-cyan-400 hover:text-cyan-300 font-medium text-sm flex items-center gap-1"
                          >
                            التفاصيل →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* سجلات الحضور الحية */}
            <div className="bg-gray-800 rounded-2xl p-6 shadow-xl border border-gray-700">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold flex items-center gap-3">
                  <FiActivity className="text-3xl text-green-400" />
                  سجلات الحضور الحية (آخر 10)
                </h2>
                <span className="text-sm text-gray-500">يتم التحديث كل 3 ثوانٍ</span>
              </div>

              {attendanceLogs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  لا توجد سجلات حضور حديثة...
                  <br />
                  جرب تسجيل حضور جديد من جهاز البصمة
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right min-w-[800px]">
                    <thead className="bg-gray-900">
                      <tr>
                        <th className="p-4">الكود</th>
                        <th className="p-4">الاسم</th>
                        <th className="p-4">التاريخ والوقت</th>
                        <th className="p-4">الجهاز</th>
                        <th className="p-4">الطريقة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceLogs.map((log, idx) => (
                        <tr key={idx} className="border-t border-gray-700 hover:bg-gray-750">
                          <td className="p-4">{log.employeeCode || '—'}</td>
                          <td className="p-4">{log.name || 'غير معروف'}</td>
                          <td className="p-4">
                            {log.timestamp
                              ? new Date(log.timestamp).toLocaleString('ar-EG')
                              : '—'}
                          </td>
                          <td className="p-4">{log.deviceSN || log.ip || '—'}</td>
                          <td className="p-4">
                            {log.verifyMode === 1
                              ? 'بصمة'
                              : log.verifyMode === 2
                              ? 'كارت'
                              : log.verifyMode === 3
                              ? 'رقم سري'
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <footer className="mt-16 text-center text-gray-500 text-sm border-t border-gray-800 pt-8">
              © {new Date().getFullYear()} نظام إدارة الحضور والانصراف — جميع الحقوق محفوظة
            </footer>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
