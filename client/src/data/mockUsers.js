// client/src/data/mockUsers.js

export const currentUser = {
  id: "user_me",
  username: "alex_rivera",
  displayName: "Alex Rivera",
  email: "alex.rivera@murmur.app",
  phone: "+1 (555) 234-5678",
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80",
  bio: "Product designer & photography enthusiast. Always up for a quick coffee or creative chats ✨",
  status: "online",
  statusMessage: "Working on new designs 🎨",
  joinedDate: "October 2024",
  stats: {
    friends: 48,
    conversations: 24,
    mediaShared: 312
  }
};

export const SAMPLE_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=240&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=240&auto=format&fit=crop&q=80"
];

export const mockUsers = [
  {
    id: "user_1",
    username: "sophia_chen",
    displayName: "Sophia Chen",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=240&auto=format&fit=crop&q=80",
    bio: "UX Researcher @ Studio • Coffee addict ☕",
    status: "online",
    statusText: "Active now",
    lastSeen: "Just now",
    isOnline: true,
    mutualFriends: 6,
    category: "Design"
  },
  {
    id: "user_2",
    username: "marcus_vance",
    displayName: "Marcus Vance",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop&q=80",
    bio: "Sound engineer & vinyl collector 🎧",
    status: "online",
    statusText: "Active now",
    lastSeen: "2m ago",
    isOnline: true,
    mutualFriends: 12,
    category: "Music"
  },
  {
    id: "user_3",
    username: "elena_rostova",
    displayName: "Elena Rostova",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop&q=80",
    bio: "Frontend dev | Indie game lover 🎮",
    status: "offline",
    statusText: "Active 45m ago",
    lastSeen: "45m ago",
    isOnline: false,
    mutualFriends: 3,
    category: "Tech"
  },
  {
    id: "user_4",
    username: "liam_keller",
    displayName: "Liam Keller",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop&q=80",
    bio: "Architect • Cyclist • Urban sketcher 🚲",
    status: "online",
    statusText: "Active now",
    lastSeen: "Just now",
    isOnline: true,
    mutualFriends: 8,
    category: "Design"
  },
  {
    id: "user_5",
    username: "chloe_bennett",
    displayName: "Chloe Bennett",
    avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=240&auto=format&fit=crop&q=80",
    bio: "Creative Director 🌿 Plant mom",
    status: "offline",
    statusText: "Active 2h ago",
    lastSeen: "2 hours ago",
    isOnline: false,
    mutualFriends: 15,
    category: "Photography"
  },
  {
    id: "user_6",
    username: "david_kim",
    displayName: "David Kim",
    avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=240&auto=format&fit=crop&q=80",
    bio: "Filmmaker & colorist 🎬 Building MurMur",
    status: "online",
    statusText: "Active now",
    lastSeen: "Just now",
    isOnline: true,
    mutualFriends: 4,
    category: "Photography"
  },
  {
    id: "user_7",
    username: "zara_patel",
    displayName: "Zara Patel",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=240&auto=format&fit=crop&q=80",
    bio: "AI researcher & hiker 🏔️",
    status: "offline",
    statusText: "Active yesterday",
    lastSeen: "Yesterday",
    isOnline: false,
    mutualFriends: 9,
    category: "Tech"
  }
];

export const discoverableUsers = [
  ...mockUsers,
  {
    id: "disc_1",
    username: "aiden_cross",
    displayName: "Aiden Cross",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80",
    bio: "Landscape photographer traveling in Japan 🇯🇵 📸",
    status: "online",
    statusText: "Active now",
    isOnline: true,
    mutualFriends: 7,
    category: "Photography",
    location: "Tokyo, Japan",
    joinedDate: "September 2024"
  },
  {
    id: "disc_2",
    username: "maya_lin",
    displayName: "Maya Lin",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80",
    bio: "Motion designer • 3D animator • Coffee explorer ☕",
    status: "online",
    statusText: "Active now",
    isOnline: true,
    mutualFriends: 11,
    category: "Design",
    location: "Brooklyn, NY",
    joinedDate: "January 2025"
  },
  {
    id: "disc_3",
    username: "leo_santos",
    displayName: "Leo Santos",
    avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=240&auto=format&fit=crop&q=80",
    bio: "Fullstack engineer building open source tools ⚡",
    status: "offline",
    statusText: "Active 3h ago",
    isOnline: false,
    mutualFriends: 5,
    category: "Tech",
    location: "Berlin, Germany",
    joinedDate: "November 2024"
  },
  {
    id: "disc_4",
    username: "clara_monet",
    displayName: "Clara Monet",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop&q=80",
    bio: "Digital illustrator & comic book artist 🎨",
    status: "online",
    statusText: "Active now",
    isOnline: true,
    mutualFriends: 14,
    category: "Design",
    location: "Montreal, Canada",
    joinedDate: "August 2024"
  },
  {
    id: "disc_5",
    username: "julian_vance",
    displayName: "Julian Vance",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=240&auto=format&fit=crop&q=80",
    bio: "Electronic music producer & synth collector 🎹",
    status: "online",
    statusText: "Active now",
    isOnline: true,
    mutualFriends: 8,
    category: "Music",
    location: "Austin, TX",
    joinedDate: "March 2024"
  },
  {
    id: "disc_6",
    username: "nina_sorrento",
    displayName: "Nina Sorrento",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=240&auto=format&fit=crop&q=80",
    bio: "Mobile app developer & mountain runner 🏃‍♀️",
    status: "offline",
    statusText: "Active 1d ago",
    isOnline: false,
    mutualFriends: 6,
    category: "Tech",
    location: "Boulder, CO",
    joinedDate: "May 2024"
  }
];
