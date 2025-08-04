
import { create } from 'zustand';
import { getReferenceFiles, getPredefinedVoices, getInitialData } from '../services/api';
import { DEFAULT_SETTINGS, type PredefinedVoice, type AppSettings, type Notification } from '../types';

interface AppState {
  referenceFiles: string[];
  predefinedVoices: PredefinedVoice[];
  settings: AppSettings | null;
  notifications: Notification[];
  fetchReferenceFiles: () => Promise<void>;
  fetchPredefinedVoices: () => Promise<void>;
  fetchInitialData: () => Promise<void>;
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: number) => void;
}

export const useStore = create<AppState>((set, get) => ({
  referenceFiles: [],
  predefinedVoices: [],
  settings: null,
  notifications: [],

  fetchReferenceFiles: async () => {
    try {
      const files = await getReferenceFiles();
      set({ referenceFiles: files });
    } catch (error) {
      console.error('Failed to fetch reference files:', error);
      get().addNotification({ message: `Error fetching reference files: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
    }
  },

  fetchPredefinedVoices: async () => {
    try {
      const voices = await getPredefinedVoices();
      set({ predefinedVoices: voices });
    } catch (error) {
      console.error('Failed to fetch predefined voices:', error);
      get().addNotification({ message: `Error fetching predefined voices: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
    }
  },
  
  fetchInitialData: async () => {
    try {
        const data = await getInitialData();
        // Merge with defaults to ensure a complete settings object, preventing crashes from missing keys.
        const fullSettings: AppSettings = {
            model: { ...DEFAULT_SETTINGS.model, ...(data.model || {}) },
            audio_processing: { ...DEFAULT_SETTINGS.audio_processing, ...(data.audio_processing || {}) },
            paths: { ...DEFAULT_SETTINGS.paths, ...(data.paths || {}) },
        };
        set({ settings: fullSettings });
    } catch (error) {
        console.error('Failed to fetch initial settings:', error);
        get().addNotification({ message: `Error fetching settings: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
        // Fallback to default settings on error to ensure app stability.
        set({ settings: DEFAULT_SETTINGS });
    }
  },

  addNotification: (notification) => {
    const id = Date.now();
    set((state) => ({ notifications: [...state.notifications, { ...notification, id }] }));
    setTimeout(() => get().removeNotification(id), notification.duration || 5000);
  },
  
  removeNotification: (id) => {
    set((state) => ({ notifications: state.notifications.filter(n => n.id !== id) }));
  },
}));