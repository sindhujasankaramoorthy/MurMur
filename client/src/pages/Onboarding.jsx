// client/src/pages/Onboarding.jsx
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";

// ── Slide illustrations ───────────────────────────────────────────────────────

const OwlIllustration = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
    <style>{`
      @keyframes owlBlink { 0%,90%,100%{transform:scaleY(1)} 95%{transform:scaleY(0.1)} }
      @keyframes owlFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
      @keyframes owlWing  { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(-8deg)} }
      @keyframes sparkle  { 0%,100%{opacity:0;transform:scale(0)} 50%{opacity:1;transform:scale(1)} }
      .owl-body { animation: owlFloat 3s ease-in-out infinite; transform-origin: center; }
      .owl-eye  { animation: owlBlink 4s ease-in-out infinite; transform-origin: center; }
      .owl-wing-l { animation: owlWing 3s ease-in-out infinite; transform-origin: 60px 120px; }
      .owl-wing-r { animation: owlWing 3s ease-in-out infinite reverse; transform-origin: 140px 120px; }
      .sp1 { animation: sparkle 2s ease-in-out infinite 0s; }
      .sp2 { animation: sparkle 2s ease-in-out infinite 0.6s; }
      .sp3 { animation: sparkle 2s ease-in-out infinite 1.2s; }
    `}</style>
    {/* Sparkles */}
    <g className="sp1"><circle cx="40" cy="50" r="4" fill="#DCD5F7"/><line x1="40" y1="43" x2="40" y2="57" stroke="#DCD5F7" strokeWidth="2"/><line x1="33" y1="50" x2="47" y2="50" stroke="#DCD5F7" strokeWidth="2"/></g>
    <g className="sp2"><circle cx="165" cy="65" r="3" fill="#50638F"/><line x1="165" y1="59" x2="165" y2="71" stroke="#50638F" strokeWidth="1.5"/><line x1="159" y1="65" x2="171" y2="65" stroke="#50638F" strokeWidth="1.5"/></g>
    <g className="sp3"><circle cx="155" cy="40" r="4" fill="#DCD5F7"/><line x1="155" y1="33" x2="155" y2="47" stroke="#DCD5F7" strokeWidth="2"/><line x1="148" y1="40" x2="162" y2="40" stroke="#DCD5F7" strokeWidth="2"/></g>
    <g className="owl-body">
      {/* Wings */}
      <ellipse className="owl-wing-l" cx="68" cy="128" rx="22" ry="38" fill="#6E84B8" opacity="0.85"/>
      <ellipse className="owl-wing-r" cx="132" cy="128" rx="22" ry="38" fill="#6E84B8" opacity="0.85"/>
      {/* Body */}
      <ellipse cx="100" cy="130" rx="42" ry="52" fill="#50638F"/>
      {/* Belly */}
      <ellipse cx="100" cy="140" rx="26" ry="34" fill="#DCD5F7" opacity="0.5"/>
      {/* Head */}
      <circle cx="100" cy="82" r="38" fill="#50638F"/>
      {/* Ear tufts */}
      <polygon points="78,50 70,30 86,48" fill="#3D5078"/>
      <polygon points="122,50 130,30 114,48" fill="#3D5078"/>
      {/* Face disc */}
      <ellipse cx="100" cy="88" rx="30" ry="26" fill="#DCD5F7" opacity="0.35"/>
      {/* Eyes */}
      <circle cx="87" cy="82" r="13" fill="white"/>
      <circle cx="113" cy="82" r="13" fill="white"/>
      <g className="owl-eye"><circle cx="87" cy="82" r="8" fill="#292B35"/><circle cx="113" cy="82" r="8" fill="#292B35"/><circle cx="90" cy="79" r="2.5" fill="white"/><circle cx="116" cy="79" r="2.5" fill="white"/></g>
      {/* Beak */}
      <polygon points="100,91 94,100 106,100" fill="#E8A844"/>
      {/* Feet */}
      <g fill="#E8A844">
        <rect x="88" y="176" width="6" height="12" rx="2"/>
        <rect x="96" y="176" width="6" height="12" rx="2"/>
        <rect x="102" y="176" width="6" height="12" rx="2"/>
        <rect x="80" y="174" width="6" height="12" rx="2" transform="rotate(-20,83,180)"/>
        <rect x="108" y="174" width="6" height="12" rx="2" transform="rotate(20,111,180)"/>
      </g>
    </g>
  </svg>
);

