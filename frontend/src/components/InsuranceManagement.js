// frontend/src/components/InsuranceManagement.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const InsuranceManagement = () => {
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('medical'); // 'medical' or 'social'

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/insurance/employees`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEmployees(res.data);
      setFilteredEmployees(res.data);
      toast.success('تم جلب بيانات الموظفين بنجاح');
    } catch (err) {
      console.error('خطأ في جلب بيانات التأمينات:', err);
      toast.error(err.response?.data?.message || 'فشل في جلب بيانات الموظفين');
    } finally {
      setLoading(false);
    }
  };

  // بحث فوري
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredEmployees(employees);
      return;
    }

    const term = searchTerm.toLowerCase();
    const filtered = employees.filter(
      (emp) =>
        emp.employeeCode.toLowerCase().includes(term) ||
        emp.name.toLowerCase().includes(term) ||
        (emp.phoneNumber && emp.phoneNumber.includes(term))
    );
    setFilteredEmployees(filtered);
  }, [searchTerm, employees]);

  const handleSaveInsurance = async (employeeId, field, value) => {
    if (isNaN(value) || value < 0) {
      toast.error('القيمة يجب أن تكون رقمًا موجبًا');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_URL}/api/insurance/update/${employeeId}`,
        { [field]: Number(value) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم حفظ قيمة التأمين بنجاح');
      fetchEmployees(); // تحديث البيانات
    } catch (err) {
      toast.error(err.response?.data?.message || 'فشل في حفظ التأمين');
    }
  };

  const handleSaveStatus = async (employeeId, isActive) => {
    try {
      const token = localStorage.getItem('token');
      // إذا تم اختيار "مستقيل" → نحدث isActive = false + resignedAt
      const payload = isActive
        ? { isActive: true, resignedAt: null }
        : { isActive: false, resignedAt: new Date().toISOString() };

      await axios.put(
        `${API_URL}/api/insurance/update/${employeeId}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم تحديث حالة الموظف');
      fetchEmployees();
    } catch (err) {
      toast.error('فشل في تحديث الحالة');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <Toaster position="top-center" />

      <div className="flex flex-col md:flex-row justify-between items-center mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-white mb-4 md:mb-0">
          إدارة التأمينات
        </h1>

        <div className="relative w-full md:w-64">
          <input
            type="text"
            placeholder="ابحث بالكود أو الاسم أو التليفون..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-700 mb-8">
        <button
          onClick={() => setActiveTab('medical')}
          className={`flex-1 py-4 font-medium text-center transition-all ${
            activeTab === 'medical'
              ? 'border-b-4 border-indigo-500 text-indigo-400'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          التأمين الطبي
        </button>
        <button
          onClick={() => setActiveTab('social')}
          className={`flex-1 py-4 font-medium text-center transition-all ${
            activeTab === 'social'
              ? 'border-b-4 border-indigo-500 text-indigo-400'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          التأمين الاجتماعي
        </button>
      </div>

      <div className="bg-gray-800 rounded-xl overflow-hidden shadow-2xl border border-gray-700">
        <table className="w-full text-right">
          <thead className="bg-gray-900">
            <tr>
              <th className="p-4 font-semibold">كود الموظف</th>
              <th className="p-4 font-semibold">الاسم</th>
              <th className="p-4 font-semibold">رقم التليفون</th>
              <th className="p-4 font-semibold">
                {activeTab === 'medical' ? 'المبلغ المدفوع (طبي)' : 'المبلغ المدفوع (اجتماعي)'}
              </th>
              <th className="p-4 font-semibold">قيمة الشريحة</th>
              <th className="p-4 font-semibold">الحالة</th>
              <th className="p-4 font-semibold">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-8 text-center text-gray-400">
                  لا توجد بيانات متاحة {searchTerm && '(جرب تغيير كلمة البحث)'}
                </td>
              </tr>
            ) : (
              filteredEmployees.map((emp) => (
                <tr
                  key={emp._id}
                  className="border-t border-gray-700 hover:bg-gray-750 transition-colors"
                >
                  <td className="p-4">{emp.employeeCode}</td>
                  <td className="p-4 font-medium">{emp.name}</td>
                  <td className="p-4">{emp.phoneNumber || 'غير محدد'}</td>

                  {/* المبلغ المدفوع */}
                  <td className="p-4">
                    <input
                      type="number"
                      defaultValue={
                        activeTab === 'medical' ? emp.medicalInsurance : emp.socialInsurance
                      }
                      min="0"
                      step="1"
                      className="w-32 bg-gray-700 border border-gray-600 rounded px-3 py-2 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="0.00"
                    />
                  </td>

                  {/* قيمة الشريحة (حاليًا حقل إدخال فقط - يمكن ربطه لاحقًا) */}
                  <td className="p-4">
                    <input
                      type="number"
                      placeholder="0.00"
                      className="w-32 bg-gray-700 border border-gray-600 rounded px-3 py-2 text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </td>

                  {/* الحالة */}
                  <td className="p-4">
                    <select
                      defaultValue={emp.status === 'مستمر' ? 'مستمر' : 'مستقيل'}
                      onChange={(e) =>
                        handleSaveStatus(emp._id, e.target.value === 'مستمر')
                      }
                      className="bg-gray-700 border border-gray-600 rounded px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="مستمر">مستمر</option>
                      <option value="مستقيل">مستقيل</option>
                    </select>
                  </td>

                  {/* زر الحفظ */}
                  <td className="p-4 text-center">
                    <button
                      onClick={() => {
                        const input = document.querySelector(
                          `input[data-id="${emp._id}-${activeTab}"]`
                        );
                        if (input) {
                          handleSaveInsurance(
                            emp._id,
                            activeTab === 'medical' ? 'medicalInsurance' : 'socialInsurance',
                            input.value
                          );
                        }
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-all shadow-md"
                    >
                      حفظ
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 text-right text-sm text-gray-500">
        عدد الموظفين المعروضين: {filteredEmployees.length} من إجمالي {employees.length}
      </div>
    </div>
  );
};

export default InsuranceManagement;
