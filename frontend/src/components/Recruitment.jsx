import React, { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import axios from 'axios';
import { FiUsers, FiUserPlus, FiFileText } from 'react-icons/fi';

const Recruitment = () => {
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchApplicants();
  }, []);

  const fetchApplicants = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/recruitment/applicants`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setApplicants(res.data);
    } catch (err) {
      toast.error('فشل في جلب بيانات المتقدمين');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-950 text-gray-100 py-8 px-4">
      <Toaster position="top-center" />
      
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <FiUsers className="w-16 h-16 mx-auto text-cyan-400 mb-4" />
          <h1 className="text-4xl font-bold">إدارة التوظيف والأرشيف</h1>
          <p className="text-gray-400 mt-2">متاح للأدمن و الأرشيف فقط</p>
        </div>

        {/* إحصائيات سريعة */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400">إجمالي المتقدمين</p>
                <p className="text-3xl font-bold text-cyan-400">{applicants.length}</p>
              </div>
              <FiFileText className="w-10 h-10 text-cyan-500 opacity-50" />
            </div>
          </div>
          
          <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400">قيد المراجعة</p>
                <p className="text-3xl font-bold text-yellow-400">12</p>
              </div>
              <FiUserPlus className="w-10 h-10 text-yellow-500 opacity-50" />
            </div>
          </div>
          
          <div className="bg-gray-800 rounded-2xl p-6 border border-gray-700 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400">تم التوظيف</p>
                <p className="text-3xl font-bold text-emerald-400">8</p>
              </div>
              <FiUsers className="w-10 h-10 text-emerald-500 opacity-50" />
            </div>
          </div>
        </div>

        {/* جدول المتقدمين (مثال) */}
        <div className="bg-gray-800 rounded-3xl shadow-2xl overflow-hidden border border-gray-700">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-2xl font-bold text-cyan-400">قائمة المتقدمين</h2>
          </div>
          
          {loading ? (
            <div className="p-12 text-center text-gray-400">جاري التحميل...</div>
          ) : applicants.length === 0 ? (
            <div className="p-12 text-center text-gray-400">لا يوجد متقدمين حالياً</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead className="bg-gray-900">
                  <tr>
                    <th className="p-4">الاسم</th>
                    <th className="p-4">الوظيفة المطلوبة</th>
                    <th className="p-4">رقم الهاتف</th>
                    <th className="p-4">تاريخ التقديم</th>
                    <th className="p-4">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {applicants.map((app) => (
                    <tr key={app._id} className="border-t border-gray-700 hover:bg-gray-700 transition-colors">
                      <td className="p-4">{app.name}</td>
                      <td className="p-4">{app.position}</td>
                      <td className="p-4">{app.phone}</td>
                      <td className="p-4">{new Date(app.createdAt).toLocaleDateString('ar-EG')}</td>
                      <td className="p-4">
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          app.status === 'مقبول' ? 'bg-emerald-900 text-emerald-300' :
                          app.status === 'مرفوض' ? 'bg-red-900 text-red-300' :
                          'bg-yellow-900 text-yellow-300'
                        }`}>
                          {app.status || 'قيد المراجعة'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* زر إضافة متقدم جديد (مثال) */}
        <div className="mt-8 text-center">
          <button className="bg-cyan-600 hover:bg-cyan-700 px-8 py-4 rounded-2xl text-lg font-bold transition-all flex items-center gap-3 mx-auto">
            <FiUserPlus className="w-6 h-6" />
            إضافة متقدم جديد
          </button>
        </div>
      </div>
    </div>
  );
};

export default Recruitment;
