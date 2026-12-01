// client/src/pages/Dashboard.jsx
import React, { useState, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import BottomNav from "../components/BottomNav";
import ConversationList from "../components/ConversationList";
import Chat from "./Chat";
import { ChatProvider, useChat } from "../context/ChatContext";
import { useAuth } from "../context/AuthContext";

const DashboardContent = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectConversation } = useChat();
  const [mobileShowChat, setMobileShowChat] = useState(false);

  // Notification taps open /dashboard/chat?conv=<id>
  const convParam = new URLSearchParams(location.search).get("conv");
  useEffect(() => {
    if (!convParam || !/^[0-9a-f]{24}$/.test(convParam)) return;
    selectConversation(convParam);
    setMobileShowChat(true);
    navigate("/dashboard/chat", { replace: true });
  }, [convParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const isChatRoute =
    location.pathname === "/dashboard" || location.pathname === "/dashboard/chat";

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden bg-light-bg dark:bg-dark-bg">
      {/* Desktop sidebar — hidden on mobile */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Main content */}
      {isChatRoute ? (
        <div className="flex-1 flex h-full overflow-hidden">
          {/* Conversation list — full width on mobile, fixed on desktop */}
          <div
            className={`
              w-full md:w-80 lg:w-96 flex-shrink-0 h-full
              ${mobileShowChat ? "hidden md:flex" : "flex flex-col"}
            `}
          >
            <ConversationList
              onSelectChat={() => setMobileShowChat(true)}
            />
          </div>

          {/* Active chat — full screen on mobile, flex-1 on desktop */}
          <div
            className={`
              h-full overflow-hidden flex-1
              ${mobileShowChat ? "flex flex-col" : "hidden md:flex md:flex-col"}
            `}
          >
            {/* On mobile add bottom padding so chat content clears the tab bar */}
            <div className="flex flex-col h-full">
              <Chat onBack={() => setMobileShowChat(false)} />
            </div>
          </div>
        </div>
      ) : (
        /* Sub-pages: Friends, Discover, Requests, Profile, Settings */
        <main className="flex-1 h-full overflow-y-auto pb-[60px] md:pb-0">
          <Outlet />
        </main>
      )}

      {/* Mobile bottom tab bar */}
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
