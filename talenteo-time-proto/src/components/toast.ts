import { create } from 'zustand';

export interface Toast { id: number; tone: 'success' | 'error'; title: string; text?: string }

export const useToastStore = create<{ current: Toast | null; show: (t: Omit<Toast, 'id'>) => void; hide: () => void }>((set) => ({
  current: null,
  show: (t) => set({ current: { ...t, id: Date.now() } }),
  hide: () => set({ current: null }),
}));

/** toast.success("Horaire supprimé", "« Soirée » a été supprimé.") */
export const toast = {
  success: (title: string, text?: string) => useToastStore.getState().show({ tone: 'success', title, text }),
  error: (title: string, text?: string) => useToastStore.getState().show({ tone: 'error', title, text }),
};
