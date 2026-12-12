// client/src/pages/Dashboard.jsx
import React, { useEffect } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import BottomNav from "../components/BottomNav";
import ConversationList from "../components/ConversationList";
import Chat from "./Chat";
import { ChatProvider, useChat } from "../context/ChatContext";
import { useAuth } from "../context/AuthContext";

const DashboardContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { conversationId: routeConvId } = useParams();
  const { selectConversation } = useChat();

  // Notification taps open /dashboard/chat?conv=<id>
  // Ensure /dashboard sits underneath in browser history so mobile Back returns to the chat list.
  const convParam = new URLSearchParams(location.search).get("conv");
  useEffect(() => {
    if (!convParam || !/^[0-9a-f]{24}$/.test(convParam)) return;
    window.history.replaceState(null, "", "/dashboard");
    navigate(`/dashboard/chat/${convParam}`, { state: { hasInboxBelow: true } });
  }, [convParam, navigate]);

  // Keep activeConversationId driven strictly by URL param so there are no state/URL races.
  // Also ensure a cold-loaded /dashboard/chat/:id has /dashboard in history beneath it on mobile.
  useEffect(() => {
    if (routeConvId) {
      if (!location.state?.hasInboxBelow && window.history.length <= 2) {
        const target = `${location.pathname}${location.search}`;
        window.history.replaceState(null, "", "/dashboard");
        navigate(target, { state: { hasInboxBelow: true } });
        return;
      }
      selectConversation(routeConvId);
    } else if (location.pathname === "/dashboard" || location.pathname === "/dashboard/chat") {
      selectConversation(null);
    }
  }, [routeConvId, location.pathname, location.search, location.state?.hasInboxBelow, navigate, selectConversation]);

  const isChatRoute =
    location.pathname === "/dashboard" ||
    location.pathname === "/dashboard/chat" ||
    location.pathname.startsWith("/dashboard/chat/");

  const mobileShowChat = Boolean(routeConvId);

  const handleSelectChat = (convId) => {
    if (!convId) return;
    navigate(`/dashboard/chat/${convId}`, { state: { hasInboxBelow: true } });
  };

  const handleBackToInbox = () => {
    if (location.state?.hasInboxBelow && window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/dashboard", { replace: true });
    }
  };

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-light-bg dark:bg-black text-light-main dark:text-dark-main">
      {/* Desktop sidebar — hidden on mobile */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Main content */}
      {isChatRoute ? (
        <div className="flex-1 flex h-full min-w-0 overflow-hidden">
          {/* Conversation list — full width on mobile, fixed rail on desktop */}
          <div
            className={`
              w-full md:w-80 lg:w-[360px] flex-shrink-0 h-full
              ${mobileShowChat ? "hidden md:flex" : "flex flex-col"}
            `}
          >
            <ConversationList onSelectChat={handleSelectChat} />
          </div>

          {/* Active chat — full screen on mobile, flex-1 on desktop */}
          <div
            className={`
              h-full min-w-0 overflow-hidden flex-1
              ${mobileShowChat ? "flex flex-col" : "hidden md:flex md:flex-col"}
            `}
          >
            <div className="flex flex-col h-full min-h-0">
              <Chat onBack={handleBackToInbox} />
            </div>
          </div>
        </div>
      ) : (
        /* Sub-pages: Friends, Discover, Requests, Profile, Settings, Calls */
        <main
          className="flex-1 h-full overflow-y-auto md:pb-0"
          style={{ paddingBottom: "calc(64px + env(safe-area-inset-bottom, 0px))" }}
        >
          <Outlet />
        </main>
      )}

      {/* Mobile bottom tab bar — hidden when inside an active chat */}
      {!mobileShowChat && <BottomNav />}
    </div>
  );
};

const Dashboard = () => {
  const { authUser } = useAuth();
  return (
    <ChatProvider initialUser={authUser}>
      <DashboardContent />
    </ChatProvider>
  );
};

export default Dashboard;