const QRIllustration = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
    <style>{`
      @keyframes scan { 0%{transform:translateY(0)} 100%{transform:translateY(80px)} }
      @keyframes qrPulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
      @keyframes phoneFloat { 0%,100%{transform:translateY(0) rotate(-8deg)} 50%{transform:translateY(-6px) rotate(-8deg)} }
      .scan-beam { animation: scan 1.6s ease-in-out infinite alternate; }
      .qr-code   { animation: qrPulse 2s ease-in-out infinite; }
      .phone-wrap { animation: phoneFloat 3s ease-in-out infinite; }
    `}</style>
    {/* Background circle */}
    <circle cx="100" cy="100" r="78" fill="#EBE7FA" opacity="0.6"/>
    {/* QR Card */}
    <g className="qr-code">
      <rect x="30" y="30" width="90" height="90" rx="12" fill="white" stroke="#DCD5F7" strokeWidth="2"/>
      {/* QR pattern */}
      <rect x="40" y="40" width="22" height="22" rx="3" fill="#50638F"/>
      <rect x="43" y="43" width="16" height="16" rx="2" fill="white"/>
      <rect x="46" y="46" width="10" height="10" rx="1" fill="#50638F"/>
      <rect x="88" y="40" width="22" height="22" rx="3" fill="#50638F"/>
      <rect x="91" y="43" width="16" height="16" rx="2" fill="white"/>
      <rect x="94" y="46" width="10" height="10" rx="1" fill="#50638F"/>
      <rect x="40" y="88" width="22" height="22" rx="3" fill="#50638F"/>
      <rect x="43" y="91" width="16" height="16" rx="2" fill="white"/>
      <rect x="46" y="94" width="10" height="10" rx="1" fill="#50638F"/>
      {/* Dots */}
      {[65,72,79,86].map((x, i) => [65,72,79,86].map((y, j) => (
        <rect key={`${i}-${j}`} x={x} y={y} width="5" height="5" rx="1" fill={(i+j)%2===0?"#50638F":"#DCD5F7"} opacity="0.8"/>
      )))}
    </g>
    {/* Scan beam */}
    <g clipPath="url(#qr-clip)">
      <clipPath id="qr-clip"><rect x="30" y="30" width="90" height="90" rx="12"/></clipPath>
      <rect className="scan-beam" x="30" y="30" width="90" height="3" fill="#50638F" opacity="0.6" rx="1"/>
    </g>
    {/* Phone scanning */}
    <g className="phone-wrap">
      <rect x="120" y="80" width="52" height="88" rx="10" fill="#292B35"/>
      <rect x="124" y="84" width="44" height="78" rx="7" fill="#1C2033"/>
      <circle cx="146" cy="88" r="2" fill="#50638F"/>
      {/* Camera */}
      <circle cx="146" cy="96" r="8" fill="#2A3047" stroke="#50638F" strokeWidth="1.5"/>
      <circle cx="146" cy="96" r="5" fill="#1C2033"/>
      <circle cx="148" cy="94" r="1.5" fill="white" opacity="0.4"/>
      {/* Screen */}
      <rect x="128" y="108" width="36" height="48" rx="4" fill="#2A3047"/>
      <rect x="131" y="111" width="30" height="30" rx="3" fill="#50638F" opacity="0.3"/>
      <rect x="133" y="113" width="10" height="10" rx="1" fill="#DCD5F7" opacity="0.5"/>
      <rect x="148" y="113" width="10" height="10" rx="1" fill="#DCD5F7" opacity="0.5"/>
      <rect x="133" y="128" width="10" height="10" rx="1" fill="#DCD5F7" opacity="0.5"/>
      {/* Home bar */}
      <rect x="140" y="161" width="12" height="3" rx="1.5" fill="#50638F" opacity="0.5"/>
    </g>
  </svg>
);

