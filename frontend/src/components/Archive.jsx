import React, { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import axios from 'axios';
import { FiSearch, FiFileText, FiUser, FiUpload, FiTrash2, FiLogOut, FiDownload, FiPauseCircle } from 'react-icons/fi';
import Modal from 'react-modal';

Modal.setAppElement('#root');

const Archive = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [currentTab, setCurrentTab] = useState('active'); // 'active' or 'resigned'

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('غير مسجل الدخول');
        return;
      }
      const res = await axios.get(`${API_URL}/api/archive/employees`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEmployees(res.data);
    } catch (err) {
      console.error('Error fetching employees:', err);
      toast.error(err.response?.data?.message || 'فشل في جلب بيانات الموظفين');
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = employees
    .filter((emp) =>
      (currentTab === 'active' ? emp.isActive : !emp.isActive) &&
      (emp.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
       emp.employeeCode?.toLowerCase().includes(searchTerm.toLowerCase()))
    );

  const openDetailsModal = async (employeeId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/archive/employee/${employeeId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSelectedEmployee(res.data);
      setIsDetailsModalOpen(true);
    } catch (err) {
      toast.error('فشل في جلب تفاصيل الموظف');
    }
  };

  const openUploadModal = (employee) => {
    setSelectedEmployee(employee);
    setUploadFiles([]);
    setIsUploadModalOpen(true);
  };

  const handleUploadDocuments = async () => {
    if (uploadFiles.length === 0) {
      toast.error('يرجى اختيار ملف واحد على الأقل');
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();

      uploadFiles.forEach((file) => {
        formData.append('documents', file);
      });

      const res = await axios.post(
        `${API_URL}/api/archive/upload/${selectedEmployee._id}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      toast.success(`تم رفع ${uploadFiles.length} ملف بنجاح`);
      setIsUploadModalOpen(false);
      setUploadFiles([]);

      if (isDetailsModalOpen) {
        openDetailsModal(selectedEmployee._id);
      }
      fetchEmployees();
    } catch (err) {
      console.error('Upload error:', err);
      toast.error(err.response?.data?.message || 'فشل في رفع الملفات');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = (docPath) => {
    const fullUrl = `${API_URL}${docPath}`;
    const fileName = docPath.split('/').pop();

    const link = document.createElement('a');
    link.href = fullUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`جاري تحميل: ${fileName}`);
  };

  const handleResignation = async () => {
    if (!window.confirm('هل أنت متأكد من تسجيل استقالة هذا الموظف؟')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `${API_URL}/api/archive/resign/${selectedEmployee._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم تسجيل الاستقالة بنجاح');
      openDetailsModal(selectedEmployee._id);
      fetchEmployees();
    } catch (err) {
      toast.error('فشل في تسجيل الاستقالة');
      console.error(err);
    }
  };

  const handleSuspension = async () => {
    if (!window.confirm('هل أنت متأكد من تعليق هذا الموظف مؤقتًا؟')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `${API_URL}/api/archive/suspend/${selectedEmployee._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم تعليق الموظف مؤقتًا بنجاح');
      openDetailsModal(selectedEmployee._id);
      fetchEmployees();
    } catch (err) {
      toast.error('فشل في تعليق الموظف');
      console.error(err);
    }
  };

  const handleReactivate = async () => {
    if (!window.confirm('هل أنت متأكد من إعادة تفعيل هذا الموظف؟')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.patch(
        `${API_URL}/api/archive/reactivate/${selectedEmployee._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم إعادة تفعيل الموظف بنجاح');
      openDetailsModal(selectedEmployee._id);
      fetchEmployees();
    } catch (err) {
      toast.error('فشل في إعادة التفعيل');
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-950 to-black text-white py-8 px-4 sm:px-6 lg:px-8">
      <Toaster position="top-center" reverseOrder={false} />

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <FiFileText className="w-20 h-20 mx-auto text-cyan-500 mb-6" />
          <h1 className="text-5xl font-bold mb-4">الأرشيف والسجلات</h1>
          <p className="text-xl text-gray-300">إدارة وثائق ومستندات الموظفين</p>
        </div>

        {/* Tabs */}
        <div className="mb-8 flex justify-center gap-6">
          <button
            onClick={() => setCurrentTab('active')}
            className={`px-8 py-4 rounded-2xl text-lg font-bold transition-all ${
              currentTab === 'active'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/30'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            موظفون نشطون
          </button>
          <button
            onClick={() => setCurrentTab('resigned')}
            className={`px-8 py-4 rounded-2xl text-lg font-bold transition-all ${
              currentTab === 'resigned'
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-500/30'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            مستقلين / معلقين
          </button>
        </div>

        {/* Search */}
        <div className="mb-12">
          <div className="relative max-w-2xl mx-auto">
            <FiSearch className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 text-2xl" />
            <input
              type="text"
              placeholder="ابحث باسم الموظف أو الكود..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full py-5 pr-16 pl-8 bg-gray-800/70 border border-gray-700 rounded-2xl text-xl focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/40 transition-all outline-none shadow-lg text-white placeholder-gray-400"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-gray-800/60 backdrop-blur-lg rounded-3xl shadow-2xl border border-gray-700/60 overflow-hidden">
          {loading ? (
            <div className="p-20 text-center text-2xl text-white animate-pulse">
              جاري تحميل بيانات الموظفين...
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="p-20 text-center text-2xl text-gray-300">
              لا يوجد موظفون مطابقون للبحث في هذا التصنيف
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right min-w-max">
                <thead className="bg-gray-900/90">
                  <tr>
                    <th className="p-6 font-bold text-lg text-white">الكود</th>
                    <th className="p-6 font-bold text-lg text-white">الاسم</th>
                    <th className="p-6 font-bold text-lg text-white">الوظيفة</th>
                    <th className="p-6 font-bold text-lg text-white">القسم</th>
                    <th className="p-6 font-bold text-lg text-white">رقم الهاتف</th>
                    <th className="p-6 font-bold text-lg text-white">تاريخ التعيين</th>
                    <th className="p-6 font-bold text-lg text-white">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr
                      key={emp._id}
                      className={`border-t border-gray-700 hover:bg-gray-700/60 transition-colors ${
                        !emp.isActive ? 'opacity-75 bg-red-900/20' : ''
                      }`}
                    >
                      <td className="p-6 font-medium text-white">{emp.employeeCode}</td>
                      <td className="p-6 text-lg text-white">{emp.name}</td>
                      <td className="p-6 text-lg text-white">{emp.position || '—'}</td>
                      <td className="p-6 text-lg text-white">{emp.department || '—'}</td>
                      <td className="p-6 text-lg text-white">{emp.phoneNumber || '—'}</td>
                      <td className="p-6 text-lg text-white">
                        {emp.createdAt ? new Date(emp.createdAt).toLocaleDateString('ar-EG') : '—'}
                      </td>
                      <td className="p-6 flex items-center justify-end gap-6">
                        {emp.isActive ? (
                          <>
                            <button
                              onClick={() => openUploadModal(emp)}
                              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors text-lg font-medium"
                              title="إضافة وثائق"
                            >
                              <FiUpload className="w-6 h-6" />
                              <span>إضافة</span>
                            </button>
                            <button
                              onClick={() => openDetailsModal(emp._id)}
                              className="flex items-center gap-2 text-cyan-400 hover:text-cyan-300 transition-colors text-lg font-medium"
                              title="عرض التفاصيل"
                            >
                              <FiUser className="w-6 h-6" />
                              <span>تفاصيل</span>
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => openDetailsModal(emp._id)}
                            className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-lg font-medium"
                            title="عرض التفاصيل"
                          >
                            <FiUser className="w-6 h-6" />
                            <span>عرض</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* مودال رفع وثائق متعددة */}
      <Modal
        isOpen={isUploadModalOpen}
        onRequestClose={() => setIsUploadModalOpen(false)}
        className="bg-gray-900 rounded-3xl p-10 max-w-2xl mx-auto mt-20 outline-none border border-gray-700 shadow-2xl"
        overlayClassName="fixed inset-0 bg-black/80 flex items-center justify-center z-50"
      >
        <h2 className="text-3xl font-bold mb-8 text-center text-white">
          رفع وثائق جديدة
          <br />
          <span className="text-2xl text-cyan-400 mt-2 block">
            {selectedEmployee?.name} - {selectedEmployee?.employeeCode}
          </span>
        </h2>

        <div className="mb-10">
          <label className="block text-white text-xl mb-4 font-medium">
            اختر الملفات (يمكنك رفع أكثر من ملف - صور، PDF، Word، Excel...)
          </label>
          <input
            type="file"
            multiple
            onChange={(e) => setUploadFiles(Array.from(e.target.files))}
            className="w-full p-5 bg-gray-800 border-2 border-dashed border-gray-600 rounded-2xl text-white text-lg
                       file:mr-6 file:py-3 file:px-8 file:rounded-xl file:border-0 file:text-lg
                       file:font-bold file:bg-cyan-700 file:text-white hover:file:bg-cyan-600
                       cursor-pointer transition-all"
            accept="*/*"
          />
          {uploadFiles.length > 0 && (
            <div className="mt-4 text-cyan-400 text-lg">
              تم اختيار {uploadFiles.length} ملف
              <ul className="mt-2 text-sm text-white">
                {uploadFiles.map((f, i) => (
                  <li key={i}>• {f.name} ({(f.size / 1024 / 1024).toFixed(2)} MB)</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-6">
          <button
            onClick={() => setIsUploadModalOpen(false)}
            className="px-10 py-4 bg-gray-700 hover:bg-gray-600 rounded-2xl text-lg transition text-white"
          >
            إلغاء
          </button>
          <button
            onClick={handleUploadDocuments}
            disabled={uploading || uploadFiles.length === 0}
            className="px-10 py-4 bg-cyan-700 hover:bg-cyan-600 rounded-2xl text-lg font-bold transition disabled:opacity-50 flex items-center gap-3 text-white"
          >
            {uploading ? 'جاري الرفع...' : (
              <>
                <FiUpload className="w-6 h-6" />
                رفع الملفات
              </>
            )}
          </button>
        </div>
      </Modal>

      {/* مودال التفاصيل */}
      <Modal
        isOpen={isDetailsModalOpen}
        onRequestClose={() => setIsDetailsModalOpen(false)}
        className="bg-gray-900 rounded-3xl p-10 max-w-5xl mx-auto mt-16 outline-none border border-gray-700 shadow-2xl max-h-[92vh] overflow-y-auto"
        overlayClassName="fixed inset-0 bg-black/80 flex items-center justify-center z-50"
      >
        {selectedEmployee && (
          <>
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-4xl font-bold text-white">
                {selectedEmployee.name}
                <span className="text-2xl text-cyan-400 block mt-2">
                  {selectedEmployee.employeeCode} • {selectedEmployee.position || '—'}
                </span>
              </h2>

              <div className="flex gap-4">
                {selectedEmployee.isActive ? (
                  <>
                    <button
                      onClick={() => handleResignation()}
                      className="flex items-center gap-3 px-8 py-4 bg-red-600/80 hover:bg-red-700 rounded-2xl text-white text-lg font-bold transition"
                    >
                      <FiLogOut className="w-6 h-6" />
                      تسجيل استقالة
                    </button>
                    <button
                      onClick={() => handleSuspension()}
                      className="flex items-center gap-3 px-8 py-4 bg-orange-600/80 hover:bg-orange-700 rounded-2xl text-white text-lg font-bold transition"
                    >
                      <FiPauseCircle className="w-6 h-6" />
                      تعليق مؤقت
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleReactivate()}
                    className="flex items-center gap-3 px-8 py-4 bg-green-600/80 hover:bg-green-700 rounded-2xl text-white text-lg font-bold transition"
                  >
                    <FiUser className="w-6 h-6" />
                    إعادة تفعيل
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              <div className="bg-gray-800/60 p-6 rounded-2xl">
                <p className="text-gray-300 mb-2">الكود</p>
                <p className="text-2xl font-bold text-white">{selectedEmployee.employeeCode}</p>
              </div>
              <div className="bg-gray-800/60 p-6 rounded-2xl">
                <p className="text-gray-300 mb-2">الوظيفة</p>
                <p className="text-2xl font-bold text-white">{selectedEmployee.position || '—'}</p>
              </div>
              <div className="bg-gray-800/60 p-6 rounded-2xl">
                <p className="text-gray-300 mb-2">القسم</p>
                <p className="text-2xl font-bold text-white">{selectedEmployee.department || '—'}</p>
              </div>
            </div>

            {/* الوثائق */}
            <div className="mt-12">
              <h3 className="text-3xl font-bold mb-8 flex items-center gap-4 text-white">
                <FiFileText className="text-cyan-400 w-10 h-10" />
                الوثائق والمستندات
              </h3>

              {selectedEmployee.documents?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {selectedEmployee.documents.map((doc, index) => {
                    const fileName = doc.split('/').pop();
                    const isImage = doc.toLowerCase().match(/\.(jpg|jpeg|png|gif|webp)$/i);

                    return (
                      <div
                        key={index}
                        className="bg-gray-800 rounded-2xl overflow-hidden border border-gray-700 shadow-lg hover:shadow-cyan-500/30 transition-all group"
                      >
                        {isImage ? (
                          <img
                            src={`${API_URL}${doc}`}
                            alt={fileName}
                            className="w-full h-56 object-cover"
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/400x300?text=غير+متوفر';
                            }}
                          />
                        ) : (
                          <div className="w-full h-56 bg-gray-700 flex items-center justify-center text-6xl text-gray-400 group-hover:text-cyan-400 transition">
                            <FiFileText />
                          </div>
                        )}
                        <div className="p-5">
                          <p className="text-white font-medium truncate mb-2">
                            {fileName}
                          </p>
                          <div className="flex items-center justify-between">
                            <p className="text-sm text-gray-300">
                              {isImage ? 'صورة' :
                               doc.endsWith('.pdf') ? 'PDF' :
                               doc.match(/\.(doc|docx)$/) ? 'Word' :
                               doc.match(/\.(xls|xlsx)$/) ? 'Excel' :
                               doc.match(/\.(ppt|pptx)$/) ? 'PowerPoint' : 'ملف'}
                            </p>
                            <button
                              onClick={() => handleDownload(doc)}
                              className="text-cyan-400 hover:text-cyan-300 transition p-2 rounded-full hover:bg-gray-700"
                              title="تحميل الملف"
                            >
                              <FiDownload className="w-5 h-5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16 text-white text-2xl bg-gray-800/50 rounded-2xl border border-gray-700">
                  لا توجد وثائق مرفوعة لهذا الموظف حتى الآن
                </div>
              )}
            </div>

            <div className="mt-12 flex justify-end gap-6">
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-12 py-5 bg-gray-700 hover:bg-gray-600 rounded-2xl text-xl transition text-white"
              >
                إغلاق
              </button>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default Archive;
