import { Routes, Route } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Profile from './pages/Profile';
import Inventory from './pages/Inventory';
import Equipments from './pages/Equipments';
import ItemDetails from './pages/ItemDetails';
import RequestForm from './pages/RequestForm';
import MyRequests from './pages/MyRequests';
import AdminRequests from './pages/AdminRequests';
import AdminBorrowed from './pages/AdminBorrowed';
import AdminReturns from './pages/AdminReturns';
import PlaceholderPage from './pages/PlaceholderPage';
import NotFound from './pages/NotFound';
import AdminHistory from './pages/AdminHistory';
import AdminUsers from './pages/AdminUsers';
import AdminReports from './pages/AdminReports';
import MyHistory from './pages/MyHistory';


export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Admin pages */}
      <Route element={<ProtectedRoute role="admin" />}>
        <Route path="/admin" element={<AppLayout role="admin" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="requests" element={<AdminRequests />} />
          <Route path="borrowed" element={<AdminBorrowed />} />
          <Route path="returns" element={<AdminReturns />} />
          {/* key makes React reset the page when you switch between these two links */}
          <Route path="inventory" element={<Inventory key="items" initialTab="equipment" />} />
          <Route path="inventory/:id" element={<ItemDetails kind="equipment" />} />
          <Route path="facilities" element={<Inventory key="facilities" initialTab="facility" />} />
          <Route path="facilities/:id" element={<ItemDetails kind="facility" />} />
          <Route path="history" element={<AdminHistory />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>
      </Route>

      {/* Student pages */}
      <Route element={<ProtectedRoute role="student" />}>
        <Route path="/student" element={<AppLayout role="student" />}>
          <Route index element={<StudentDashboard />} />
          <Route path="equipment" element={<Equipments />} />
          <Route path="equipment/:id" element={<ItemDetails kind="equipment" />} />
          <Route path="facility/:id" element={<ItemDetails kind="facility" />} />
          <Route path="request/new" element={<RequestForm />} />
          <Route path="requests" element={<MyRequests />} />
          <Route path="history" element={<MyHistory />} />
          <Route path="profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}