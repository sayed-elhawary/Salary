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
import RequestLeave from './components/RequestLeave';
import ManageLeaves from './components/ManageLeaves';
import InsuranceManagement from './components/InsuranceManagement';   // ← الصفحة الجديدة
import Navbar from './components/Navbar';

// Protected Route
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    if (decoded.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      return <Navigate to="/" replace />;
    }
    return children;
  } catch (err) {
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
    return decoded.role === 'admin' ? children : <Navigate to="/dashboard" replace />;
  } catch (err) {
    return <Navigate to="/" replace />;
  }
};

// Admin or HR
const AdminOrHRRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    return ['admin', 'hr'].includes(decoded.role) ? children : <Navigate to="/dashboard" replace />;
  } catch (err) {
    return <Navigate to="/" replace />;
  }
};

// Admin or Archive
const AdminOrArchiveRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    return ['admin', 'archive'].includes(decoded.role) ? children : <Navigate to="/dashboard" replace />;
  } catch (err) {
    return <Navigate to="/" replace />;
  }
};

// **جديد** → Admin أو hrInsurance
const AdminOrHRInsuranceRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/" replace />;
  try {
    const decoded = jwtDecode(token);
    return ['admin', 'hrInsurance'].includes(decoded.role) 
      ? children 
      : <Navigate to="/dashboard" replace />;
  } catch (err) {
    return <Navigate to="/" replace />;
  }
};

// Layout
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
        <Route path="/" element={<Login />} />

        <Route
          path="/profile"
          element={<ProtectedRoute><AppLayout><Profile /></AppLayout></ProtectedRoute>}
        />

        <Route
          path="/register-hr"
          element={<ProtectedRoute><AdminRoute><AppLayout><RegisterHR /></AppLayout></AdminRoute></ProtectedRoute>}
        />

        <Route
          path="/create-shift"
          element={<ProtectedRoute><AdminOrHRRoute><AppLayout><CreateShift /></AppLayout></AdminOrHRRoute></ProtectedRoute>}
        />

        <Route
          path="/create-employee"
          element={<ProtectedRoute><AdminOrHRRoute><AppLayout><CreateEmployee /></AppLayout></AdminOrHRRoute></ProtectedRoute>}
        />

        <Route
          path="/attendance-live"
          element={<ProtectedRoute><AppLayout><AttendanceLive /></AppLayout></ProtectedRoute>}
        />

        <Route
          path="/manage-devices"
          element={<ProtectedRoute><AdminRoute><AppLayout><ManageDevices /></AppLayout></AdminRoute></ProtectedRoute>}
        />

        <Route
          path="/archive"
          element={<ProtectedRoute><AdminOrArchiveRoute><AppLayout><Archive /></AppLayout></AdminOrArchiveRoute></ProtectedRoute>}
        />

        <Route
          path="/dashboard"
          element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>}
        />

        <Route
          path="/request-leave"
          element={<ProtectedRoute><AppLayout><RequestLeave /></AppLayout></ProtectedRoute>}
        />

        <Route
          path="/manage-leaves"
          element={<ProtectedRoute><AdminOrHRRoute><AppLayout><ManageLeaves /></AppLayout></AdminOrHRRoute></ProtectedRoute>}
        />

        {/* الصفحة الجديدة - التأمينات */}
        <Route
          path="/insurance"
          element={
            <ProtectedRoute>
              <AdminOrHRInsuranceRoute>
                <AppLayout>
                  <InsuranceManagement />
                </AppLayout>
              </AdminOrHRInsuranceRoute>
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
