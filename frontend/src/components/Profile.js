import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast, Toaster } from 'react-hot-toast';
import { FiUser, FiLock, FiSave, FiEdit, FiX, FiLoader, FiCamera } from 'react-icons/fi';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Profile = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // بيانات تغيير كلمة المرور
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // لمعاينة الصورة الجديدة (blob)
  const [profilePreview, setProfilePreview] = useState(null);

  // الملف المختار للرفع
  const [selectedFile, setSelectedFile] = useState(null);

  // Timestamp قوي لكسر الكاش (يتم تحديثه بعد كل حفظ)
  const [imageVersion, setImageVersion] = useState(Date.now());

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('No token found');

      const res = await axios.get(`${API_URL}/api/auth/users/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setUser(res.data);
      setProfilePreview(null);
      setSelectedFile(null);
      setImageVersion(Date.now()); // تحديث النسخة عند تحميل البيانات
    } catch (err) {
      toast.error('فشل في جلب بيانات الملف الشخصي');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return toast.error('كلمة المرور الجديدة وتأكيدها غير متطابقين');
    }
    if (passwordData.newPassword.length < 6) {
      return toast.error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_URL}/api/auth/profile`,
        { password: passwordData.newPassword, currentPassword: passwordData.currentPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('تم تغيير كلمة المرور بنجاح');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء التغيير');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      return toast.error('يرجى اختيار صورة فقط');
    }
    if (file.size > 5 * 1024 * 1024) {
      return toast.error('حجم الصورة يجب ألا يتجاوز 5 ميجا');
    }

    const previewUrl = URL.createObjectURL(file);
    setProfilePreview(previewUrl);
    setSelectedFile(file);
  };

  const handleSaveProfile = async () => {
    if (!selectedFile) {
      toast.error('يرجى اختيار صورة جديدة أولاً');
      return;
    }

    setSaving(true);
    try {
      const token = localStorage.getItem('token');
      const formPayload = new FormData();
      formPayload.append('profilePicture', selectedFile);

      const res = await axios.put(`${API_URL}/api/auth/profile`, formPayload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });

      toast.success('تم تحديث الصورة بنجاح');

      // تحديث البيانات
      setUser(res.data);

      // تحديث الـ version لكسر الكاش بشكل قوي
      const newVersion = Date.now();
      setImageVersion(newVersion);

      // تنظيف
      setProfilePreview(null);
      setSelectedFile(null);
      setIsEditing(false);

      // Preload الصورة الجديدة لضمان تحميلها فورًا
      const fullImageUrl = `${API_URL}${res.data.profilePicture}?v=${newVersion}`;
      const img = new Image();
      img.src = fullImageUrl;

    } catch (err) {
      toast.error(err.response?.data?.message || 'حدث خطأ أثناء الحفظ');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setProfilePreview(null);
    setSelectedFile(null);
    setIsEditing(false);
  };

  // رابط الصورة مع كسر كاش قوي جدًا
  const displayedPicture = isEditing && profilePreview
    ? profilePreview
    : user?.profilePicture
      ? `${API_URL}${user.profilePicture}?v=${imageVersion}&t=${Date.now()}`
      : null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <FiLoader className="w-12 h-12 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!user) {
    return <div className="text-center py-20 text-xl text-red-400">حدث خطأ في جلب البيانات</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-950 text-gray-100 py-10 px-4">
      <Toaster position="top-center" />

      <div className="max-w-5xl mx-auto">
        {/* Header + الصورة */}
        <div className="text-center mb-12 relative">
          <div className="relative inline-block group">
            <div className="w-40 h-40 mx-auto bg-indigo-600 rounded-full overflow-hidden border-4 border-indigo-400 shadow-2xl">
              {displayedPicture ? (
                <img
                  key={imageVersion} // مفتاح قوي لإجبار React على إعادة التحميل
                  src={displayedPicture}
                  alt="صورة الملف الشخصي"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '';
                  }}
                />
              ) : (
                user.name?.split(' ').map((n) => n[0]).join('').slice(0, 2) || '?'
              )}
            </div>

            {isEditing && (
              <label className="absolute bottom-4 right-4 bg-indigo-600 hover:bg-indigo-700 p-3 rounded-full cursor-pointer shadow-lg">
                <FiCamera size={24} />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
              </label>
            )}
          </div>

          <h1 className="text-4xl font-bold mt-4">{user.name}</h1>
          <p className="text-indigo-400 text-xl">
            {user.employeeCode} • {user.role === 'admin' ? 'أدمن' : user.role === 'hr' ? 'HR' : 'موظف'}
          </p>
        </div>

        {/* زر التعديل */}
        <div className="flex justify-end mb-8">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold ${
              isEditing ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'
            } text-white transition`}
          >
            {isEditing ? <FiX size={20} /> : <FiEdit size={20} />}
            {isEditing ? 'إلغاء' : 'تعديل الصورة فقط'}
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* البيانات الشخصية - عرض فقط */}
          <div className="bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-700">
            <h2 className="text-2xl font-bold mb-6 text-indigo-400 flex items-center gap-3">
              <FiUser className="w-7 h-7" /> البيانات الشخصية
            </h2>

            <div className="space-y-5 text-lg">
              <div><span className="text-gray-400">الاسم:</span> {user.name || 'غير محدد'}</div>
              <div><span className="text-gray-400">كود الموظف:</span> {user.employeeCode}</div>
              <div><span className="text-gray-400">رقم الهاتف:</span> {user.phoneNumber || 'غير محدد'}</div>
              <div><span className="text-gray-400">رقم الطوارئ:</span> {user.emergencyPhone || 'غير محدد'}</div>
              <div><span className="text-gray-400">عنوان البطاقة:</span> {user.nationalIdAddress || 'غير محدد'}</div>
              <div><span className="text-gray-400">محل الإقامة:</span> {user.residenceAddress || 'غير محدد'}</div>
              <div><span className="text-gray-400">القسم:</span> {user.department || 'غير محدد'}</div>
              <div><span className="text-gray-400">الوظيفة:</span> {user.position || 'غير محدد'}</div>
            </div>

            {/* أزرار الحفظ والإلغاء للصورة فقط */}
            {isEditing && (
              <div className="mt-8 flex gap-4">
                <button
                  onClick={cancelEdit}
                  className="flex-1 py-3 bg-gray-700 hover:bg-gray-600 rounded-xl font-medium transition"
                >
                  إلغاء
                </button>

                <button
                  onClick={handleSaveProfile}
                  disabled={saving || !selectedFile}
                  className={`flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-xl font-medium transition flex items-center justify-center gap-2 ${
                    (saving || !selectedFile) ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {saving ? <FiLoader className="animate-spin" /> : <FiSave />}
                  {saving ? 'جاري الحفظ...' : 'حفظ الصورة'}
                </button>
              </div>
            )}
          </div>

          {/* البيانات المالية */}
          <div className="bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-700">
            <h2 className="text-2xl font-bold mb-6 text-emerald-400 flex items-center gap-3">
              <span className="text-3xl">💰</span> البيانات المالية
            </h2>
            <div className="space-y-5 text-lg">
              <div><span className="text-gray-400">الراتب الأساسي:</span> {user.basicSalary?.toLocaleString() || 0} ج.م</div>
              <div><span className="text-gray-400">إجمالي الراتب:</span> {user.totalSalary?.toLocaleString() || 0} ج.م</div>
              <div><span className="text-gray-400">الحافز الأساسي:</span> {user.basicIncentive?.toLocaleString() || 0} ج.م</div>
              <div><span className="text-gray-400">نسبة الحافز:</span> {user.incentivePercentage || 0}%</div>
              <div><span className="text-gray-400">التأمين الطبي:</span> {user.medicalInsurance?.toLocaleString() || 0} ج.م</div>
              <div><span className="text-gray-400">التأمين الاجتماعي:</span> {user.socialInsurance?.toLocaleString() || 0} ج.م</div>
            </div>
            <p className="text-sm text-gray-500 mt-8 italic">
              * لا يمكن تعديل البيانات المالية من هنا
            </p>
          </div>
        </div>

        {/* قسم تغيير كلمة المرور */}
        <div className="mt-12 bg-gray-800/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-700">
          <h2 className="text-2xl font-bold mb-6 text-yellow-400 flex items-center gap-3">
            <FiLock className="w-7 h-7" /> تغيير كلمة المرور
          </h2>

          <form onSubmit={handleChangePassword} className="space-y-6 max-w-lg mx-auto">
            <div>
              <label className="block text-gray-300 mb-2">كلمة المرور الحالية</label>
              <input
                type="password"
                name="currentPassword"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">كلمة المرور الجديدة</label>
              <input
                type="password"
                name="newPassword"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-gray-300 mb-2">تأكيد كلمة المرور</label>
              <input
                type="password"
                name="confirmPassword"
                value={passwordData.confirmPassword}
                onChange={handlePasswordChange}
                className="w-full py-3 px-4 bg-gray-700 border border-gray-600 rounded-xl"
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-4 bg-yellow-600 hover:bg-yellow-700 rounded-xl text-lg font-bold flex items-center justify-center gap-3"
            >
              {saving ? <FiLoader className="animate-spin" /> : <FiSave />}
              {saving ? 'جاري الحفظ...' : 'حفظ كلمة المرور الجديدة'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;
