import { create } from "zustand";
import type { AppNotification, Team } from "@/lib/types";

interface ZustandState {
  coins: number;
  reliability: number;
  notifications: AppNotification[];
  teams: Team[];
  
  setCoins: (coins: number) => void;
  setReliability: (reliability: number) => void;
  setNotifications: (notifications: AppNotification[]) => void;
  setTeams: (teams: Team[]) => void;
  
  addNotification: (notif: AppNotification) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (userId: string) => void;
}

export const useZustandStore = create<ZustandState>((set) => ({
  coins: 0,
  reliability: 100,
  notifications: [],
  teams: [],
  
  setCoins: (coins) => set({ coins }),
  setReliability: (reliability) => set({ reliability }),
  setNotifications: (notifications) => set({ notifications }),
  setTeams: (teams) => set({ teams }),
  
  addNotification: (notif) => set((state) => ({
    notifications: [notif, ...state.notifications]
  })),
  
  markNotificationRead: (id) => set((state) => ({
    notifications: state.notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    )
  })),
  
  markAllNotificationsRead: (userId) => set((state) => ({
    notifications: state.notifications.map((n) =>
      n.user_id === userId ? { ...n, read: true } : n
    )
  })),
}));
