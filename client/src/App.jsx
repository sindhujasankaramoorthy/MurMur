// client/src/App.jsx
import React, { useEffect } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import Chat from "./pages/Chat";
import Friends from "./pages/Friends";
import Discover from "./pages/Discover";
import FriendRequests from "./pages/FriendRequests";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import CallHistory from "./pages/CallHistory";
import ProfileSetup from "./pages/ProfileSetup";
import Onboarding from "./pages/Onboarding";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import { NotificationProvider, useNotifications } from "./context/NotificationContext";
import { CallProvider } from "./context/CallContext";
import IncomingCallModal from "./components/IncomingCallModal";
import ActiveCallScreen from "./components/ActiveCallScreen";
import PWAPrompt from "./components/PWAPrompt";

// Spinner shown only when verifying an uncached token (e.g. fresh Google OAuth)
const AuthSpinner = () => (
  <div className="flex flex-col gap-4 h-[100dvh] w-screen items-center justify-center bg-light-bg dark:bg-black">
    <span className="font-wordmark text-4xl text-light-main dark:text-white tracking-wide">
      MurMur
    </span>
    <span className="w-7 h-7 border-[3px] border-[#0095F6] border-t-transparent rounded-full animate-spin" />
  </div>
);

// Route wrapper for authenticated-only screens
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isAuthLoading } = useAuth();
  if (isAuthLoading) return <AuthSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
};

// Route wrapper preventing authenticated users from visiting auth pages
const PublicRoute = ({ children }) => {
  const { isAuthenticated, isAuthLoading, postLoginPath } = useAuth();
  if (isAuthLoading) return <AuthSpinner />;
  if (isAuthenticated) return <Navigate to={postLoginPath} replace />;
  return children;
};

const RootRedirect = () => {
  const { isAuthenticated, isAuthLoading } = useAuth();
  if (isAuthLoading) return <AuthSpinner />;
  return <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />;
};

// Wire navigate into NotificationContext so SW click events can route
function NavigateWire() {
  const navigate = useNavigate();
  const { setNavigate } = useNotifications();
  useEffect(() => { setNavigate(navigate); }, [navigate, setNavigate]);
  return null;
}

function AppRoutes() {
  return (
    <>
      <NavigateWire />
      <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPassword />
          </PublicRoute>
        }
      />

      {/* Protected Dashboard Shell with nested routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      >
        <Route index element={<Chat />} />
        <Route path="chat" element={<Chat />} />
        <Route path="chat/:conversationId" element={<Chat />} />
        <Route path="friends" element={<Friends />} />
        <Route path="discover" element={<Discover />} />
        <Route path="requests" element={<FriendRequests />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
        <Route path="calls" element={<CallHistory />} />
      </Route>

      {/* Profile setup — shown once after first registration */}
      <Route
        path="/setup-profile"
        element={
          <ProtectedRoute>
            <ProfileSetup />
          </ProtectedRoute>
        }
      />

      {/* Onboarding tour — shown once after profile setup */}
      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />

      {/* Default fallback route */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <CallProvider>
            <NotificationProvider>
              <AppRoutes />
              <IncomingCallModal />
              <ActiveCallScreen />
              <PWAPrompt />
            </NotificationProvider>
          </CallProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
