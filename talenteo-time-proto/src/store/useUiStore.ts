import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** UI-only state. Only the sidebar preference is persisted. */
interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  /** A side panel is docked next to the page: the sidebar collapses to make room. */
  panelDocked: boolean;
  setPanelDocked: (docked: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      panelDocked: false,
      setPanelDocked: (panelDocked) => set({ panelDocked }),
    }),
    { name: 'talenteo-time-proto-ui', partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }) },
  ),
);
