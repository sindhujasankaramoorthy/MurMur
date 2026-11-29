// client/src/data/mockFriendRequests.js

export const initialFriendRequests = [
  {
    id: "req_1",
    userId: "user_req_1",
    displayName: "Maya Lin",
    username: "maya_creates",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop&q=80",
    bio: "Motion designer • 3D animator • Coffee explorer",
    mutualFriends: 7,
    sentTime: "2 hours ago",
    type: "incoming"
  },
  {
    id: "req_2",
    userId: "user_req_2",
    displayName: "Jordan Taylor",
    username: "jordant",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=240&auto=format&fit=crop&q=80",
    bio: "Product strategist & indie hacker",
    mutualFriends: 4,
    sentTime: "Yesterday",
    type: "incoming"
  },
  {
    id: "req_3",
    userId: "user_req_3",
    displayName: "Serena Gomez",
    username: "serena_g",
    avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop&q=80",
    bio: "Photographer based in San Francisco 📷",
    mutualFriends: 11,
    sentTime: "3 days ago",
    type: "incoming"
  }
];

export const initialSentRequests = [
  {
    id: "req_sent_1",
    userId: "user_sent_1",
    displayName: "Oliver Hansen",
    username: "oliver_h",
    avatar: "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=240&auto=format&fit=crop&q=80",
    bio: "Fullstack dev & open-source enthusiast",
    sentTime: "1 day ago"
  }
];