const CallsIllustration = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
    <style>{`
      @keyframes ring1 { 0%{r:35;opacity:0.6} 100%{r:70;opacity:0} }
      @keyframes ring2 { 0%{r:35;opacity:0.6} 100%{r:70;opacity:0} }
      @keyframes ring3 { 0%{r:35;opacity:0.6} 100%{r:70;opacity:0} }
      @keyframes phoneShake { 0%,100%{transform:rotate(0deg)} 20%{transform:rotate(-6deg)} 40%{transform:rotate(6deg)} 60%{transform:rotate(-4deg)} 80%{transform:rotate(4deg)} }
      .r1 { animation: ring1 2s ease-out infinite 0s; }
      .r2 { animation: ring2 2s ease-out infinite 0.6s; }
      .r3 { animation: ring3 2s ease-out infinite 1.2s; }
      .phone-icon { animation: phoneShake 1.5s ease-in-out infinite; transform-origin: 100px 100px; }
    `}</style>
    <circle cx="100" cy="100" r="78" fill="#EBE7FA" opacity="0.6"/>
    <circle className="r1" cx="100" cy="100" r="35" fill="none" stroke="#50638F" strokeWidth="2"/>
    <circle className="r2" cx="100" cy="100" r="35" fill="none" stroke="#6E84B8" strokeWidth="1.5"/>
    <circle className="r3" cx="100" cy="100" r="35" fill="none" stroke="#DCD5F7" strokeWidth="1"/>
    <circle cx="100" cy="100" r="38" fill="#50638F"/>
    <g className="phone-icon">
      {/* Phone handset icon */}
      <path d="M82 82 Q82 76 88 76 L92 76 Q95 76 96 79 L98 86 Q99 89 97 91 L94 93 Q96 97 100 101 Q104 105 108 107 L110 104 Q112 102 115 103 L122 105 Q125 106 125 109 L125 113 Q125 119 119 119 Q94 119 82 97 Q82 90 82 82 Z" fill="white"/>
      {/* Video camera */}
      <path d="M130 88 L144 82 L144 118 L130 112 Z" fill="white" opacity="0.7"/>
    </g>
  </svg>
);

const ThemeIllustration = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
    <style>{`
      @keyframes sunSpin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
      @keyframes moonGlow { 0%,100%{opacity:0;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }
      @keyframes halfFlip { 0%{transform:rotateY(0)} 100%{transform:rotateY(180deg)} }
      @keyframes bubbleFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
      .sun-rays { animation: sunSpin 8s linear infinite; transform-origin: 68px 80px; }
      .moon { animation: moonGlow 3s ease-in-out infinite; transform-origin: 132px 80px; }
      .b1 { animation: bubbleFloat 2s ease-in-out infinite 0s; }
      .b2 { animation: bubbleFloat 2s ease-in-out infinite 0.5s; }
      .b3 { animation: bubbleFloat 2s ease-in-out infinite 1s; }
    `}</style>
    <circle cx="100" cy="100" r="78" fill="#EBE7FA" opacity="0.5"/>
    {/* Light half */}
    <path d="M100,30 A70,70 0 0,0 100,170 Z" fill="#F1F0F6"/>
    {/* Dark half */}
    <path d="M100,30 A70,70 0 0,1 100,170 Z" fill="#1C2033"/>
    <circle cx="100" cy="30" r="4" fill="#DCD5F7"/>
    <circle cx="100" cy="170" r="4" fill="#DCD5F7"/>
    {/* Sun */}
    <circle cx="68" cy="80" r="16" fill="#F59E0B"/>
    <g className="sun-rays">
      {[0,45,90,135,180,225,270,315].map((a, i) => (
        <line key={i} x1={68+Math.cos(a*Math.PI/180)*20} y1={80+Math.sin(a*Math.PI/180)*20} x2={68+Math.cos(a*Math.PI/180)*26} y2={80+Math.sin(a*Math.PI/180)*26} stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round"/>
      ))}
    </g>
    {/* Moon */}
    <g className="moon">
      <path d="M125,65 A20,20 0 1,1 139,91 A14,14 0 1,0 125,65Z" fill="#DCD5F7"/>
    </g>
    {/* Chat bubbles light side */}
    <g className="b1"><rect x="30" y="120" width="52" height="20" rx="10" fill="white"/><polygon points="40,140 36,150 50,140" fill="white"/></g>
    {/* Chat bubbles dark side */}
    <g className="b2"><rect x="118" y="120" width="52" height="20" rx="10" fill="#50638F"/><polygon points="160,140 164,150 150,140" fill="#50638F"/></g>
    <g className="b3"><rect x="118" y="148" width="40" height="16" rx="8" fill="#2A3047"/></g>
    {/* Divider */}
    <line x1="100" y1="30" x2="100" y2="170" stroke="#DCD5F7" strokeWidth="1" strokeDasharray="4,4"/>
  </svg>
);

