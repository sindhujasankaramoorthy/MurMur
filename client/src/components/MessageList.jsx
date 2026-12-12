// client/src/components/MessageList.jsx
import React, { useEffect, useRef, useState, useCallback } from "react";
import MessageItem from "./MessageItem";
import { useChat } from "../context/ChatContext";
import { MessageSquare, ChevronDown } from "lucide-react";
import { haptic } from "../utils/haptics";

const TypingIndicator = ({ participant }) => (
  <div className="flex items-end gap-2 my-2.5">
    {participant && (
      <div
        className="rounded-full overflow-hidden flex-shrink-0"
        style={{ width: 32, height: 32 }}
      >
        {participant.avatar ? (
          <img src={participant.avatar} alt={participant.displayName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-tr from-[#50638F] to-[#8A9BC7] flex items-center justify-center text-white text-xs font-semibold">
            {participant.displayName?.[0] || "?"}
          </div>
        )}
      </div>
    )}
    <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-[#EEEEF3] dark:bg-[#303648] shadow-soft-sm flex items-center gap-1.5">
      <span
        className="w-2 h-2 rounded-full bg-light-muted dark:bg-dark-muted opacity-70 animate-bounce"
        style={{ animationDelay: "0ms" }}
      />
      <span
        className="w-2 h-2 rounded-full bg-light-muted dark:bg-dark-muted opacity-70 animate-bounce"
        style={{ animationDelay: "150ms" }}
      />
      <span
        className="w-2 h-2 rounded-full bg-light-muted dark:bg-dark-muted opacity-70 animate-bounce"
        style={{ animationDelay: "300ms" }}
      />
    </div>
  </div>
);

const MessageList = ({ messages = [], participant, customBubbleColor }) => {
  const { currentUser, activeConversationId, typingIndicators } = useChat();
  const scrollRef = useRef(null);
  const bottomRef = useRef(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const isTyping = typingIndicators[activeConversationId] || false;

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 160);
  }, []);

  const scrollToBottom = useCallback(() => {
    haptic.light();
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Group messages by date
  const grouped = messages.reduce((acc, msg) => {
    const dateKey = msg.date || "Today";
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(msg);
    return acc;
  }, {});

  // Empty state when conversation has no messages
  if (messages.length === 0 && !isTyping) {
    return (
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-6 py-12 text-center select-none">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 dark:bg-primary/20 flex items-center justify-center mb-4 shadow-soft-sm">
          <MessageSquare className="w-8 h-8 text-primary dark:text-secondary" />
        </div>
        <h3 className="text-sm font-bold text-light-main dark:text-dark-main mb-1">
          No messages yet
        </h3>
        <p className="text-xs text-light-muted dark:text-dark-muted max-w-xs leading-relaxed">
          Say hi to {participant?.displayName?.split(" ")[0] || "your friend"}! Start the conversation below.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 md:px-8 py-4 space-y-4"
      >
        {Object.entries(grouped).map(([date, dateMessages]) => (
          <div key={date} className="space-y-1">
            {/* Date Separator Pill */}
            <div className="flex items-center justify-center my-4">
              <span className="px-3 py-1 rounded-full bg-light-surface/80 dark:bg-dark-surface/80 border border-light-border/60 dark:border-dark-border/60 text-[11px] font-semibold text-light-muted dark:text-dark-muted shadow-soft-sm backdrop-blur-sm select-none">
                {date}
              </span>
            </div>

            {dateMessages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                isMe={msg.senderId === currentUser.id}
                participant={participant}
                customBubbleColor={customBubbleColor}
              />
            ))}
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping && (
          <TypingIndicator participant={participant} />
        )}

        <div ref={bottomRef} />
      </div>

      {/* Android-style Scroll-to-Bottom FAB */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={scrollToBottom}
          aria-label="Scroll to latest messages"
          className="tap-scale animate-android-sheet absolute bottom-4 right-4 z-20 w-10 h-10 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-lg flex items-center justify-center text-primary dark:text-secondary hover:bg-light-bg dark:hover:bg-dark-bg"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      )}
    </div>
  );
};

export default MessageList;
