import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** UI-only state. Only the sidebar preference is persisted. */
interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
    }),
    { name: 'talenteo-time-proto-ui' },
  ),
);
