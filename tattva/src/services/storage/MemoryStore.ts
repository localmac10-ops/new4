import { EMPTY_SNAPSHOT, type AppSnapshot, type TattvaStore } from "./StoreTypes.ts";

/** Non-persistent store for the web preview, where SQLCipher is unavailable. */
export function createMemoryStore(initial: AppSnapshot = EMPTY_SNAPSHOT): TattvaStore {
  let state = initial;
  return {
    load: async () => state,
    saveProfile: async (profile) => {
      state = { ...state, profile };
    },
    replaceHabits: async (habits) => {
      state = { ...state, habits };
    },
    appendEvent: async (event) => {
      if (!state.events.some((e) => e.id === event.id)) {
        state = { ...state, events: [...state.events, event] };
      }
    },
    setTaperLog: async (entry) => {
      state = {
        ...state,
        taperLogs: [...state.taperLogs.filter((t) => t.dayKey !== entry.dayKey), entry],
      };
    },
    removeTaperLog: async (dayKey) => {
      state = { ...state, taperLogs: state.taperLogs.filter((t) => t.dayKey !== dayKey) };
    },
    saveSettings: async (settings) => {
      state = { ...state, settings };
    },
    replaceAll: async (snapshot) => {
      state = snapshot;
    },
    eraseAll: async () => {
      state = EMPTY_SNAPSHOT;
    },
  };
}
