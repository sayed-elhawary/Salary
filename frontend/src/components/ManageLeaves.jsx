import React, { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import axios from 'axios';
import {
  FiCheckCircle,
  FiXCircle,
  FiAlertCircle,
  FiMessageSquare,
  FiUser,
  FiCalendar,
  FiFileText,
  FiSearch,
  FiClock,
} from 'react-icons/fi';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const ManageLeaves = () => {
  const [allRequests, setAllRequests] = useState([]); // كل الطلبات (معلقة + موافق + مرفوض)
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending'); // pending, approved, rejected
  const [comment, setComment] = useState({});
  const [processing, setProcessing] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAllLeaves();
  }, []);

  const fetchAllLeaves = async () => {
    try {
      const token = localStorage.getItem('token');
      // جلب الطلبات المعلقة
      const pendingRes = await axios.get(`${API_URL}/api/leaves/pending`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // جلب الطلبات الموافق عليها والمرفوضة (نستخدم endpoint جديد أو نعدل موجود)
      // هنا نفترض أنك أضفت endpoint /api/leaves/approved و /api/leaves/rejected
      // لو ما عندكش، ممكن نجيب كل الطلبات ثم نفلترها محليًا
      const allRes = await axios.get(`${API_URL}/api/leaves/all`, { // ← افتراضي endpoint جديد
        headers: { Authorization: `Bearer ${token}` },
      });

      setAllRequests(allRes.data || pendingRes.data || []);
    } catch (err) {
      console.error('Error fetching leaves:', err);
      toast.error('فشل في جلب طلبات الإجازات');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (id, action) => {
    if (processing[id]) return;

    if (action === 'reject' && !comment[id]?.trim()) {
      return toast.error('يرجى كتابة سبب الرفض');
    }

    setProcessing((prev) => ({ ...prev, [id]: true }));

    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `${API_URL}/api/leaves/${id}/${action}`,
        { comment: comment[id] || '' },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(action === 'approve' ? 'تمت الموافقة بنجاح' : 'تم الرفض بنجاح');
      fetchAllLeaves(); // إعادة جلب الكل بعد التعديل
      setComment((prev) => ({ ...prev, [id]: '' }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء الإجراء');
    } finally {
      setProcessing((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleCommentChange = (id, value) => {
    setComment((prev) => ({ ...prev, [id]: value }));
  };

  // فلترة حسب التبويب والبحث
  const getFilteredRequests = () => {
    let filtered = allRequests;

    // فلتر حسب التبويب
    if (activeTab === 'pending') {
      filtered = filtered.filter((r) => r.status === 'pending');
    } else if (activeTab === 'approved') {
      filtered = filtered.filter((r) => r.status === 'approved');
    } else if (activeTab === 'rejected') {
      filtered = filtered.filter((r) => r.status === 'rejected');
    }

    // بحث
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (req) =>
          req.employeeName?.toLowerCase().includes(term) ||
          req.employeeCode?.toLowerCase().includes(term) ||
          req.leaveType?.toLowerCase().includes(term) ||
          req.reason?.toLowerCase().includes(term)
      );
    }

    return filtered;
  };

  const filteredRequests = getFilteredRequests();

  const stats = {
    pending: allRequests.filter((r) => r.status === 'pending').length,
    approved: allRequests.filter((r) => r.status === 'approved').length,
    rejected: allRequests.filter((r) => r.status === 'rejected').length,
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-2xl text-gray-400">
        جاري تحميل طلبات الإجازات...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-black text-white py-10 px-4">
      <Toaster position="top-center" />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <FiFileText className="mx-auto text-7xl text-cyan-500 mb-6 animate-pulse" />
          <h1 className="text-5xl font-extrabold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            إدارة طلبات الإجازات
          </h1>
          <p className="text-xl text-gray-400 mt-3">مراجعة ومتابعة جميع طلبات الموظفين</p>
        </div>

        {/* إحصائيات الكروت */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-gradient-to-br from-yellow-600/20 to-yellow-900/20 border border-yellow-500/40 rounded-3xl p-8 shadow-xl hover:shadow-yellow-500/30 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <FiAlertCircle className="text-5xl text-yellow-400 mb-4" />
                <p className="text-3xl font-bold text-yellow-300">{stats.pending}</p>
                <p className="text-yellow-200 mt-2">طلبات معلقة</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-600/20 to-green-900/20 border border-green-500/40 rounded-3xl p-8 shadow-xl hover:shadow-green-500/30 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <FiCheckCircle className="text-5xl text-green-400 mb-4" />
                <p className="text-3xl font-bold text-green-300">{stats.approved}</p>
                <p className="text-green-200 mt-2">موافق عليها</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-600/20 to-red-900/20 border border-red-500/40 rounded-3xl p-8 shadow-xl hover:shadow-red-500/30 transition-all">
            <div className="flex items-center justify-between">
              <div>
                <FiXCircle className="text-5xl text-red-400 mb-4" />
                <p className="text-3xl font-bold text-red-300">{stats.rejected}</p>
                <p className="text-red-200 mt-2">مرفوضة</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap justify-center gap-4 mb-10">
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-8 py-4 rounded-2xl text-lg font-bold transition-all ${
              activeTab === 'pending'
                ? 'bg-yellow-600 text-white shadow-lg shadow-yellow-500/30'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            معلقة ({stats.pending})
          </button>

          <button
            onClick={() => setActiveTab('approved')}
            className={`px-8 py-4 rounded-2xl text-lg font-bold transition-all ${
              activeTab === 'approved'
                ? 'bg-green-600 text-white shadow-lg shadow-green-500/30'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            موافق عليها ({stats.approved})
          </button>

          <button
            onClick={() => setActiveTab('rejected')}
            className={`px-8 py-4 rounded-2xl text-lg font-bold transition-all ${
              activeTab === 'rejected'
                ? 'bg-red-600 text-white shadow-lg shadow-red-500/30'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            مرفوضة ({stats.rejected})
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-2xl mx-auto mb-12">
          <FiSearch className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 text-2xl" />
          <input
            type="text"
            placeholder="ابحث بالاسم أو الكود أو نوع الإجازة..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full py-5 pr-16 pl-8 bg-gray-800 border border-gray-700 rounded-2xl text-lg focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30 outline-none"
          />
        </div>

        {/* Content */}
        {filteredRequests.length === 0 ? (
          <div className="text-center py-20 bg-gray-800/50 rounded-3xl border border-gray-700">
            <FiAlertCircle className="mx-auto text-7xl text-gray-500 mb-6" />
            <p className="text-3xl text-gray-400 font-medium">
              لا توجد طلبات {activeTab === 'pending' ? 'معلقة' : activeTab === 'approved' ? 'موافق عليها' : 'مرفوضة'} حالياً
            </p>
          </div>
        ) : (
          <div className="grid gap-8">
            {filteredRequests.map((req) => (
              <div
                key={req._id}
                className="bg-gray-800/80 border border-gray-700 rounded-3xl p-8 hover:border-cyan-500/50 transition-all duration-300 shadow-2xl"
              >
                <div className="flex flex-col lg:flex-row justify-between gap-10">
                  {/* معلومات الطلب */}
                  <div className="flex-1">
                    <div className="flex items-center gap-5 mb-6">
                      <div className="w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center">
                        <FiUser className="text-3xl text-cyan-400" />
                      </div>
                      <div>
                        <h3 className="text-3xl font-bold text-white">{req.employeeName}</h3>
                        <p className="text-cyan-400 font-medium text-lg mt-1">{req.employeeCode}</p>
                      </div>
                      <div className="ml-auto">
                        {req.status === 'pending' && (
                          <span className="px-6 py-3 bg-yellow-600/30 text-yellow-300 rounded-full font-bold text-lg">
                            معلق
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="px-6 py-3 bg-green-600/30 text-green-300 rounded-full font-bold text-lg">
                            موافق عليه
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span className="px-6 py-3 bg-red-600/30 text-red-300 rounded-full font-bold text-lg">
                            مرفوض
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                      <div className="bg-gray-900/50 p-5 rounded-2xl">
                        <p className="text-gray-400 text-sm mb-1">نوع الإجازة</p>
                        <p className="text-xl font-semibold">{req.leaveType}</p>
                      </div>
                      <div className="bg-gray-900/50 p-5 rounded-2xl">
                        <p className="text-gray-400 text-sm mb-1">من - إلى</p>
                        <p className="text-xl font-semibold">
                          {new Date(req.startDate).toLocaleDateString('ar-EG')} → {new Date(req.endDate).toLocaleDateString('ar-EG')}
                        </p>
                      </div>
                      <div className="bg-gray-900/50 p-5 rounded-2xl">
                        <p className="text-gray-400 text-sm mb-1">عدد الأيام</p>
                        <p className="text-2xl font-bold text-cyan-400">{req.daysRequested}</p>
                      </div>
                    </div>

                    {req.reason && (
                      <div className="mb-8">
                        <p className="text-gray-400 text-sm mb-2">سبب الطلب</p>
                        <p className="bg-gray-900/70 p-6 rounded-2xl text-gray-200 leading-relaxed">
                          {req.reason}
                        </p>
                      </div>
                    )}

                    {req.attachment && (
                      <a
                        href={`${API_URL}${req.attachment}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-cyan-400 hover:text-cyan-300 font-medium"
                      >
                        <FiFileText /> عرض المرفق
                      </a>
                    )}
                  </div>

                  {/* إجراءات (تظهر فقط للطلبات المعلقة) */}
                  {req.status === 'pending' && (
                    <div className="lg:w-96 bg-gray-900/60 rounded-3xl p-6 border border-gray-700">
                      <h4 className="text-xl font-bold mb-4 flex items-center gap-3">
                        <FiMessageSquare className="text-cyan-400" />
                        إجراء الطلب
                      </h4>

                      <label className="block text-gray-300 mb-3 font-medium">ملاحظات HR (مطلوب عند الرفض)</label>
                      <textarea
                        value={comment[req._id] || ''}
                        onChange={(e) => handleCommentChange(req._id, e.target.value)}
                        rows={4}
                        className="w-full p-4 bg-gray-800 border border-gray-600 rounded-2xl focus:border-cyan-500 resize-none mb-6"
                        placeholder="اكتب تعليقك أو سبب الرفض هنا..."
                      />

                      <div className="flex gap-4">
                        <button
                          onClick={() => handleAction(req._id, 'approve')}
                          disabled={processing[req._id]}
                          className="flex-1 py-4 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500 hover:to-green-600 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 shadow-lg"
                        >
                          <FiCheckCircle className="w-6 h-6" />
                          موافقة
                        </button>

                        <button
                          onClick={() => handleAction(req._id, 'reject')}
                          disabled={processing[req._id]}
                          className="flex-1 py-4 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-3 disabled:opacity-50 shadow-lg"
                        >
                          <FiXCircle className="w-6 h-6" />
                          رفض
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageLeaves;
