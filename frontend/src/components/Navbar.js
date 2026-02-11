import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FiLogOut,
  FiMenu,
  FiX,
  FiHome,
  FiUserPlus,
  FiUsers,
  FiClock,
  FiUser,
  FiFileText,          // ← أيقونة جديدة للأرشيف
} from 'react-icons/fi';
import { jwtDecode } from 'jwt-decode';

// تعريف API_URL هنا عشان يشتغل في الـ Navbar
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [userData, setUserData] = useState({ role: null, name: '', profilePicture: null });
  const navigate = useNavigate();

  // جلب بيانات المستخدم من التوكن + صورة الملف الشخصي
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        // جلب بيانات الملف الشخصي من الـ API (users/me)
        const fetchUser = async () => {
          try {
            const res = await fetch(`${API_URL}/api/auth/users/me`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });
            if (res.ok) {
              const data = await res.json();
              setUserData({
                role: decoded.role,
                name: data.name || 'مستخدم',
                profilePicture: data.profilePicture || null,
              });
            } else {
              setUserData({
                role: decoded.role,
                name: decoded.name || 'مستخدم',
                profilePicture: null,
              });
            }
          } catch (err) {
            console.error('خطأ في جلب بيانات المستخدم:', err);
            setUserData({
              role: decoded.role,
              name: decoded.name || 'مستخدم',
              profilePicture: null,
            });
          }
        };
        fetchUser();
      } catch (err) {
        console.error('خطأ في فك التوكن:', err);
      }
    }
  }, []);

  const handleLogout = () => {
    toast.success('تم تسجيل الخروج بنجاح');
    localStorage.removeItem('token');
    setTimeout(() => navigate('/'), 800);
  };

  const handleLinkClick = () => {
    setIsOpen(false);
  };

  const handleLogoutAndClose = () => {
    handleLogout();
    setIsOpen(false);
  };

  // استخراج الحرف الأول أو الأحرف الأولى للـ avatar لو مفيش صورة
  const getInitials = (str) => {
    if (!str.trim()) return '?';
    const words = str.trim().split(/\s+/);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return words[0].slice(0, 2).toUpperCase();
  };

  return (
    <nav className="bg-gradient-to-r from-gray-900 to-gray-950 text-gray-100 shadow-lg sticky top-0 z-50 border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo / Brand - صورة الملف الشخصي هي الرابط لـ /profile */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => { navigate('/profile'); handleLinkClick(); }}
              className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shadow-md border-2 border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-transform hover:scale-105"
              title="الملف الشخصي"
            >
              {userData.profilePicture ? (
                <img
                  src={`${API_URL}${userData.profilePicture}`}
                  alt="صورة الملف الشخصي"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = ''; // لو الصورة فشلت، هيظهر الـ initials
                  }}
                />
              ) : (
                <span className="text-white font-bold text-xl bg-indigo-600 w-full h-full flex items-center justify-center">
                  {getInitials(userData.name)}
                </span>
              )}
            </button>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold">نظام الحضور</h1>
            </div>
            <div className="sm:hidden">
              <h1 className="text-lg font-bold">الحضور</h1>
            </div>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6">
            <button
              onClick={() => { navigate('/dashboard'); handleLinkClick(); }}
              className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-300"
            >
              <FiHome className="w-5 h-5" />
              <span>الداش بورد</span>
            </button>

            {(userData.role === 'admin' || userData.role === 'hr') && (
              <button
                onClick={() => { navigate('/create-shift'); handleLinkClick(); }}
                className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-300"
              >
                <FiClock className="w-5 h-5" />
                <span>الشيفتات</span>
              </button>
            )}

            {(userData.role === 'admin' || userData.role === 'hr') && (
              <button
                onClick={() => { navigate('/create-employee'); handleLinkClick(); }}
                className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-300"
              >
                <FiUsers className="w-5 h-5" />
                <span>الموظفين</span>
              </button>
            )}

            {userData.role === 'admin' && (
              <button
                onClick={() => { navigate('/register-hr'); handleLinkClick(); }}
                className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-300"
              >
                <FiUserPlus className="w-5 h-5" />
                <span>إنشاء HR</span>
              </button>
            )}

            {/* رابط الأرشيف - يظهر للأدمن والأرشيف فقط */}
            {(userData.role === 'admin' || userData.role === 'archive') && (
              <button
                onClick={() => { navigate('/archive'); handleLinkClick(); }}
                className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-300"
              >
                <FiFileText className="w-5 h-5" />
                <span>الأرشيف</span>
              </button>
            )}

            {/* زر تسجيل الخروج */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white rounded-lg transition-all duration-300 shadow-md"
            >
              <FiLogOut className="w-5 h-5" />
              <span>تسجيل الخروج</span>
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-300 hover:text-white hover:bg-gray-800 focus:outline-none transition-transform duration-300"
              aria-label="Toggle menu"
            >
              {isOpen ? (
                <FiX className="h-7 w-7 transform transition-transform duration-300 rotate-90" />
              ) : (
                <FiMenu className="h-7 w-7 transform transition-transform duration-300" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-500 ease-in-out ${
          isOpen ? 'max-h-screen opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-4 py-5 space-y-3 bg-gradient-to-b from-gray-900 to-gray-950 border-t border-gray-800">
          <button
            onClick={() => { navigate('/dashboard'); handleLinkClick(); }}
            className="flex items-center gap-3 w-full px-5 py-4 text-base font-medium text-gray-200 hover:bg-gray-800 rounded-xl transition-colors duration-300"
          >
            <FiHome className="w-6 h-6" />
            <span>الداش بورد</span>
          </button>

          {(userData.role === 'admin' || userData.role === 'hr') && (
            <button
              onClick={() => { navigate('/create-shift'); handleLinkClick(); }}
              className="flex items-center gap-3 w-full px-5 py-4 text-base font-medium text-gray-200 hover:bg-gray-800 rounded-xl transition-colors duration-300"
            >
              <FiClock className="w-6 h-6" />
              <span>إدارة الشيفتات</span>
            </button>
          )}

          {(userData.role === 'admin' || userData.role === 'hr') && (
            <button
              onClick={() => { navigate('/create-employee'); handleLinkClick(); }}
              className="flex items-center gap-3 w-full px-5 py-4 text-base font-medium text-gray-200 hover:bg-gray-800 rounded-xl transition-colors duration-300"
            >
              <FiUsers className="w-6 h-6" />
              <span>إدارة الموظفين</span>
            </button>
          )}

          {userData.role === 'admin' && (
            <button
              onClick={() => { navigate('/register-hr'); handleLinkClick(); }}
              className="flex items-center gap-3 w-full px-5 py-4 text-base font-medium text-gray-200 hover:bg-gray-800 rounded-xl transition-colors duration-300"
            >
              <FiUserPlus className="w-6 h-6" />
              <span>إنشاء حساب HR</span>
            </button>
          )}

          {/* رابط الأرشيف في القائمة الموبايل - للأدمن والأرشيف فقط */}
          {(userData.role === 'admin' || userData.role === 'archive') && (
            <button
              onClick={() => { navigate('/archive'); handleLinkClick(); }}
              className="flex items-center gap-3 w-full px-5 py-4 text-base font-medium text-gray-200 hover:bg-gray-800 rounded-xl transition-colors duration-300"
            >
              <FiFileText className="w-6 h-6" />
              <span>الأرشيف</span>
            </button>
          )}

          <button
            onClick={handleLogoutAndClose}
            className="flex items-center gap-3 w-full px-5 py-4 text-base font-medium text-red-300 hover:bg-gray-800 rounded-xl transition-colors duration-300"
          >
            <FiLogOut className="w-6 h-6" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