const LocationIllustration = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
    <style>{`
      @keyframes pulse1 { 0%{r:0;opacity:0.8} 100%{r:36;opacity:0} }
      @keyframes pulse2 { 0%{r:0;opacity:0.6} 100%{r:36;opacity:0} }
      @keyframes pulse3 { 0%{r:0;opacity:0.4} 100%{r:36;opacity:0} }
      @keyframes pinBounce { 0%,100%{transform:translateY(0)} 40%{transform:translateY(-10px)} 60%{transform:translateY(-5px)} }
      .p1 { animation: pulse1 2.4s ease-out infinite 0s; }
      .p2 { animation: pulse2 2.4s ease-out infinite 0.6s; }
      .p3 { animation: pulse3 2.4s ease-out infinite 1.2s; }
      .pin { animation: pinBounce 2s ease-in-out infinite; transform-origin: 100px 110px; }
    `}</style>
    {/* Map background */}
    <rect x="22" y="30" width="156" height="130" rx="16" fill="#E8E6F5"/>
    {/* Map grid lines */}
    {[55,80,105,130].map(y => <line key={y} x1="22" y1={y} x2="178" y2={y} stroke="#DCD5F7" strokeWidth="1"/>)}
    {[55,88,121,154].map(x => <line key={x} x1={x} y1="30" x2={x} y2="160" stroke="#DCD5F7" strokeWidth="1"/>)}
    {/* Roads */}
    <rect x="22" y="90" width="156" height="10" rx="2" fill="white" opacity="0.7"/>
    <rect x="93" y="30" width="10" height="130" rx="2" fill="white" opacity="0.7"/>
    {/* Pulse rings */}
    <circle className="p1" cx="100" cy="105" r="0" fill="none" stroke="#50638F" strokeWidth="2"/>
    <circle className="p2" cx="100" cy="105" r="0" fill="none" stroke="#6E84B8" strokeWidth="1.5"/>
    <circle className="p3" cx="100" cy="105" r="0" fill="none" stroke="#DCD5F7" strokeWidth="1"/>
    {/* Pin */}
    <g className="pin">
      <path d="M100,55 A28,28 0 0,1 128,83 Q128,100 100,122 Q72,100 72,83 A28,28 0 0,1 100,55 Z" fill="#50638F"/>
      <circle cx="100" cy="83" r="12" fill="white"/>
      <circle cx="100" cy="83" r="6" fill="#50638F"/>
      {/* Shadow */}
      <ellipse cx="100" cy="124" rx="10" ry="4" fill="#50638F" opacity="0.3"/>
    </g>
    {/* Mini pins (friends) */}
    <g opacity="0.7">
      <path d="M50,65 A12,12 0 0,1 74,65 Q74,74 62,84 Q50,74 50,65 Z" fill="#6E84B8"/>
      <circle cx="62" cy="66" r="5" fill="white"/>
      <path d="M140,120 A10,10 0 0,1 160,120 Q160,128 150,136 Q140,128 140,120 Z" fill="#E8A844"/>
      <circle cx="150" cy="121" r="4" fill="white"/>
    </g>
    {/* Distance card */}
    <rect x="30" y="148" width="140" height="30" rx="12" fill="white" opacity="0.9"/>
    <circle cx="52" cy="163" r="8" fill="#50638F" opacity="0.2"/>
    <circle cx="52" cy="163" r="4" fill="#50638F"/>
    <rect x="66" y="158" width="60" height="5" rx="2" fill="#50638F" opacity="0.4"/>
    <rect x="66" y="167" width="40" height="4" rx="2" fill="#DCD5F7"/>
  </svg>
);

