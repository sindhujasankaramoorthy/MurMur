// client/src/pages/Chat.jsx
import React, { useState } from "react";
import ChatHeader from "../components/ChatHeader";
import MessageList from "../components/MessageList";
import MessageInput from "../components/MessageInput";
import WelcomeScreen from "../components/WelcomeScreen";
import ChatCustomizerModal from "../components/ChatCustomizerModal";
import { useChat, PRESET_WALLPAPERS } from "../context/ChatContext";
import { useBackClose } from "../hooks/useBackClose";

const Chat = ({ onBack }) => {
  const { activeConversation, activeParticipant, chatCustomization } = useChat();
  const [showCustomizer, setShowCustomizer] = useState(false);

  useBackClose(showCustomizer, () => setShowCustomizer(false));

  if (!activeConversation || !activeParticipant) {
    return <WelcomeScreen />;
  }

  const selectedWallpaper =
    PRESET_WALLPAPERS.find((w) => w.id === chatCustomization.wallpaperId) || PRESET_WALLPAPERS[0];

  const customBgStyle = chatCustomization.customWallpaperUrl
    ? {
        backgroundImage: `url(${chatCustomization.customWallpaperUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center"
      }
    : undefined;

  return (
    <div
      className={`flex flex-col h-full relative transition-all duration-200 overflow-hidden ${
        chatCustomization.customWallpaperUrl ? "" : selectedWallpaper.bgClass
      }`}
      style={customBgStyle}
    >
      {/* Background tint overlay for readability */}
      {chatCustomization.customWallpaperUrl && (
        <div className="absolute inset-0 bg-white/40 dark:bg-black/60 pointer-events-none z-0" />
      )}

      {/* Chat Top Header */}
      <div className="relative z-20">
        <ChatHeader
          participant={activeParticipant}
          onBack={onBack}
          onToggleThemeCustomizer={() => setShowCustomizer(true)}
        />
      </div>

      {/* Message Stream */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <MessageList
          messages={activeConversation.messages}
          participant={activeParticipant}
          customBubbleColor={chatCustomization.bubbleColor}
        />
      </div>

      {/* Bottom Message Input Bar */}
      <div>
        <MessageInput conversationId={activeConversation.id} />
      </div>

      {/* Theme & Wallpaper Customizer Modal */}
      <ChatCustomizerModal
        isOpen={showCustomizer}
        onClose={() => setShowCustomizer(false)}
      />
    </div>
  );
};

export default Chat;
