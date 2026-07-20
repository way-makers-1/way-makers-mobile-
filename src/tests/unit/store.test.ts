import { describe, it, expect, beforeEach } from "vitest";

// Mock localStorage fully
const localStorageMock = (() => {
  let storeObj: Record<string, string> = {};
  return {
    getItem: (key: string) => storeObj[key] || null,
    setItem: (key: string, value: string) => {
      storeObj[key] = value.toString();
    },
    clear: () => {
      storeObj = {};
    },
    removeItem: (key: string) => {
      delete storeObj[key];
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  writable: true,
});

import {
  initializeStore,
  getStoreUsers,
  getStoreTeams,
  getStoreTasks,
  updateStoreUser,
  addStoreCoinEntry,
} from "../../lib/data/store";

describe("Local Storage Database Store tests", () => {
  beforeEach(() => {
    localStorageMock.clear();
    // Force initialization so the cleared localStorage is re-seeded
    initializeStore(true);
  });

  it("should initialize lists of mock data on first load", () => {
    const users = getStoreUsers();
    const teams = getStoreTeams();
    const tasks = getStoreTasks();

    expect(users.length).toBeGreaterThan(0);
    expect(teams.length).toBe(30); // Synced 30 teams
    expect(tasks.length).toBeGreaterThan(0);
  });

  it("should update user parameters successfully", () => {
    const users = getStoreUsers();
    const firstUser = users[0];
    expect(firstUser).toBeDefined();

    const updated = updateStoreUser(firstUser.id, { full_name: "Test User Override" });
    expect(updated?.full_name).toBe("Test User Override");

    // Verify it persists in store retrieval
    const reFetched = getStoreUsers().find(u => u.id === firstUser.id);
    expect(reFetched?.full_name).toBe("Test User Override");
  });

  it("should award coins and add entry to ledger", () => {
    const users = getStoreUsers();
    const firstUser = users[0];
    const initialBalance = firstUser.coins_balance || 0;

    addStoreCoinEntry(firstUser.id, 50, "manual_admin", null, "Test award");

    const reFetched = getStoreUsers().find(u => u.id === firstUser.id);
    expect(reFetched?.coins_balance).toBe(initialBalance + 50);
  });
});
