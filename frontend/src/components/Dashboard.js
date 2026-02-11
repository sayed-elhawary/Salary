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
  FiHardDrive,          // لإدارة الأجهزة
  FiActivity,           // لسجلات الحضور الكاملة (اختياري)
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
      axios.get(`${API_URL}/api/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(res => setMessage(res.data.message || 'مرحباً بك'))
        .catch(err => {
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
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });

  const getLeaveStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-600/30 text-yellow-300 border-yellow-500/50',
      approved: 'bg-green-600/30 text-green-300 border-green-500/50',
      rejected: 'bg-red-600/30 text-red-300 border-red-500/50',
    };
    const labels = { pending: 'معلق', approved: 'موافق عليه', rejected: 'مرفوض' };
    return (
      <span className={`px-4 py-1.5 rounded-full text-sm font-medium border ${styles[status] || 'bg-gray-700 text-gray-300'}`}>
        {labels[status] || 'غير معروف'}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-gray-100 flex flex-col">
      <Toaster position="top-center" />
      <main className="flex-grow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-5xl font-extrabold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
              لوحة التحكم
            </h1>
            <p className="text-xl text-gray-400 mt-3">{message}</p>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-96">
              <div className="animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-cyan-500"></div>
            </div>
          ) : (
            <div className="space-y-12">
              {/* الكروت الرئيسية */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* الوقت الحالي */}
                <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-6 rounded-3xl border border-gray-700 shadow-xl hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-center gap-4 mb-4">
                    <FiCalendar className="text-4xl text-cyan-400" />
                    <h3 className="text-xl font-bold text-cyan-300">الوقت الحالي</h3>
                  </div>
                  <p className="text-5xl font-mono font-bold text-center text-white tracking-widest">
                    {formattedTime}
                  </p>
                  <p className="text-center text-gray-400 mt-3 text-lg">
                    {currentTime.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                </div>

                {/* حالة الحضور */}
                <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-6 rounded-3xl border border-gray-700 shadow-xl hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-center gap-4 mb-4">
                    <FiCheckCircle className="text-4xl text-emerald-400" />
                    <h3 className="text-xl font-bold text-emerald-300">حالة الحضور</h3>
                  </div>
                  <p className="text-3xl font-bold text-center mt-8 text-emerald-400">
                    غير مسجل بعد
                  </p>
                </div>

                {/* الدور */}
                <div className="bg-gradient-to-br from-gray-800 to-gray-900 p-6 rounded-3xl border border-gray-700 shadow-xl hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-center gap-4 mb-4">
                    <FiShield className="text-4xl text-violet-400" />
                    <h3 className="text-xl font-bold text-violet-300">الدور</h3>
                  </div>
                  <p className="text-4xl font-bold text-center mt-8 capitalize text-violet-400">
                    {userRole || '—'}
                  </p>
                </div>

                {/* عدد الطلبات المعلقة */}
                <div className="bg-gradient-to-br from-amber-600/20 to-amber-900/20 p-6 rounded-3xl border-2 border-amber-500/50 shadow-2xl hover:shadow-amber-500/30 transition-all duration-300 relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 text-9xl opacity-10 text-amber-400">
                    <FiAlertCircle />
                  </div>
                  <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-4">
                      <FiAlertCircle className="text-5xl text-amber-400 animate-pulse" />
                      <h3 className="text-2xl font-bold text-amber-300">طلبات معلقة</h3>
                    </div>
                    <p className="text-7xl font-extrabold text-center text-amber-400 mt-4">
                      {leaveStats.pending || 0}
                    </p>
                    <p className="text-center text-amber-200 mt-2 text-lg font-medium">
                      طلب إجازة تحت المراجعة
                    </p>
                  </div>
                </div>
              </div>

              {/* أزرار إدارية سريعة + زر طلب إجازة بارز */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {(userRole === 'admin' || userRole === 'hr') && (
                  <>
                    <button
                      onClick={() => navigate('/create-employee')}
                      className="bg-gradient-to-br from-emerald-700 to-emerald-900 hover:from-emerald-600 hover:to-emerald-800 p-6 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-3 group"
                    >
                      <FiUserPlus className="text-5xl text-emerald-300 group-hover:scale-110 transition-transform" />
                      <span className="text-xl font-bold">إضافة موظف</span>
                    </button>
                    <button
                      onClick={() => navigate('/create-shift')}
                      className="bg-gradient-to-br from-teal-700 to-teal-900 hover:from-teal-600 hover:to-teal-800 p-6 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-3 group"
                    >
                      <FiClock className="text-5xl text-teal-300 group-hover:scale-110 transition-transform" />
                      <span className="text-xl font-bold">إنشاء شيفت</span>
                    </button>
                    <button
                      onClick={() => navigate('/manage-leaves')}
                      className="bg-gradient-to-br from-indigo-700 to-indigo-900 hover:from-indigo-600 hover:to-indigo-800 p-6 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-3 group"
                    >
                      <FiFileText className="text-5xl text-indigo-300 group-hover:scale-110 transition-transform" />
                      <span className="text-xl font-bold">إدارة الإجازات</span>
                    </button>
                  </>
                )}

                {/* زر طلب إجازة - بارز للجميع */}
                <button
                  onClick={() => navigate('/request-leave')}
                  className="bg-gradient-to-r from-cyan-600 to-blue-700 hover:from-cyan-500 hover:to-blue-600 p-6 rounded-3xl text-center transition-all shadow-2xl flex flex-col items-center justify-center gap-4 group col-span-1 md:col-span-4 lg:col-span-1"
                >
                  <FiPlusCircle className="text-6xl text-white group-hover:rotate-90 transition-transform duration-300" />
                  <span className="text-2xl font-bold text-white">طلب إجازة جديدة</span>
                  <FiArrowRight className="text-2xl text-white opacity-70 group-hover:opacity-100 group-hover:translate-x-2 transition-all" />
                </button>
              </div>

              {/* قسم جديد: أدوات إدارة النظام (منفصل) */}
              {(userRole === 'admin' || userRole === 'hr') && (
                <div className="bg-gray-800/40 rounded-3xl border border-gray-700 shadow-2xl overflow-hidden p-6">
                  <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-cyan-400">
                    <FiServer className="text-3xl" />
                    أدوات إدارة النظام
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* كارت إدارة أجهزة البصمة */}
                    <button
                      onClick={() => navigate('/manage-devices')}
                      className="bg-gradient-to-br from-indigo-800 to-indigo-950 hover:from-indigo-700 hover:to-indigo-900 p-8 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-4 group border border-indigo-500/40 hover:border-indigo-400/60"
                    >
                      <FiHardDrive className="text-6xl text-indigo-300 group-hover:scale-110 transition-transform" />
                      <span className="text-2xl font-bold">إدارة أجهزة البصمة</span>
                      <p className="text-sm text-indigo-200 opacity-80">إضافة، تعديل، اختبار وسحب السجلات</p>
                    </button>

                    {/* كارت إضافية (مثال: سجلات الحضور الكاملة) */}
                    <button
                      onClick={() => navigate('/attendance-logs')} // غير المسار حسب صفحتك
                      className="bg-gradient-to-br from-cyan-800 to-cyan-950 hover:from-cyan-700 hover:to-cyan-900 p-8 rounded-3xl text-center transition-all shadow-lg flex flex-col items-center gap-4 group border border-cyan-500/40 hover:border-cyan-400/60"
                    >
                      <FiActivity className="text-6xl text-cyan-300 group-hover:scale-110 transition-transform" />
                      <span className="text-2xl font-bold">سجلات الحضور الكاملة</span>
                      <p className="text-sm text-cyan-200 opacity-80">عرض جميع السجلات والتقارير</p>
                    </button>

                    {/* يمكنك إضافة كروت أخرى هنا مستقبلاً */}
                  </div>
                </div>
              )}

              {/* آخر طلبات الإجازة الخاصة بي */}
              <div className="bg-gray-800/60 rounded-3xl border border-gray-700 shadow-2xl overflow-hidden">
                <div className="p-6 border-b border-gray-700 flex items-center justify-between bg-gradient-to-r from-gray-900/80 to-transparent">
                  <h2 className="text-2xl font-bold flex items-center gap-3">
                    <FiCalendar className="text-cyan-400 text-3xl" />
                    آخر طلبات إجازتي
                  </h2>
                  <button
                    onClick={() => navigate('/request-leave')}
                    className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 rounded-xl font-medium flex items-center gap-2 transition"
                  >
                    طلب جديد <FiPlusCircle />
                  </button>
                </div>
                {myRecentLeaves.length === 0 ? (
                  <div className="p-12 text-center text-gray-400 text-lg">
                    لم تقم بتقديم أي طلب إجازة بعد
                  </div>
                ) : (
                  <div className="divide-y divide-gray-700">
                    {myRecentLeaves.map((leave) => (
                      <div
                        key={leave._id}
                        className="p-6 hover:bg-gray-700/40 transition flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-bold text-lg">{leave.leaveType}</span>
                            {getLeaveStatusBadge(leave.status)}
                          </div>
                          <p className="text-gray-300">
                            {new Date(leave.startDate).toLocaleDateString('ar-EG')} → {new Date(leave.endDate).toLocaleDateString('ar-EG')}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            عدد الأيام: <span className="font-semibold text-white">{leave.daysRequested}</span>
                          </p>
                        </div>
                        {leave.reason && (
                          <p className="text-gray-400 text-sm max-w-md line-clamp-2">
                            {leave.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* الطلبات المعلقة – لـ HR/Admin فقط */}
              {['hr', 'admin'].includes(userRole) && (
                <div className="bg-gray-800/60 rounded-3xl border border-gray-700 shadow-2xl overflow-hidden">
                  <div className="p-6 border-b border-gray-700 flex items-center justify-between bg-gradient-to-r from-amber-900/30 to-transparent">
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                      <FiAlertCircle className="text-yellow-400 text-3xl animate-pulse" />
                      طلبات إجازة معلقة ({leaveStats.pending})
                    </h2>
                    <button
                      onClick={() => navigate('/manage-leaves')}
                      className="px-6 py-3 bg-yellow-600 hover:bg-yellow-500 rounded-xl font-medium flex items-center gap-2 transition"
                    >
                      عرض الكل <FiArrowRight />
                    </button>
                  </div>
                  {pendingLeavesHR.length === 0 ? (
                    <div className="p-12 text-center text-gray-400 text-lg">
                      لا توجد طلبات معلقة حالياً
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-700">
                      {pendingLeavesHR.map((leave) => (
                        <div
                          key={leave._id}
                          className="p-6 hover:bg-gray-700/40 transition flex justify-between items-center"
                        >
                          <div>
                            <p className="font-bold text-lg">
                              {leave.employeeName} – {leave.employeeCode}
                            </p>
                            <p className="text-gray-300 mt-1">{leave.leaveType}</p>
                          </div>
                          <div className="flex items-center gap-6">
                            {getLeaveStatusBadge(leave.status)}
                            <button
                              onClick={() => navigate('/manage-leaves')}
                              className="text-cyan-400 hover:text-cyan-300 font-medium"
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
              <div className="bg-gray-800/60 rounded-3xl border border-gray-700 shadow-2xl overflow-hidden">
                <div className="p-6 border-b border-gray-700 bg-gradient-to-r from-gray-900/80 to-transparent">
                  <h2 className="text-3xl font-bold flex items-center gap-3">
                    <FiList className="text-cyan-400 text-4xl" />
                    سجلات الحضور الحية (آخر 10)
                  </h2>
                  <p className="text-gray-400 mt-2">يتم التحديث كل 3 ثوانٍ</p>
                </div>
                {attendanceLogs.length === 0 ? (
                  <div className="p-16 text-center text-gray-400 text-xl flex flex-col items-center gap-4">
                    <FiAlertCircle className="text-6xl text-yellow-500" />
                    <p>لا توجد سجلات حضور حديثة...</p>
                    <p className="text-sm">جرب تسجيل حضور جديد من جهاز البصمة</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right">
                      <thead className="bg-gray-900/80">
                        <tr>
                          <th className="p-5 font-semibold">الكود</th>
                          <th className="p-5 font-semibold">الاسم</th>
                          <th className="p-5 font-semibold">التاريخ والوقت</th>
                          <th className="p-5 font-semibold">الجهاز</th>
                          <th className="p-5 font-semibold">الطريقة</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceLogs.map((log, idx) => (
                          <tr
                            key={log._id || idx}
                            className="border-t border-gray-700 hover:bg-gray-700/60 transition-colors"
                          >
                            <td className="p-5 font-medium">{log.employeeCode || '—'}</td>
                            <td className="p-5">{log.name || 'غير معروف'}</td>
                            <td className="p-5">
                              {log.timestamp ? new Date(log.timestamp).toLocaleString('ar-EG') : '—'}
                            </td>
                            <td className="p-5">{log.deviceSN || log.ip || '—'}</td>
                            <td className="p-5">
                              <span
                                className={`px-4 py-1.5 rounded-full text-sm font-medium ${
                                  log.verifyMode === 1 ? 'bg-green-700 text-white' :
                                  log.verifyMode === 2 ? 'bg-blue-700 text-white' :
                                  'bg-amber-700 text-white'
                                }`}
                              >
                                {log.verifyMode === 1 ? 'بصمة' :
                                 log.verifyMode === 2 ? 'كارت' :
                                 log.verifyMode === 3 ? 'رقم سري' : '—'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <footer className="bg-black/80 border-t border-gray-800 py-6 text-center text-gray-500 text-sm">
        <p>© {new Date().getFullYear()} نظام إدارة الحضور والانصراف — جميع الحقوق محفوظة</p>
      </footer>
    </div>
  );
};

export default Dashboard;
