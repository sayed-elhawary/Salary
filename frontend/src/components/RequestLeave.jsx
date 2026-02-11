import React, { useState } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import axios from 'axios';
import { FiCalendar, FiFileText, FiSend } from 'react-icons/fi';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const RequestLeave = () => {
  const [form, setForm] = useState({
    leaveType: 'سنوية',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    setAttachment(e.target.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate) {
      return toast.error('يرجى اختيار تاريخ البداية والنهاية');
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('leaveType', form.leaveType);
      formData.append('startDate', form.startDate);
      formData.append('endDate', form.endDate);
      formData.append('reason', form.reason);
      if (attachment) formData.append('attachment', attachment);

      await axios.post(`${API_URL}/api/leaves`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      toast.success('تم إرسال طلب الإجازة بنجاح');
      setForm({ leaveType: 'سنوية', startDate: '', endDate: '', reason: '' });
      setAttachment(null);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء الإرسال');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <Toaster position="top-center" />
      <div className="text-center mb-10">
        <FiCalendar className="mx-auto text-6xl text-cyan-500 mb-4" />
        <h1 className="text-4xl font-bold text-white">طلب إجازة</h1>
        <p className="text-gray-400 mt-2">قم بتعبئة البيانات التالية</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-gray-800/60 p-8 rounded-2xl border border-gray-700 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-gray-300 mb-2 font-medium">نوع الإجازة</label>
            <select
              name="leaveType"
              value={form.leaveType}
              onChange={handleChange}
              className="w-full p-4 bg-gray-900 border border-gray-700 rounded-xl text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30"
            >
              <option value="سنوية">سنوية</option>
              <option value="مرضي">مرضي</option>
              <option value="عارضة">عارضة</option>
              <option value="وضع">وضع</option>
              <option value="أمومة">أمومة</option>
              <option value="أخرى">أخرى</option>
            </select>
          </div>

          <div>
            <label className="block text-gray-300 mb-2 font-medium">تاريخ البداية</label>
            <input
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={handleChange}
              className="w-full p-4 bg-gray-900 border border-gray-700 rounded-xl text-white focus:border-cyan-500"
              required
            />
          </div>

          <div>
            <label className="block text-gray-300 mb-2 font-medium">تاريخ النهاية</label>
            <input
              type="date"
              name="endDate"
              value={form.endDate}
              onChange={handleChange}
              className="w-full p-4 bg-gray-900 border border-gray-700 rounded-xl text-white focus:border-cyan-500"
              required
            />
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-gray-300 mb-2 font-medium">السبب / الملاحظات</label>
          <textarea
            name="reason"
            value={form.reason}
            onChange={handleChange}
            rows={4}
            className="w-full p-4 bg-gray-900 border border-gray-700 rounded-xl text-white focus:border-cyan-500 resize-none"
            placeholder="اكتب سبب الإجازة بالتفصيل..."
          />
        </div>

        <div className="mb-8">
          <label className="block text-gray-300 mb-2 font-medium">مرفق (اختياري - تقرير طبي، إلخ)</label>
          <input
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileChange}
            className="w-full p-4 bg-gray-800 border-2 border-dashed border-gray-600 rounded-xl text-white cursor-pointer file:mr-4 file:py-2 file:px-6 file:rounded-lg file:bg-cyan-700 file:text-white hover:file:bg-cyan-600"
          />
          {attachment && (
            <p className="mt-2 text-cyan-400">تم اختيار: {attachment.name}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-lg rounded-xl transition flex items-center justify-center gap-3 disabled:opacity-50"
        >
          <FiSend className="w-6 h-6" />
          {loading ? 'جاري الإرسال...' : 'إرسال الطلب'}
        </button>
      </form>
    </div>
  );
};

export default RequestLeave;
