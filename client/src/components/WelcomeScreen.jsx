// client/src/components/WelcomeScreen.jsx
import React from "react";
import { MessageSquare, Sparkles, Users, Palette, ShieldCheck, Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";

const WelcomeScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-light-bg dark:bg-dark-bg text-center select-none overflow-y-auto">
      <div className="max-w-md space-y-6">
        {/* App Icon */}
        <div className="relative inline-block mx-auto">
          <div className="w-20 h-20 rounded-full overflow-hidden shadow-soft-lg">
            <img src="/favicon.png" alt="MurMur" className="w-full h-full object-cover" />
          </div>
          <span className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-emerald-500 text-white shadow-soft">
            <Heart className="w-3.5 h-3.5 fill-white" />
          </span>
        </div>

        {/* Branding & Tagline */}
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-light-main dark:text-dark-main">
            Welcome to <span className="text-primary">MurMur</span>
          </h1>
          <p className="text-sm font-medium text-light-muted dark:text-dark-muted leading-relaxed">
            "Your people. Your conversations. Your space."
          </p>
        </div>

        <p className="text-xs text-light-muted dark:text-dark-muted max-w-sm mx-auto">
          Choose a conversation from the list to start messaging, or discover friends and customize your chat themes.
        </p>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-2 gap-3 text-left pt-2">
          <div className="p-3.5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border/60 dark:border-dark-border/60 shadow-soft-sm">
            <div className="w-7 h-7 rounded-lg bg-primary/10 dark:bg-primary/20 flex items-center justify-center text-primary dark:text-secondary mb-2">
              <MessageSquare className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-light-main dark:text-dark-main">Instant Chats</p>
            <p className="text-[11px] text-light-muted dark:text-dark-muted">Photo, voice & docs</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-border/60 dark:border-dark-border/60 shadow-soft-sm">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 dark:bg-violet-500/20 flex items-center justify-center text-violet-500 mb-2">
              <Palette className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold text-light-main dark:text-dark-main">Chat Themes</p>
            <p className="text-[11px] text-light-muted dark:text-dark-muted">Custom colors & styles</p>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={() => navigate("/dashboard/friends")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold shadow-soft transition-all transform active:scale-95"
          >
            <Users className="w-4 h-4" />
            <span>Find Friends to Chat</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WelcomeScreen;
