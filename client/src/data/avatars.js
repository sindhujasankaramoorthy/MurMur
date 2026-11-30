// client/src/data/avatars.js — shared animated preset avatars

export const PRESET_AVATARS = [
  {
    id: "fox",
    bg: "#FF6B35",
    label: "Fox",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes earWiggle{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-8deg)}}@keyframes eyeBlink{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(0.1)}}@keyframes tailWag{0%,100%{transform:rotate(-15deg)}50%{transform:rotate(15deg)}}.ear{animation:earWiggle 2s ease-in-out infinite;transform-origin:50% 100%}.eye{animation:eyeBlink 3s ease-in-out infinite;transform-origin:center}.tail{animation:tailWag 1.5s ease-in-out infinite;transform-origin:20% 50%}</style><circle cx="50" cy="50" r="50" fill="#FF6B35"/><g class="tail"><ellipse cx="22" cy="68" rx="10" ry="18" fill="#FF8C5A" transform="rotate(-30,22,68)"/><ellipse cx="22" cy="68" rx="5" ry="10" fill="white" transform="rotate(-30,22,68)"/></g><ellipse cx="50" cy="58" rx="22" ry="20" fill="#FF8C5A"/><ellipse cx="50" cy="62" rx="14" ry="12" fill="#FDD9C4"/><circle cx="50" cy="40" r="20" fill="#FF6B35"/><g class="ear" style="transform-origin:35px 25px"><polygon points="30,30 22,8 40,25" fill="#FF6B35"/><polygon points="31,28 25,12 38,26" fill="#FF4040"/></g><g class="ear" style="transform-origin:65px 25px"><polygon points="70,30 78,8 60,25" fill="#FF6B35"/><polygon points="69,28 75,12 62,26" fill="#FF4040"/></g><ellipse cx="50" cy="45" rx="16" ry="14" fill="#FDD9C4"/><g class="eye"><circle cx="43" cy="40" r="5" fill="#2C1810"/><circle cx="57" cy="40" r="5" fill="#2C1810"/><circle cx="45" cy="38" r="1.5" fill="white"/><circle cx="59" cy="38" r="1.5" fill="white"/></g><ellipse cx="50" cy="47" rx="4" ry="2.5" fill="#FF4040"/><path d="M46,50 Q50,54 54,50" fill="none" stroke="#2C1810" stroke-width="1.5" stroke-linecap="round"/></svg>`
  },
  {
    id: "cat",
    bg: "#7B68EE",
    label: "Cat",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes catBlink{0%,88%,100%{transform:scaleY(1)}94%{transform:scaleY(0.05)}}@keyframes whiskerTwitch{0%,100%{transform:rotate(0deg)}50%{transform:rotate(3deg)}}@keyframes purr{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}.eye{animation:catBlink 4s ease-in-out infinite;transform-origin:center}.w1{animation:whiskerTwitch 2s ease-in-out infinite;transform-origin:left center}.w2{animation:whiskerTwitch 2s ease-in-out infinite reverse;transform-origin:right center}.body{animation:purr 2s ease-in-out infinite}</style><circle cx="50" cy="50" r="50" fill="#7B68EE"/><g class="body"><ellipse cx="50" cy="62" rx="22" ry="18" fill="#9B8FFF"/><circle cx="50" cy="42" r="22" fill="#7B68EE"/><polygon points="32,24 24,4 42,22" fill="#7B68EE"/><polygon points="33,23 27,8 40,21" fill="#FFB3C6"/><polygon points="68,24 76,4 58,22" fill="#7B68EE"/><polygon points="67,23 73,8 60,21" fill="#FFB3C6"/><ellipse cx="50" cy="46" rx="15" ry="13" fill="#9B8FFF" opacity="0.5"/><g class="eye"><ellipse cx="42" cy="41" rx="6" ry="6" fill="#1A1A2E"/><ellipse cx="58" cy="41" rx="6" ry="6" fill="#1A1A2E"/><ellipse cx="42" cy="41" rx="2" ry="4" fill="#6EC6FF"/><ellipse cx="58" cy="41" rx="2" ry="4" fill="#6EC6FF"/><circle cx="43" cy="39" r="1.5" fill="white"/><circle cx="59" cy="39" r="1.5" fill="white"/></g><ellipse cx="50" cy="49" rx="3" ry="2" fill="#FFB3C6"/><path d="M47,51 Q50,55 53,51" fill="none" stroke="#4A4A6A" stroke-width="1.5" stroke-linecap="round"/><line class="w1" x1="28" y1="48" x2="44" y2="50" stroke="white" stroke-width="1.2" opacity="0.8"/><line class="w1" x1="27" y1="51" x2="44" y2="52" stroke="white" stroke-width="1.2" opacity="0.8"/><line class="w2" x1="72" y1="48" x2="56" y2="50" stroke="white" stroke-width="1.2" opacity="0.8"/><line class="w2" x1="73" y1="51" x2="56" y2="52" stroke="white" stroke-width="1.2" opacity="0.8"/></g></svg>`
  },
  {
    id: "panda",
    bg: "#4CAF82",
    label: "Panda",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes pandaBlink{0%,85%,100%{transform:scaleY(1)}92%{transform:scaleY(0.1)}}@keyframes pandaChew{0%,100%{transform:translateY(0) scaleX(1)}50%{transform:translateY(1px) scaleX(1.05)}}.eye{animation:pandaBlink 3.5s ease-in-out infinite;transform-origin:center}.mouth{animation:pandaChew 2s ease-in-out infinite}</style><circle cx="50" cy="50" r="50" fill="#4CAF82"/><ellipse cx="50" cy="60" rx="24" ry="22" fill="white"/><circle cx="50" cy="40" r="22" fill="white"/><ellipse cx="38" cy="33" rx="10" ry="10" fill="#2C2C2C"/><ellipse cx="62" cy="33" rx="10" ry="10" fill="#2C2C2C"/><circle cx="38" cy="28" r="4" fill="#4CAF82" opacity="0.4"/><circle cx="62" cy="28" r="4" fill="#4CAF82" opacity="0.4"/><g class="eye"><circle cx="40" cy="39" r="6" fill="#1A1A1A"/><circle cx="60" cy="39" r="6" fill="#1A1A1A"/><circle cx="42" cy="37" r="2" fill="white"/><circle cx="62" cy="37" r="2" fill="white"/></g><ellipse cx="50" cy="47" rx="4" ry="3" fill="#FFB3C6"/><g class="mouth"><path d="M45,51 Q50,57 55,51" fill="none" stroke="#555" stroke-width="2" stroke-linecap="round"/></g><ellipse cx="38" cy="60" rx="6" ry="5" fill="#E8E8E8"/><ellipse cx="62" cy="60" rx="6" ry="5" fill="#E8E8E8"/></svg>`
  },
  {
    id: "bunny",
    bg: "#FF69B4",
    label: "Bunny",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes earFlop{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-10deg)}}@keyframes noseSniff{0%,100%{transform:scale(1)}50%{transform:scale(1.3)}}@keyframes bunnyBlink{0%,88%,100%{transform:scaleY(1)}94%{transform:scaleY(0.1)}}.earL{animation:earFlop 2s ease-in-out infinite;transform-origin:48px 28px}.earR{animation:earFlop 2s ease-in-out infinite reverse;transform-origin:52px 28px}.nose{animation:noseSniff 1.5s ease-in-out infinite}.eye{animation:bunnyBlink 3s ease-in-out infinite;transform-origin:center}</style><circle cx="50" cy="50" r="50" fill="#FF69B4"/><g class="earL"><ellipse cx="38" cy="20" rx="8" ry="18" fill="white"/><ellipse cx="38" cy="20" rx="4" ry="13" fill="#FFB3C6"/></g><g class="earR"><ellipse cx="62" cy="20" rx="8" ry="18" fill="white"/><ellipse cx="62" cy="20" rx="4" ry="13" fill="#FFB3C6"/></g><ellipse cx="50" cy="60" rx="22" ry="20" fill="white"/><circle cx="50" cy="44" r="22" fill="white"/><ellipse cx="50" cy="58" rx="13" ry="11" fill="#FFE4F0"/><g class="eye"><circle cx="42" cy="41" r="5" fill="#2C1810"/><circle cx="58" cy="41" r="5" fill="#2C1810"/><circle cx="44" cy="39" r="1.5" fill="white"/><circle cx="60" cy="39" r="1.5" fill="white"/></g><g class="nose"><ellipse cx="50" cy="48" rx="3.5" ry="2.5" fill="#FF69B4"/></g><path d="M50,51 L46,54" stroke="#AAA" stroke-width="1.2" stroke-linecap="round"/><path d="M50,51 L54,54" stroke="#AAA" stroke-width="1.2" stroke-linecap="round"/><path d="M46,54 Q50,58 54,54" fill="none" stroke="#888" stroke-width="1.5" stroke-linecap="round"/></svg>`
  },
  {
    id: "frog",
    bg: "#56C271",
    label: "Frog",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes frogBlink{0%,80%,100%{transform:scaleY(1)}90%{transform:scaleY(0.1)}}@keyframes frogBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}.eye{animation:frogBlink 3s ease-in-out infinite;transform-origin:center}.body{animation:frogBounce 2s ease-in-out infinite}</style><circle cx="50" cy="50" r="50" fill="#56C271"/><g class="body"><ellipse cx="50" cy="62" rx="26" ry="22" fill="#6ED685"/><ellipse cx="50" cy="45" rx="20" ry="20" fill="#56C271"/><circle cx="34" cy="34" r="10" fill="#6ED685"/><circle cx="66" cy="34" r="10" fill="#6ED685"/><g class="eye"><circle cx="34" cy="33" r="7" fill="#1A2E1A"/><circle cx="66" cy="33" r="7" fill="#1A2E1A"/><circle cx="36" cy="31" r="2.5" fill="white"/><circle cx="68" cy="31" r="2.5" fill="white"/></g><ellipse cx="50" cy="55" rx="18" ry="10" fill="#8AEAA0" opacity="0.5"/><ellipse cx="50" cy="49" rx="4" ry="3" fill="#4CAF82"/><path d="M40,56 Q50,65 60,56" fill="#FF6B6B" stroke="#CC4444" stroke-width="1"/><ellipse cx="50" cy="57" rx="8" ry="4" fill="#FF6B6B"/></g></svg>`
  },
  {
    id: "lion",
    bg: "#F5A623",
    label: "Lion",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes manePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}@keyframes lionBlink{0%,85%,100%{transform:scaleY(1)}92%{transform:scaleY(0.1)}}@keyframes roar{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.08)}}.mane{animation:manePulse 2s ease-in-out infinite;transform-origin:center}.eye{animation:lionBlink 4s ease-in-out infinite;transform-origin:center}.mouth{animation:roar 3s ease-in-out infinite;transform-origin:50% 100%}</style><circle cx="50" cy="50" r="50" fill="#F5A623"/><g class="mane"><ellipse cx="78" cy="50" rx="7" ry="12" fill="#C47A0A" transform="rotate(0,78,50)"/><ellipse cx="74" cy="64" rx="7" ry="12" fill="#C47A0A" transform="rotate(30,74,64)"/><ellipse cx="64" cy="74" rx="7" ry="12" fill="#C47A0A" transform="rotate(60,64,74)"/><ellipse cx="50" cy="78" rx="7" ry="12" fill="#C47A0A" transform="rotate(90,50,78)"/><ellipse cx="36" cy="74" rx="7" ry="12" fill="#C47A0A" transform="rotate(120,36,74)"/><ellipse cx="26" cy="64" rx="7" ry="12" fill="#C47A0A" transform="rotate(150,26,64)"/><ellipse cx="22" cy="50" rx="7" ry="12" fill="#C47A0A" transform="rotate(180,22,50)"/><ellipse cx="26" cy="36" rx="7" ry="12" fill="#C47A0A" transform="rotate(210,26,36)"/><ellipse cx="36" cy="26" rx="7" ry="12" fill="#C47A0A" transform="rotate(240,36,26)"/><ellipse cx="50" cy="22" rx="7" ry="12" fill="#C47A0A" transform="rotate(270,50,22)"/><ellipse cx="64" cy="26" rx="7" ry="12" fill="#C47A0A" transform="rotate(300,64,26)"/><ellipse cx="74" cy="36" rx="7" ry="12" fill="#C47A0A" transform="rotate(330,74,36)"/></g><circle cx="50" cy="50" r="22" fill="#F5C842"/><ellipse cx="50" cy="55" rx="13" ry="10" fill="#E8B830"/><g class="eye"><circle cx="43" cy="45" r="5" fill="#5C3A00"/><circle cx="57" cy="45" r="5" fill="#5C3A00"/><circle cx="45" cy="43" r="1.5" fill="white"/><circle cx="59" cy="43" r="1.5" fill="white"/></g><ellipse cx="50" cy="52" rx="5" ry="3.5" fill="#E8956D"/><g class="mouth"><path d="M44,56 Q50,62 56,56" fill="none" stroke="#8B4513" stroke-width="2" stroke-linecap="round"/></g><line x1="30" y1="52" x2="44" y2="53" stroke="#C47A0A" stroke-width="1" opacity="0.6"/><line x1="30" y1="55" x2="44" y2="55" stroke="#C47A0A" stroke-width="1" opacity="0.6"/><line x1="70" y1="52" x2="56" y2="53" stroke="#C47A0A" stroke-width="1" opacity="0.6"/><line x1="70" y1="55" x2="56" y2="55" stroke="#C47A0A" stroke-width="1" opacity="0.6"/></svg>`
  },
  {
    id: "penguin",
    bg: "#3D5AFE",
    label: "Penguin",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes waddle{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}@keyframes penguinBlink{0%,88%,100%{transform:scaleY(1)}94%{transform:scaleY(0.05)}}.body{animation:waddle 1.5s ease-in-out infinite;transform-origin:50% 70%}.eye{animation:penguinBlink 3s ease-in-out infinite;transform-origin:center}</style><circle cx="50" cy="50" r="50" fill="#3D5AFE"/><g class="body"><ellipse cx="50" cy="62" rx="22" ry="24" fill="#1A1A2E"/><ellipse cx="50" cy="65" rx="14" ry="16" fill="white"/><circle cx="50" cy="40" r="20" fill="#1A1A2E"/><ellipse cx="50" cy="45" rx="12" ry="11" fill="white"/><g class="eye"><circle cx="43" cy="38" r="5" fill="white"/><circle cx="57" cy="38" r="5" fill="white"/><circle cx="43" cy="38" r="3" fill="#1A1A2E"/><circle cx="57" cy="38" r="3" fill="#1A1A2E"/><circle cx="44" cy="37" r="1" fill="white"/><circle cx="58" cy="37" r="1" fill="white"/></g><polygon points="50,46 46,50 54,50" fill="#FF9800"/><ellipse cx="30" cy="58" rx="6" ry="12" fill="#1A1A2E" transform="rotate(15,30,58)"/><ellipse cx="70" cy="58" rx="6" ry="12" fill="#1A1A2E" transform="rotate(-15,70,58)"/><ellipse cx="42" cy="78" rx="6" ry="4" fill="#FF9800"/><ellipse cx="58" cy="78" rx="6" ry="4" fill="#FF9800"/></g></svg>`
  },
  {
    id: "bear",
    bg: "#8B5E3C",
    label: "Bear",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes bearBlink{0%,85%,100%{transform:scaleY(1)}92%{transform:scaleY(0.08)}}@keyframes bearSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}.eye{animation:bearBlink 3.5s ease-in-out infinite;transform-origin:center}.body{animation:bearSway 3s ease-in-out infinite;transform-origin:50% 60%}</style><circle cx="50" cy="50" r="50" fill="#8B5E3C"/><g class="body"><circle cx="34" cy="30" r="11" fill="#A0724D"/><circle cx="66" cy="30" r="11" fill="#A0724D"/><circle cx="34" cy="30" r="6" fill="#8B5E3C"/><circle cx="66" cy="30" r="6" fill="#8B5E3C"/><ellipse cx="50" cy="60" rx="24" ry="22" fill="#A0724D"/><circle cx="50" cy="42" r="22" fill="#A0724D"/><ellipse cx="50" cy="50" rx="14" ry="12" fill="#C49A78"/><g class="eye"><circle cx="42" cy="40" r="5.5" fill="#2C1810"/><circle cx="58" cy="40" r="5.5" fill="#2C1810"/><circle cx="44" cy="38" r="2" fill="white"/><circle cx="60" cy="38" r="2" fill="white"/></g><ellipse cx="50" cy="49" rx="5" ry="3.5" fill="#8B5E3C"/><path d="M45,52 Q50,57 55,52" fill="none" stroke="#5C3A20" stroke-width="1.5" stroke-linecap="round"/></g></svg>`
  },
  {
    id: "owl",
    bg: "#50638F",
    label: "Owl",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes owlFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@keyframes owlBlink{0%,88%,100%{transform:scaleY(1)}94%{transform:scaleY(0.08)}}.body{animation:owlFloat 2s ease-in-out infinite}.eye{animation:owlBlink 3s ease-in-out infinite;transform-origin:center}</style><circle cx="50" cy="50" r="50" fill="#50638F"/><g class="body"><ellipse cx="36" cy="58" rx="10" ry="20" fill="#6E84B8" opacity="0.85"/><ellipse cx="64" cy="58" rx="10" ry="20" fill="#6E84B8" opacity="0.85"/><ellipse cx="50" cy="62" rx="22" ry="24" fill="#50638F"/><ellipse cx="50" cy="65" rx="14" ry="16" fill="#DCD5F7" opacity="0.5"/><circle cx="50" cy="38" r="20" fill="#50638F"/><polygon points="38,22 30,6 46,20" fill="#3D5078"/><polygon points="62,22 70,6 54,20" fill="#3D5078"/><circle cx="40" cy="37" r="8" fill="white"/><circle cx="60" cy="37" r="8" fill="white"/><g class="eye"><circle cx="40" cy="37" r="5" fill="#1A1A2E"/><circle cx="60" cy="37" r="5" fill="#1A1A2E"/><circle cx="42" cy="35" r="1.5" fill="white"/><circle cx="62" cy="35" r="1.5" fill="white"/></g><polygon points="50,42 46,48 54,48" fill="#E8A844"/></g></svg>`
  },
  {
    id: "dragon",
    bg: "#E84393",
    label: "Dragon",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes dragonGlow{0%,100%{opacity:1}50%{opacity:0.6}}@keyframes dragonBlink{0%,85%,100%{transform:scaleY(1)}92%{transform:scaleY(0.1)}}@keyframes hornGlow{0%,100%{fill:#FF6B9D}50%{fill:#FFD700}}.fire{animation:dragonGlow 1s ease-in-out infinite}.eye{animation:dragonBlink 3s ease-in-out infinite;transform-origin:center}.horn{animation:hornGlow 2s ease-in-out infinite}</style><circle cx="50" cy="50" r="50" fill="#E84393"/><polygon class="horn" points="38,20 32,2 44,18"/><polygon class="horn" points="62,20 68,2 56,18"/><ellipse cx="50" cy="60" rx="24" ry="22" fill="#FF6BB5"/><circle cx="50" cy="42" r="22" fill="#E84393"/><ellipse cx="50" cy="50" rx="14" ry="12" fill="#FF9ED4" opacity="0.5"/><g class="eye"><ellipse cx="42" cy="39" rx="6" ry="6" fill="#FFD700"/><ellipse cx="58" cy="39" rx="6" ry="6" fill="#FFD700"/><ellipse cx="42" cy="39" rx="2.5" ry="4" fill="#1A1A1A"/><ellipse cx="58" cy="39" rx="2.5" ry="4" fill="#1A1A1A"/><circle cx="43" cy="37" r="1.5" fill="white"/><circle cx="59" cy="37" r="1.5" fill="white"/></g><ellipse cx="50" cy="49" rx="4" ry="3" fill="#FFB3D4"/><g class="fire"><path d="M44,53 Q46,50 50,55 Q54,50 56,53 Q53,60 50,58 Q47,60 44,53Z" fill="#FF6600" opacity="0.9"/><path d="M46,54 Q48,52 50,56 Q52,52 54,54 Q52,58 50,57 Q48,58 46,54Z" fill="#FFD700"/></g></svg>`
  },
  {
    id: "koala",
    bg: "#78909C",
    label: "Koala",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes koalaBlink{0%,88%,100%{transform:scaleY(1)}94%{transform:scaleY(0.1)}}@keyframes earWobble{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-6deg)}}.eye{animation:koalaBlink 3.5s ease-in-out infinite;transform-origin:center}.earL{animation:earWobble 3s ease-in-out infinite;transform-origin:center}.earR{animation:earWobble 3s ease-in-out infinite reverse;transform-origin:center}</style><circle cx="50" cy="50" r="50" fill="#78909C"/><g class="earL"><circle cx="28" cy="26" r="14" fill="#90A4AE"/><circle cx="28" cy="26" r="8" fill="#78909C"/></g><g class="earR"><circle cx="72" cy="26" r="14" fill="#90A4AE"/><circle cx="72" cy="26" r="8" fill="#78909C"/></g><ellipse cx="50" cy="60" rx="24" ry="22" fill="#90A4AE"/><circle cx="50" cy="42" r="22" fill="#90A4AE"/><ellipse cx="50" cy="50" rx="14" ry="12" fill="#CFD8DC" opacity="0.6"/><g class="eye"><circle cx="42" cy="40" r="5" fill="#2C3E50"/><circle cx="58" cy="40" r="5" fill="#2C3E50"/><circle cx="44" cy="38" r="1.5" fill="white"/><circle cx="60" cy="38" r="1.5" fill="white"/></g><ellipse cx="50" cy="49" rx="7" ry="5" fill="#5D6D7E"/><ellipse cx="50" cy="50" rx="5" ry="3.5" fill="#4A5568"/><path d="M45,53 Q50,58 55,53" fill="none" stroke="#37474F" stroke-width="1.5" stroke-linecap="round"/></svg>`
  },
  {
    id: "alien",
    bg: "#00BCD4",
    label: "Alien",
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>@keyframes alienPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}@keyframes eyeGlow{0%,100%{fill:#00FF9F}50%{fill:#00E5FF}}@keyframes antennaWave{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}.body{animation:alienPulse 2s ease-in-out infinite;transform-origin:50% 55%}.eye{animation:eyeGlow 2s ease-in-out infinite}.ant{animation:antennaWave 1.5s ease-in-out infinite;transform-origin:50% 20%}</style><circle cx="50" cy="50" r="50" fill="#00BCD4"/><g class="body"><ellipse cx="50" cy="62" rx="22" ry="20" fill="#26C6DA"/><ellipse cx="50" cy="44" rx="22" ry="24" fill="#00BCD4"/><g class="ant"><line x1="50" y1="22" x2="50" y2="8" stroke="#00BCD4" stroke-width="2"/><circle cx="50" cy="6" r="4" fill="#00FF9F"/></g><ellipse cx="50" cy="50" rx="16" ry="12" fill="#26C6DA" opacity="0.5"/><g class="eye"><ellipse cx="38" cy="42" rx="9" ry="10" fill="#003344"/><ellipse cx="62" cy="42" rx="9" ry="10" fill="#003344"/><ellipse cx="38" cy="42" rx="6" ry="7" fill="#00FF9F"/><ellipse cx="62" cy="42" rx="6" ry="7" fill="#00FF9F"/><ellipse cx="38" cy="42" rx="2" ry="3" fill="#001A22"/><ellipse cx="62" cy="42" rx="2" ry="3" fill="#001A22"/><circle cx="39" cy="40" r="1.5" fill="white" opacity="0.6"/><circle cx="63" cy="40" r="1.5" fill="white" opacity="0.6"/></g><path d="M42,56 Q50,62 58,56" fill="none" stroke="#00FF9F" stroke-width="2" stroke-linecap="round"/><line x1="34" y1="52" x2="40" y2="54" stroke="#00E5FF" stroke-width="1.2"/><line x1="34" y1="55" x2="40" y2="56" stroke="#00E5FF" stroke-width="1.2"/><line x1="66" y1="52" x2="60" y2="54" stroke="#00E5FF" stroke-width="1.2"/><line x1="66" y1="55" x2="60" y2="56" stroke="#00E5FF" stroke-width="1.2"/></g></svg>`
  },
];

// Convert a preset avatar to a PNG data-URL for display / upload
export const presetToDataUrl = (av) =>
  new Promise((resolve) => {
    const blob = new Blob([av.svg], { type: "image/svg+xml" });
    const url  = URL.createObjectURL(blob);
    const img  = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 400; canvas.height = 400;
      canvas.getContext("2d").drawImage(img, 0, 0, 400, 400);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.src = url;
  });

// Convert a preset avatar to a PNG Blob for FormData file upload
export const presetToBlob = (av) =>
  new Promise((resolve) => {
    const blob = new Blob([av.svg], { type: "image/svg+xml" });
    const url  = URL.createObjectURL(blob);
    const img  = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 400; canvas.height = 400;
      canvas.getContext("2d").drawImage(img, 0, 0, 400, 400);
      URL.revokeObjectURL(url);
      canvas.toBlob(resolve, "image/png");
    };
    img.src = url;
  });
