import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';

const AttendanceLive = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          toast.error('يرجى تسجيل الدخول أولاً');
          return;
        }

        setLoading(true);
        const res = await axios.get('/api/attendance/latest?limit=20', {
          headers: { Authorization: `Bearer ${token}` },
        });

        setLogs(res.data || []);
      } catch (err) {
        console.error('خطأ في جلب السجلات الحية:', err);
        toast.error('تعذر جلب سجلات الحضور');
      } finally {
        setLoading(false);
      }
    };

    fetchLatest();
    const interval = setInterval(fetchLatest, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 min-h-screen bg-gray-900 text-gray-100">
      <h2 className="text-3xl font-bold mb-6 text-center md:text-left flex items-center justify-center gap-3">
        <FiClock className="w-8 h-8 text-cyan-400" />
        سجلات الحضور الحية (Live)
      </h2>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500"></div>
          <span className="ml-4 text-lg">جاري التحميل...</span>
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-20 text-gray-400 text-xl">
          لا توجد سجلات حضور بعد...
        </div>
      ) : (
        <div className="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-right min-w-max">
              <thead className="bg-gray-700">
                <tr>
                  <th className="p-4 font-semibold">الكود</th>
                  <th className="p-4 font-semibold">الاسم</th>
                  <th className="p-4 font-semibold">الوقت</th>
                  <th className="p-4 font-semibold">الجهاز</th>
                  <th className="p-4 font-semibold">نوع التسجيل</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, index) => (
                  <tr
                    key={log._id || index}
                    className="border-t border-gray-700 hover:bg-gray-700 transition-colors"
                  >
                    <td className="p-4 font-medium">{log.employeeCode || '—'}</td>
                    <td className="p-4">{log.name || 'غير معروف'}</td>
                    <td className="p-4">
                      {log.timestamp
                        ? new Date(log.timestamp).toLocaleString('ar-EG', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })
                        : '—'}
                    </td>
                    <td className="p-4">{log.deviceSN || '—'}</td>
                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          log.verifyMode === 1
                            ? 'bg-green-600 text-white'
                            : log.verifyMode === 2
                            ? 'bg-blue-600 text-white'
                            : 'bg-yellow-600 text-white'
                        }`}
                      >
                        {log.verifyMode === 1
                          ? 'بصمة'
                          : log.verifyMode === 2
                          ? 'كارت'
                          : 'رقم سري'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceLive;
