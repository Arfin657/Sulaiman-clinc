export const getThemeClasses = (theme: string) => {
  return {
    sidebarBg: 'bg-theme-sidebar-bg border-theme-sidebar-border',
    sidebarText: 'text-theme-sidebar-text',
    headerBg: 'bg-theme-header-bg border-theme-header-border',
    headerText: 'text-theme-header-text',
    primaryBg: 'bg-theme-primary hover:bg-theme-primary-hover text-theme-primary-contrast',
    primaryText: 'text-theme-primary-text',
    activeMenuBg: 'bg-theme-sidebar-active-bg text-theme-sidebar-active-text border-theme-sidebar-border shadow-sm',
    accentBg: 'bg-theme-accent-bg text-theme-primary-contrast',
    lightAccentBg: 'bg-theme-primary-bg text-theme-primary-text',
    border: 'border-theme-sidebar-border',
    ring: 'ring-theme-ring focus:ring-2 focus:ring-offset-2 focus:ring-theme-ring',
  };
};