const PersistentLoginIllustration = () => (
  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
    <style>{`
      @keyframes shieldPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }
      @keyframes checkDraw { 0%{stroke-dashoffset:60} 100%{stroke-dashoffset:0} }
      @keyframes lockOpen { 0%,60%,100%{transform:rotate(0deg)} 30%{transform:rotate(-15deg)} }
      @keyframes starPop { 0%,80%,100%{opacity:0;transform:scale(0)} 90%{opacity:1;transform:scale(1)} }
      .shield { animation: shieldPulse 2.5s ease-in-out infinite; transform-origin: 100px 90px; }
      .check  { animation: checkDraw 1s ease-out infinite alternate; stroke-dasharray: 60; }
      .lock-shackle { animation: lockOpen 3s ease-in-out infinite; transform-origin: 100px 75px; }
      .star1 { animation: starPop 3s ease-in-out infinite 0.5s; }
      .star2 { animation: starPop 3s ease-in-out infinite 1s; }
      .star3 { animation: starPop 3s ease-in-out infinite 1.5s; }
    `}</style>
    <circle cx="100" cy="100" r="78" fill="#EBE7FA" opacity="0.6"/>
    {/* Outer glow ring */}
    <circle cx="100" cy="100" r="60" fill="none" stroke="#DCD5F7" strokeWidth="3" opacity="0.5"/>
    {/* Shield */}
    <g className="shield">
      <path d="M100,42 L148,62 L148,100 Q148,138 100,158 Q52,138 52,100 L52,62 Z" fill="#50638F"/>
      <path d="M100,50 L140,67 L140,100 Q140,130 100,148 Q60,130 60,100 L60,67 Z" fill="#6E84B8"/>
      {/* Checkmark */}
      <polyline className="check" points="78,100 94,116 124,84" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
    {/* Stars */}
    <g className="star1"><polygon points="40,50 43,58 51,58 45,63 47,71 40,66 33,71 35,63 29,58 37,58" fill="#DCD5F7" transform="scale(0.7) translate(20,20)"/></g>
    <g className="star2"><polygon points="165,40 167,46 173,46 168,50 170,56 165,52 160,56 162,50 157,46 163,46" fill="#50638F"/></g>
    <g className="star3"><polygon points="30,150 32,156 38,156 33,160 35,166 30,162 25,166 27,160 22,156 28,156" fill="#DCD5F7"/></g>
    {/* Device cards at bottom */}
    <rect x="30" y="162" width="40" height="26" rx="6" fill="white" opacity="0.9"/>
    <rect x="80" y="162" width="40" height="26" rx="6" fill="white" opacity="0.9"/>
    <rect x="130" y="162" width="40" height="26" rx="6" fill="white" opacity="0.9"/>
    {/* Phone icon */}
    <rect x="38" y="166" width="12" height="18" rx="3" fill="#50638F" opacity="0.3"/>
    <rect x="40" y="168" width="8" height="12" rx="1" fill="#50638F" opacity="0.5"/>
    {/* Laptop icon */}
    <rect x="85" y="168" width="30" height="14" rx="2" fill="#50638F" opacity="0.3"/>
    <rect x="83" y="182" width="34" height="2" rx="1" fill="#50638F" opacity="0.4"/>
    {/* Tablet icon */}
    <rect x="136" y="165" width="28" height="20" rx="3" fill="#50638F" opacity="0.3"/>
    <rect x="138" y="167" width="24" height="14" rx="1" fill="#50638F" opacity="0.5"/>
    {/* Green tick on each */}
    {[[44,166],[95,166],[145,166]].map(([x,y], i) => (
      <circle key={i} cx={x} cy={y} r="6" fill="#10B981"/>
    ))}
    {[[44,166],[95,166],[145,166]].map(([x,y], i) => (
      <polyline key={i} points={`${x-3},${y} ${x-1},${y+2} ${x+3},${y-2}`} fill="none" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    ))}
  </svg>
);

