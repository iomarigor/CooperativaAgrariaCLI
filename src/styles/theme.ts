import { CONFIG } from '../config';

export const theme = {
  colors: {
    primary: CONFIG.COLORS.primary,
    titleText: CONFIG.COLORS.titleText,
    secondaryText: CONFIG.COLORS.secondaryText,
    primaryBackground: CONFIG.COLORS.primaryBackground,
    secondaryBackground: CONFIG.COLORS.secondaryBackground,
    primaryIcon: CONFIG.COLORS.primaryIcon,
    secondaryIcon: CONFIG.COLORS.secondaryIcon,
    success: CONFIG.COLORS.success,
    error: CONFIG.COLORS.error,
    warning: CONFIG.COLORS.warning,
    info: CONFIG.COLORS.info,
    gray: CONFIG.COLORS.gray,
    lightGray: CONFIG.COLORS.lightGray,
    darkGray: CONFIG.COLORS.darkGray,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },
  borderRadius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 28,
  },
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
}; 