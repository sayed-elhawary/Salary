import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

// Components
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import RegisterHR from './components/RegisterHR';
import CreateShift from './components/CreateShift';
import CreateEmployee from './components/CreateEmployee';
import AttendanceLive from './components/AttendanceLive';
import ManageDevices from './components/ManageDevices';
import Profile from './components/Profile';
import Archive from './components/Archive';
import RequestLeave from './components/RequestLeave';     // ← جديد
import ManageLeaves from './components/ManageLeaves';     // ← جديد
import Navbar from './components/Navbar';

// Protected Route – مع تسجيل أخطاء للتشخيص
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    console.log('[ProtectedRoute] لا يوجد توكن → إعادة توجيه إلى /');
    return <Navigate to="/" replace />;
  }
  try {
    const decoded = jwtDecode(token);
    if (decoded.exp * 1000 < Date.now()) {
      console.log('[ProtectedRoute] التوكن منتهي → حذف وإعادة توجيه');
      localStorage.removeItem('token');
      return <Navigate to="/" replace />;
    }
    console.log('[ProtectedRoute] توكن صالح – ID:', decoded.id, 'Role:', decoded.role);
    return children;
  } catch (err) {
    console.error('[ProtectedRoute] خطأ في فك التوكن:', err.message);
    localStorage.removeItem('token');
    return <Navigate to="/" replace />;
  }
};

// Admin Only
const AdminRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    if (decoded.role !== 'admin') {
      console.log('[AdminRoute] ليس أدمن');
      return <Navigate to="/dashboard" replace />;
    }
    return children;
  } catch (err) {
    console.error('[AdminRoute] خطأ:', err);
    return <Navigate to="/" replace />;
  }
};

// Admin or HR
const AdminOrHRRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    if (decoded.role !== 'admin' && decoded.role !== 'hr') {
      console.log('[AdminOrHRRoute] ليس أدمن ولا HR');
      return <Navigate to="/dashboard" replace />;
    }
    return children;
  } catch (err) {
    console.error('[AdminOrHRRoute] خطأ:', err);
    return <Navigate to="/" replace />;
  }
};

// Admin or Archive
const AdminOrArchiveRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    if (decoded.role !== 'admin' && decoded.role !== 'archive') {
      console.log('[AdminOrArchiveRoute] ليس أدمن ولا أرشيف');
      return <Navigate to="/dashboard" replace />;
    }
    return children;
  } catch (err) {
    console.error('[AdminOrArchiveRoute] خطأ:', err);
    return <Navigate to="/" replace />;
  }
};

// Layout مع Navbar و Footer
const AppLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col bg-gray-950 text-gray-100">
    <Navbar />
    <main className="flex-grow container mx-auto px-4 py-6 md:px-6 lg:px-8">
      {children}
    </main>
    <footer className="bg-gray-900 border-t border-gray-800 py-5 text-center text-sm text-gray-500">
      <p>© {new Date().getFullYear()} نظام إدارة الحضور والانصراف — جميع الحقوق محفوظة</p>
    </footer>
  </div>
);

function App() {
  return (
    <Router>
      <Routes>

        {/* تسجيل الدخول */}
        <Route path="/" element={<Login />} />

        {/* الملف الشخصي – متاح للجميع بعد تسجيل الدخول */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Profile />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* إنشاء حساب HR – Admin فقط */}
        <Route
          path="/register-hr"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <AppLayout>
                  <RegisterHR />
                </AppLayout>
              </AdminRoute>
            </ProtectedRoute>
          }
        />

        {/* إنشاء شيفت – Admin أو HR */}
        <Route
          path="/create-shift"
          element={
            <ProtectedRoute>
              <AdminOrHRRoute>
                <AppLayout>
                  <CreateShift />
                </AppLayout>
              </AdminOrHRRoute>
            </ProtectedRoute>
          }
        />

        {/* إنشاء موظف – Admin أو HR */}
        <Route
          path="/create-employee"
          element={
            <ProtectedRoute>
              <AdminOrHRRoute>
                <AppLayout>
                  <CreateEmployee />
                </AppLayout>
              </AdminOrHRRoute>
            </ProtectedRoute>
          }
        />

        {/* الحضور المباشر – متاح للجميع بعد تسجيل الدخول */}
        <Route
          path="/attendance-live"
          element={
            <ProtectedRoute>
              <AppLayout>
                <AttendanceLive />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* إدارة الأجهزة – Admin فقط */}
        <Route
          path="/manage-devices"
          element={
            <ProtectedRoute>
              <AdminRoute>
                <AppLayout>
                  <ManageDevices />
                </AppLayout>
              </AdminRoute>
            </ProtectedRoute>
          }
        />

        {/* الأرشيف – Admin أو Archive */}
        <Route
          path="/archive"
          element={
            <ProtectedRoute>
              <AdminOrArchiveRoute>
                <AppLayout>
                  <Archive />
                </AppLayout>
              </AdminOrArchiveRoute>
            </ProtectedRoute>
          }
        />

        {/* الداشبورد الرئيسي – متاح للجميع بعد تسجيل الدخول */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Dashboard />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* طلب إجازة – متاح للموظفين العاديين (employee) وغيرهم */}
        <Route
          path="/request-leave"
          element={
            <ProtectedRoute>
              <AppLayout>
                <RequestLeave />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        {/* إدارة طلبات الإجازات – HR أو Admin فقط */}
        <Route
          path="/manage-leaves"
          element={
            <ProtectedRoute>
              <AdminOrHRRoute>
                <AppLayout>
                  <ManageLeaves />
                </AppLayout>
              </AdminOrHRRoute>
            </ProtectedRoute>
          }
        />

        {/* أي مسار غير معروف → رجوع لتسجيل الدخول */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </Router>
  );
}

export default App;