// ── Slide data ────────────────────────────────────────────────────────────────

const SLIDES = [
  {
    id: 0,
    Illustration: OwlIllustration,
    accent: "#50638F",
    bg: "from-[#EBE7FA] to-[#DCD5F7]",
    darkBg: "dark:from-[#1C2033] dark:to-[#232840]",
    chip: "Welcome",
    title: "Welcome to Murmur",
    subtitle: "Encrypted, real-time messaging that whispers just to you — private, fast, and always secure.",
  },
  {
    id: 1,
    Illustration: QRIllustration,
    accent: "#6E84B8",
    bg: "from-[#EBE7FA] to-[#E0DCF5]",
    darkBg: "dark:from-[#1C2033] dark:to-[#252B40]",
    chip: "Connect",
    title: "QR Friend Connect",
    subtitle: "Scan a QR code to add friends instantly — no need to remember long usernames.",
  },
  {
    id: 2,
    Illustration: CallsIllustration,
    accent: "#50638F",
    bg: "from-[#E8E6F5] to-[#DCD5F7]",
    darkBg: "dark:from-[#1C2033] dark:to-[#232840]",
    chip: "Calls",
    title: "Crystal-Clear Calls",
    subtitle: "HD voice and video calls, encrypted end-to-end. Stay close, wherever you are.",
  },
  {
    id: 3,
    Illustration: ThemeIllustration,
    accent: "#7B6FAA",
    bg: "from-[#F1F0F6] to-[#EBE7FA]",
    darkBg: "dark:from-[#1C2033] dark:to-[#1E2235]",
    chip: "Themes",
    title: "Your Style, Your Way",
    subtitle: "Switch light and dark modes, pick bubble colours, and set custom wallpapers.",
  },
  {
    id: 4,
    Illustration: LocationIllustration,
    accent: "#50638F",
    bg: "from-[#E8E6F5] to-[#DCD5F7]",
    darkBg: "dark:from-[#1C2033] dark:to-[#232840]",
    chip: "Location",
    title: "Share Your World",
    subtitle: "Drop a pinpoint or broadcast your live position to friends — in real-time.",
  },
  {
    id: 5,
    Illustration: PersistentLoginIllustration,
    accent: "#50638F",
    bg: "from-[#EBE7FA] to-[#DCD5F7]",
    darkBg: "dark:from-[#1C2033] dark:to-[#232840]",
    chip: "Security",
    title: "Stay Signed In",
    subtitle: "Your session persists across app restarts — secure, seamless, and always ready.",
  },
];

// ── Component ─────────────────────────────────────────────────────────────────

