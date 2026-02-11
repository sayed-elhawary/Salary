import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { 
  FiPlus, 
  FiTrash2, 
  FiRefreshCw, 
  FiCheckCircle, 
  FiXCircle, 
  FiDownloadCloud 
} from 'react-icons/fi';

const ManageDevices = () => {
  const [devices, setDevices] = useState([]);
  const [form, setForm] = useState({ name: '', ip: '', port: 4370 });
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState({});
  const [pullLoading, setPullLoading] = useState({});     // جديد
  const [listLoading, setListLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  const fetchDevices = useCallback(async (silent = false) => {
    if (!silent) setListLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('يرجى تسجيل الدخول أولاً');
        return;
      }
      const res = await axios.get(`${API_URL}/api/devices`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDevices(res.data.data || res.data); // مرونة في حال تغير شكل الـ response
      setLastRefresh(new Date());
    } catch (err) {
      console.error('فشل جلب الأجهزة:', err);
      if (!silent) toast.error('تعذر جلب قائمة الأجهزة');
    } finally {
      if (!silent) setListLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchDevices();

    // Auto refresh كل 10 ثوانٍ (يمكن تعديل الفترة)
    const interval = setInterval(() => {
      fetchDevices(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchDevices]);

  const cleanIP = (ip) => {
    if (!ip) return '';
    return ip.trim().replace(/\s+/g, '').replace(/[^0-9.]/g, '');
  };

  const isValidIP = (ip) => {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
  };

  const handleAddDevice = async (e) => {
    e.preventDefault();
    const cleanedIP = cleanIP(form.ip);
    if (!cleanedIP) {
      toast.error('حقل الـ IP فارغ أو غير صالح');
      return;
    }
    if (!isValidIP(cleanedIP)) {
      toast.error('الـ IP غير صالح، اكتبه بشكل صحيح مثل: 192.168.1.201');
      return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_URL}/api/devices`,
        { ...form, ip: cleanedIP },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم إضافة الجهاز بنجاح');
      setForm({ name: '', ip: '', port: 4370 });
      fetchDevices();
    } catch (err) {
      console.error('خطأ في الإضافة:', err);
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء الإضافة');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async (device) => {
    setTestLoading(prev => ({ ...prev, [device._id]: true }));
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_URL}/api/devices/test`,
        {
          ip: cleanIP(device.ip),
          port: device.port,
          deviceId: device._id,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(res.data.message || 'تم الاتصال بنجاح!');
      fetchDevices();
    } catch (err) {
      const msg = err.response?.data?.message || 'فشل الاتصال بالجهاز';
      toast.error(msg);
      fetchDevices();
    } finally {
      setTestLoading(prev => ({ ...prev, [device._id]: false }));
    }
  };

  const handleManualPull = async (device) => {
    setPullLoading(prev => ({ ...prev, [device._id]: true }));
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(
        `${API_URL}/api/devices/pull/${device._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        toast.success(`تم سحب ${res.data.count || '?'} سجل بنجاح`);
      } else {
        toast.error(res.data.message || 'فشل سحب السجلات');
      }

      fetchDevices();
    } catch (err) {
      const msg = err.response?.data?.message || 'حدث خطأ أثناء سحب السجلات';
      toast.error(msg);
      console.error('Pull error:', err);
    } finally {
      setPullLoading(prev => ({ ...prev, [device._id]: false }));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الجهاز؟ سيتم حذف جميع البيانات المرتبطة به.')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/devices/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('تم حذف الجهاز بنجاح');
      fetchDevices();
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء الحذف');
    }
  };

  const getTimeAgo = (date) => {
    if (!date) return '—';
    const now = new Date();
    const diffMs = now - new Date(date);
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'الآن';
    if (diffMin < 60) return `منذ ${diffMin} د`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `منذ ${diffHr} س`;
    return new Date(date).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-950 text-gray-100 p-6">
      <Toaster position="top-center" toastOptions={{ duration: 4000 }} />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <h1 className="text-4xl font-bold">إدارة أجهزة البصمة</h1>
        <div className="mt-4 md:mt-0 text-sm text-gray-400">
          {lastRefresh && <>آخر تحديث: {getTimeAgo(lastRefresh)}</>}
        </div>
      </div>

      {/* نموذج الإضافة */}
      <div className="bg-gray-800 rounded-2xl p-8 mb-10 border border-gray-700 shadow-2xl">
        <h2 className="text-2xl font-semibold mb-6 flex items-center gap-3">
          <FiPlus className="text-emerald-400 w-8 h-8" />
          إضافة جهاز بصمة جديد
        </h2>
        <form onSubmit={handleAddDevice} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-gray-300 mb-2 font-medium">اسم الجهاز</label>
            <input
              type="text"
              placeholder="مثال: جهاز الفرع الرئيسي"
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className="w-full p-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition"
              required
            />
          </div>
          <div>
            <label className="block text-gray-300 mb-2 font-medium">IP الجهاز</label>
            <input
              type="text"
              placeholder="مثال: 192.168.1.201"
              value={form.ip}
              onChange={e => setForm({ ...form, ip: e.target.value })}
              className="w-full p-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition"
              required
            />
          </div>
          <div>
            <label className="block text-gray-300 mb-2 font-medium">المنفذ (Port)</label>
            <input
              type="number"
              placeholder="4370 (الافتراضي)"
              value={form.port}
              onChange={e => setForm({ ...form, port: Number(e.target.value) || 4370 })}
              className="w-full p-4 bg-gray-700 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition"
              min="1"
              max="65535"
            />
          </div>
          <div className="md:col-span-3 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => fetchDevices()}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-xl transition flex items-center gap-2"
            >
              <FiRefreshCw />
              تحديث القائمة
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-lg disabled:opacity-50 flex items-center gap-2 ${loading ? 'cursor-not-allowed' : ''}`}
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  جاري الإضافة...
                </>
              ) : (
                'إضافة الجهاز'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* قائمة الأجهزة */}
      <div className="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700 shadow-2xl">
        <div className="p-6 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-2xl font-semibold flex items-center gap-3">
            <FiRefreshCw className="w-6 h-6 text-cyan-400" />
            الأجهزة المسجلة
          </h2>
          {listLoading && (
            <div className="text-cyan-400 text-sm flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
              جاري التحديث...
            </div>
          )}
        </div>

        {devices.length === 0 ? (
          <div className="text-center py-20 text-gray-400 text-xl">
            لا توجد أجهزة مضافة بعد
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right min-w-max">
              <thead className="bg-gray-700">
                <tr>
                  <th className="p-5 font-semibold">الاسم</th>
                  <th className="p-5 font-semibold">الـ IP</th>
                  <th className="p-5 font-semibold">المنفذ</th>
                  <th className="p-5 font-semibold">الحالة</th>
                  <th className="p-5 font-semibold">آخر اتصال</th>
                  <th className="p-5 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {devices.map(device => (
                  <tr
                    key={device._id}
                    className="border-t border-gray-700 hover:bg-gray-700/50 transition-colors"
                  >
                    <td className="p-5 font-medium">{device.name}</td>
                    <td className="p-5 font-mono">{device.ip}</td>
                    <td className="p-5">{device.port}</td>
                    <td className="p-5">
                      <span
                        className={`px-4 py-1 rounded-full text-sm font-medium inline-block min-w-[110px] text-center ${
                          device.status === 'connected' ? 'bg-green-600/80 text-white' :
                          device.status === 'error' ? 'bg-red-600/80 text-white' :
                          'bg-yellow-600/80 text-white'
                        }`}
                      >
                        {device.status === 'connected' ? (
                          <> <FiCheckCircle className="inline mr-1" /> متصل </>
                        ) : device.status === 'error' ? (
                          <> <FiXCircle className="inline mr-1" /> خطأ </>
                        ) : (
                          'غير متصل'
                        )}
                      </span>
                    </td>
                    <td className="p-5 text-sm text-gray-300">
                      {device.lastConnected ? getTimeAgo(device.lastConnected) : '—'}
                    </td>
                    <td className="p-5 flex gap-3 justify-end flex-wrap">
                      <button
                        onClick={() => handleTestConnection(device)}
                        disabled={testLoading[device._id] || listLoading}
                        title="اختبار الاتصال"
                        className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all min-w-[100px] justify-center ${
                          testLoading[device._id] || listLoading
                            ? 'bg-gray-600 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
                        }`}
                      >
                        <FiRefreshCw className={testLoading[device._id] ? 'animate-spin' : ''} />
                        {testLoading[device._id] ? 'جاري الاختبار...' : 'اختبار'}
                      </button>

                      <button
                        onClick={() => handleManualPull(device)}
                        disabled={pullLoading[device._id] || listLoading}
                        title="سحب السجلات يدوياً"
                        className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-all min-w-[130px] justify-center ${
                          pullLoading[device._id] || listLoading
                            ? 'bg-gray-600 cursor-not-allowed'
                            : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800'
                        }`}
                      >
                        <FiDownloadCloud className={pullLoading[device._id] ? 'animate-pulse' : ''} />
                        {pullLoading[device._id] ? 'جاري السحب...' : 'سحب السجلات'}
                      </button>

                      <button
                        onClick={() => handleDelete(device._id)}
                        disabled={listLoading}
                        title="حذف الجهاز"
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all min-w-[90px] justify-center ${
                          listLoading
                            ? 'bg-gray-600 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-red-700 active:bg-red-800'
                        }`}
                      >
                        <FiTrash2 />
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageDevices;
