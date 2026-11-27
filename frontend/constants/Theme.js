import Colors from './Colors';

export const Fonts = {
  serifRegular: 'PlayfairDisplay_400Regular',
  serifMedium: 'PlayfairDisplay_500Medium',
  serifSemiBold: 'PlayfairDisplay_600SemiBold',
  serifBold: 'PlayfairDisplay_700Bold',
  serifItalic: 'PlayfairDisplay_400Regular_Italic',
  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

export const Typography = {
  display: {
    fontFamily: Fonts.serifBold,
    fontSize: 32,
    lineHeight: 40,
    color: Colors.textDark,
    letterSpacing: -0.3,
  },
  h1: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 26,
    lineHeight: 34,
    color: Colors.textDark,
    letterSpacing: -0.2,
  },
  h2: {
    fontFamily: Fonts.serifSemiBold,
    fontSize: 21,
    lineHeight: 28,
    color: Colors.textDark,
  },
  h3: {
    fontFamily: Fonts.serifMedium,
    fontSize: 18,
    lineHeight: 24,
    color: Colors.textDark,
  },
  body: {
    fontFamily: Fonts.sansRegular,
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textDark,
  },
  bodySmall: {
    fontFamily: Fonts.sansRegular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
  },
  label: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: Colors.warmBrown,
  },
  button: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: 0.4,
  },
};

export const Shadows = {
  subtle: {
    shadowColor: '#242820',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  card: {
    shadowColor: '#24352B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
};

export default {
  Colors,
  Fonts,
  Spacing,
  Radius,
  Typography,
  Shadows,
};
