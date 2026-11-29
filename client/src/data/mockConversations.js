// client/src/data/mockConversations.js

const NOW = Date.now();

export const initialConversations = [
  {
    id: "conv_1",
    participantId: "user_1",
    pinned: true,
    unreadCount: 2,
    updatedAt: "11:42 AM",
    updatedAtMs: NOW - 15 * 60 * 1000,
    messages: [
      {
        id: "m_1_1",
        senderId: "user_1",
        type: "text",
        text: "Hey Alex! Did you get a chance to look at the new MurMur design specs?",
        timestamp: "10:15 AM",
        date: "Today",
        status: "read"
      },
      {
        id: "m_1_2",
        senderId: "user_me",
        type: "text",
        text: "Yes! The light & dark palette looks so clean. Loving the soft rounded aesthetic.",
        timestamp: "10:20 AM",
        date: "Today",
        status: "read"
      },
      {
        id: "m_1_3",
        senderId: "user_1",
        type: "image",
        mediaUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80",
        text: "Here is the gradient swatch I was testing for the custom chat themes!",
        timestamp: "11:38 AM",
        date: "Today",
        status: "read"
      },
      {
        id: "m_1_4",
        senderId: "user_1",
        type: "text",
        text: "What do you think? Should we include it in the wallpaper gallery?",
        timestamp: "11:42 AM",
        date: "Today",
        status: "delivered"
      }
    ]
  },
  {
    id: "conv_2",
    participantId: "user_2",
    pinned: true,
    unreadCount: 0,
    updatedAt: "10:15 AM",
    updatedAtMs: NOW - 2 * 60 * 60 * 1000,
    messages: [
      {
        id: "m_2_1",
        senderId: "user_me",
        type: "text",
        text: "Marcus! How did the podcast recording turn out yesterday?",
        timestamp: "Yesterday",
        date: "Yesterday",
        status: "read"
      },
      {
        id: "m_2_2",
        senderId: "user_2",
        type: "voice",
        voiceDuration: "0:42",
        timestamp: "Yesterday",
        date: "Yesterday",
        status: "read"
      },
      {
        id: "m_2_3",
        senderId: "user_2",
        type: "text",
        text: "Check out that snippet above! The vocal mix sounds crisp. Let's catch up later this evening.",
        timestamp: "10:15 AM",
        date: "Today",
        status: "read"
      }
    ]
  },
  {
    id: "conv_3",
    participantId: "user_3",
    pinned: false,
    unreadCount: 1,
    updatedAt: "9:05 AM",
    updatedAtMs: NOW - 3.5 * 60 * 60 * 1000,
    messages: [
      {
        id: "m_3_1",
        senderId: "user_3",
        type: "text",
        text: "Hey! Are you using Tailwind CSS v3 for the MurMur client components?",
        timestamp: "8:50 AM",
        date: "Today",
        status: "read"
      },
      {
        id: "m_3_2",
        senderId: "user_me",
        type: "text",
        text: "Yup, full Tailwind with custom color variables for seamless dark/light switching.",
        timestamp: "8:58 AM",
        date: "Today",
        status: "read"
      },
      {
        id: "m_3_3",
        senderId: "user_3",
        type: "text",
        text: "Awesome! Can you send over the typography guidelines when ready?",
        timestamp: "9:05 AM",
        date: "Today",
        status: "delivered"
      }
    ]
  },
  {
    id: "conv_4",
    participantId: "user_4",
    pinned: false,
    unreadCount: 0,
    updatedAt: "Yesterday",
    updatedAtMs: NOW - 25 * 60 * 60 * 1000,
    messages: [
      {
        id: "m_4_1",
        senderId: "user_4",
        type: "image",
        mediaUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80",
        text: "Sunday morning sketching session in the park 🌿",
        timestamp: "Yesterday",
        date: "Yesterday",
        status: "read"
      },
      {
        id: "m_4_2",
        senderId: "user_me",
        type: "text",
        text: "The perspective on that arch is stunning, Liam! Love the lighting.",
        timestamp: "Yesterday",
        date: "Yesterday",
        status: "read"
      }
    ]
  },
  {
    id: "conv_5",
    participantId: "user_5",
    pinned: false,
    unreadCount: 0,
    updatedAt: "Nov 22",
    updatedAtMs: NOW - 6 * 24 * 60 * 60 * 1000,
    messages: [
      {
        id: "m_5_1",
        senderId: "user_5",
        type: "document",
        fileName: "MurMur_Branding_Assets_v1.2.pdf",
        fileSize: "4.8 MB",
        text: "Shared the brand book and logo vectors.",
        timestamp: "Nov 22",
        date: "Nov 22",
        status: "read"
      },
      {
        id: "m_5_2",
        senderId: "user_me",
        type: "text",
        text: "Downloaded! The primary #50638F shade is very calming.",
        timestamp: "Nov 22",
        date: "Nov 22",
        status: "read"
      }
    ]
  },
  {
    id: "conv_6",
    participantId: "user_6",
    pinned: false,
    unreadCount: 0,
    updatedAt: "Nov 20",
    updatedAtMs: NOW - 8 * 24 * 60 * 60 * 1000,
    messages: [
      {
        id: "m_6_1",
        senderId: "user_6",
        type: "text",
        text: "MurMur build 1 is coming along nicely! Great job on keeping it purely focused on clean DM UX.",
        timestamp: "Nov 20",
        date: "Nov 20",
        status: "read"
      }
    ]
  }
];

export const mockConversations = initialConversations;