const Onboarding = () => {
  const navigate = useNavigate();
  const { authUser, completeOnboarding } = useAuth();

  const [current, setCurrent] = useState(0);
  const [animDir, setAnimDir] = useState(""); // "left" | "right"
  const [animating, setAnimating] = useState(false);

  // Redirect if already completed
  useEffect(() => {
    if (authUser?.onboardingCompleted) {
      navigate("/dashboard", { replace: true });
    }
  }, [authUser, navigate]);

  const goTo = useCallback((index) => {
    if (animating || index === current) return;
    setAnimDir(index > current ? "left" : "right");
    setAnimating(true);
    setTimeout(() => {
      setCurrent(index);
      setAnimating(false);
    }, 280);
  }, [animating, current]);

  const next = () => {
    if (current < SLIDES.length - 1) goTo(current + 1);
  };

  const prev = () => {
    if (current > 0) goTo(current - 1);
  };

  const finish = async () => {
    await completeOnboarding();
    navigate("/dashboard", { replace: true });
  };

  const slide = SLIDES[current];
  const isLast = current === SLIDES.length - 1;

  return (
    <div className={`min-h-screen w-full flex flex-col items-center justify-center bg-gradient-to-br ${slide.bg} ${slide.darkBg} transition-all duration-500 p-4 relative overflow-hidden`}>
      {/* Animated background blobs */}
      <div
        className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full opacity-30 blur-3xl pointer-events-none transition-colors duration-500"
        style={{ background: `radial-gradient(circle, ${slide.accent}44, transparent)` }}
      />
      <div
        className="absolute bottom-[-10%] right-[-10%] w-[40vw] h-[40vw] rounded-full opacity-20 blur-3xl pointer-events-none transition-colors duration-500"
        style={{ background: `radial-gradient(circle, #DCD5F7, transparent)` }}
      />

      {/* Skip button */}
      {!isLast && (
        <button
          onClick={finish}
          className="absolute top-5 right-5 z-20 flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/50 dark:bg-dark-surface/50 backdrop-blur-sm text-xs font-semibold text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main transition-colors border border-white/60 dark:border-dark-border/60"
        >
          <X className="w-3.5 h-3.5" /> Skip
        </button>
      )}

      {/* Card */}
      <div className="w-full max-w-sm relative z-10">
        {/* Illustration area */}
        <div
          className="relative h-56 sm:h-64 w-full mb-6"
          style={{
            transition: "opacity 0.28s ease, transform 0.28s ease",
            opacity: animating ? 0 : 1,
            transform: animating
              ? `translateX(${animDir === "left" ? "-30px" : "30px"})`
              : "translateX(0)",
          }}
        >
          <slide.Illustration />
        </div>

        {/* Text block */}
        <div
          className="text-center px-2"
          style={{
            transition: "opacity 0.28s ease, transform 0.28s ease",
            opacity: animating ? 0 : 1,
            transform: animating
              ? `translateY(${animDir === "left" ? "12px" : "-12px"})`
              : "translateY(0)",
          }}
        >
          <span
            className="inline-block px-3 py-1 rounded-full text-xs font-bold mb-3 text-white shadow-soft-sm"
            style={{ background: slide.accent }}
          >
            {slide.chip}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-light-main dark:text-dark-main mb-3 leading-tight">
            {slide.title}
          </h1>
          <p className="text-sm sm:text-base text-light-muted dark:text-dark-muted leading-relaxed max-w-xs mx-auto">
            {slide.subtitle}
          </p>
        </div>

        {/* Dot indicators */}
        <div className="flex items-center justify-center gap-2 mt-8 mb-6">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              onClick={() => goTo(i)}
              className="transition-all duration-300 rounded-full"
              style={{
                width: i === current ? "24px" : "8px",
                height: "8px",
                background: i === current ? slide.accent : "#DCD5F7",
                opacity: i === current ? 1 : 0.6,
              }}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>

        {/* Navigation buttons */}
        <div className="flex items-center gap-3">
          {current > 0 ? (
            <button
              onClick={prev}
              className="flex items-center justify-center w-12 h-12 rounded-2xl bg-white/70 dark:bg-dark-surface/70 backdrop-blur-sm border border-white/60 dark:border-dark-border/60 text-light-muted dark:text-dark-muted hover:text-light-main dark:hover:text-dark-main transition-colors shadow-soft flex-shrink-0"
              aria-label="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="w-12 flex-shrink-0" />
          )}

          {isLast ? (
            <button
              onClick={finish}
              className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-white shadow-soft-md transition-all active:scale-[0.98]"
              style={{ background: slide.accent }}
            >
              Get Started 🎉
            </button>
          ) : (
            <button
              onClick={next}
              className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-white shadow-soft-md transition-all active:scale-[0.98] flex items-center justify-center gap-2"
              style={{ background: slide.accent }}
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Step counter */}
        <p className="text-center text-xs text-light-muted dark:text-dark-muted mt-4">
          {current + 1} of {SLIDES.length}
        </p>
      </div>
    </div>
  );
};

export default Onboarding;
