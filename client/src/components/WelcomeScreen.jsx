// client/src/components/WelcomeScreen.jsx
import React from "react";
import { MessageCircle, Send } from "lucide-react";
import { useNavigate } from "react-router-dom";

const WelcomeScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-light-bg dark:bg-black text-center select-none overflow-y-auto">
      <div className="max-w-sm space-y-5 flex flex-col items-center">
        {/* Classic Instagram Direct Circle */}
        <div className="w-24 h-24 rounded-full p-[2.5px] insta-gradient">
          <div className="w-full h-full rounded-full bg-light-surface dark:bg-black flex items-center justify-center">
            <MessageCircle className="w-11 h-11 text-light-main dark:text-white" strokeWidth={1.6} />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold text-light-main dark:text-white">
            Your messages
          </h1>
          <p className="text-sm text-light-muted dark:text-[#A8A8A8] leading-relaxed">
            Send private photos, voice notes, and messages to a friend.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/dashboard/friends")}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0095F6] hover:bg-[#1877F2] text-white text-sm font-semibold transition-all active:scale-95"
        >
          <Send className="w-4 h-4" />
          <span>Send message</span>
        </button>
      </div>
    </div>
  );
};

export default WelcomeScreen;
