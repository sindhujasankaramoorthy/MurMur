// client/src/components/MessageList.jsx
import React, { useEffect, useRef } from "react";
import MessageItem from "./MessageItem";
import Avatar from "./Avatar";
import { useChat } from "../context/ChatContext";

const TypingIndicator = ({ participant }) => (
  <div className="flex items-end gap-2 my-2">
    {participant && (
      <Avatar src={participant.avatar} alt={participant.displayName} size={28} />
    )}
    <div className="px-4 py-3 rounded-[22px] bg-[#EFEFEF] dark:bg-[#262626] flex items-center gap-1.5">
      <span
        className="w-2 h-2 rounded-full bg-light-muted dark:bg-[#A8A8A8] opacity-70 animate-bounce"
        style={{ animationDelay: "0ms" }}
      />
      <span
        className="w-2 h-2 rounded-full bg-light-muted dark:bg-[#A8A8A8] opacity-70 animate-bounce"
        style={{ animationDelay: "150ms" }}
      />
      <span
        className="w-2 h-2 rounded-full bg-light-muted dark:bg-[#A8A8A8] opacity-70 animate-bounce"
        style={{ animationDelay: "300ms" }}
      />
    </div>
  </div>
);

const MessageList = ({ messages = [], participant, customBubbleColor }) => {
  const { currentUser, activeConversationId, typingIndicators } = useChat();
  const bottomRef = useRef(null);
  const isTyping = typingIndicators[activeConversationId] || false;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Identify last outgoing read message so we show Instagram-style "Seen" once cleanly
  let lastReadMyMsgId = null;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].senderId === currentUser?.id && messages[i].status === "read" && !messages[i].deletedForEveryone) {
      lastReadMyMsgId = messages[i].id;
      break;
    }
  }

  const grouped = messages.reduce((acc, msg) => {
    const dateKey = msg.date || "Today";
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(msg);
    return acc;
  }, {});

  // Instagram Direct-style empty chat header
  if (messages.length === 0 && !isTyping) {
    return (
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-6 py-12 text-center select-none">
        <Avatar
          src={participant?.avatar}
          alt={participant?.displayName}
          size={88}
          hasRing={participant?.isOnline}
          className="mb-3"
        />
        <h3 className="text-base font-bold text-light-main dark:text-white">
          {participant?.displayName}
        </h3>
        <p className="text-xs text-light-muted dark:text-[#A8A8A8] mb-3">
          @{participant?.username} · MurMur
        </p>
        <p className="text-xs text-light-muted dark:text-[#A8A8A8] max-w-xs leading-relaxed">
          Say hi to {participant?.displayName?.split(" ")[0] || "your friend"} to start your direct chat.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-3 md:px-6 py-4 space-y-2 overscroll-contain">
      {Object.entries(grouped).map(([date, dateMessages]) => (
        <div key={date}>
          {/* Date Separator */}
          <div className="flex items-center justify-center my-4">
            <span className="px-3 py-1 rounded-full text-[11px] font-medium text-light-muted dark:text-[#8E8E8E] select-none">
              {date}
            </span>
          </div>

          {dateMessages.map((msg, idx) => {
            const prev = dateMessages[idx - 1];
            const next = dateMessages[idx + 1];
            const isFirstInGroup = !prev || prev.senderId !== msg.senderId || prev.type === "call" || msg.type === "call";
            const isLastInGroup  = !next || next.senderId !== msg.senderId || next.type === "call" || msg.type === "call";

            return (
              <MessageItem
                key={msg.id}
                message={msg}
                isMe={msg.senderId === currentUser.id}
                participant={participant}
                customBubbleColor={customBubbleColor}
                isFirstInGroup={isFirstInGroup}
                isLastInGroup={isLastInGroup}
                showSeenLabel={msg.id === lastReadMyMsgId}
              />
            );
          })}
        </div>
      ))}

      {isTyping && <TypingIndicator participant={participant} />}

      <div ref={bottomRef} />
    </div>
  );
};

export default MessageList;
