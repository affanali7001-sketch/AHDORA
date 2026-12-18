/**
 * Premium redesign components (2026-12-12): the reusable building
 * blocks for the new visual language — deep navy / warm ivory,
 * emerald actions, gold accents (tokens in src/lib/theme.ts +
 * appTheme.ts). Every component reads the semantic palette via
 * usePalette(), so light and dark both work with no per-screen
 * colour code. Functionality lives in the screens; these are
 * presentation only and never invent data.
 */
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { F, type Palette } from '../lib/theme';
import { useAppTheme, usePalette } from '../lib/appTheme';
import AVATAR_1_URI from '../assets-embedded/avatar-1';
import AVATAR_2_URI from '../assets-embedded/avatar-2';
import AVATAR_3_URI from '../assets-embedded/avatar-3';
import AVATAR_4_URI from '../assets-embedded/avatar-4';

/* ------------------------------------------------------------------ */
/* PremiumCard — radius 22, padding 20, border, soft shadow            */
/* ------------------------------------------------------------------ */

export function PremiumCard({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const c = usePalette();
  const styles = makeStyles(c);
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

/* ------------------------------------------------------------------ */
/* HeroImageCard — image + dark gradient overlay + title/sub/action    */
/* ------------------------------------------------------------------ */

export function HeroImageCard({
  image,
  eyebrow,
  title,
  subtitle,
  actionLabel,
  onAction,
  onPress,
  height = 210,
  children,
  style,
}: {
  image: ImageSourcePropType;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  onPress?: () => void;
  height?: number;
  children?: ReactNode;
  style?: ViewStyle;
}) {
  const styles = makeStyles(usePalette());
  const body = (
    <ImageBackground
      source={image}
      resizeMode="cover"
      style={[styles.hero, { height }]}
      imageStyle={styles.heroImage}
    >
      <LinearGradient
        colors={['rgba(7,19,33,0.08)', 'rgba(7,19,33,0.55)', 'rgba(7,19,33,0.88)']}
        locations={[0, 0.55, 1]}
        style={styles.heroOverlay}
      >
        {eyebrow ? <Text style={styles.heroEyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.heroTitle}>{title}</Text>
        {subtitle ? <Text style={styles.heroSub}>{subtitle}</Text> : null}
        {children}
        {actionLabel && onAction ? (
          <Pressable
            onPress={onAction}
            accessibilityRole="button"
            style={({ pressed }) => [styles.heroAction, pressed && styles.pressed]}
          >
            <Text style={styles.heroActionText}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </LinearGradient>
    </ImageBackground>
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.heroWrap, pressed && styles.pressed, style]}
      >
        {body}
      </Pressable>
    );
  }
  return <View style={[styles.heroWrap, style]}>{body}</View>;
}

/* ------------------------------------------------------------------ */
/* SectionHeader                                                       */
/* ------------------------------------------------------------------ */

export function SectionHeader({
  title,
  sub,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  sub?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}) {
  const styles = makeStyles(usePalette());
  return (
    <View style={[styles.sectionHead, style]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {sub ? <Text style={styles.sectionSub}>{sub}</Text> : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.sectionAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* PrimaryButton / SecondaryButton                                     */
/* ------------------------------------------------------------------ */

function BaseButton({
  label,
  onPress,
  variant,
  disabled = false,
  busy = false,
  block = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant: 'primary' | 'secondary';
  disabled?: boolean;
  busy?: boolean;
  block?: boolean;
  style?: ViewStyle;
}) {
  const c = usePalette();
  const { animations } = useAppTheme();
  const styles = makeStyles(c);
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
      style={({ pressed }) => [
        styles.btn,
        primary ? styles.btnPrimary : styles.btnSecondary,
        block && styles.btnBlock,
        (disabled || busy) && styles.btnDisabled,
        pressed && animations && styles.pressed,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? c.onPrimary : c.teal700} />
      ) : (
        <Text style={primary ? styles.btnTextPrimary : styles.btnTextSecondary}>{label}</Text>
      )}
    </Pressable>
  );
}

export function PrimaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  block?: boolean;
  style?: ViewStyle;
}) {
  return <BaseButton {...props} variant="primary" />;
}

export function SecondaryButton(props: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  block?: boolean;
  style?: ViewStyle;
}) {
  return <BaseButton {...props} variant="secondary" />;
}

/* ------------------------------------------------------------------ */
/* ProgressRing — SVG ring, real value/max only                        */
/* ------------------------------------------------------------------ */

export function ProgressRing({
  value,
  max,
  size = 72,
  strokeWidth = 7,
  label,
  sublabel,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}) {
  const c = usePalette();
  const styles = makeStyles(c);
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.teal100} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c.teal500}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={circumference * (1 - pct)}
        />
      </Svg>
      {label ? <Text style={styles.ringLabel}>{label}</Text> : null}
      {sublabel ? <Text style={styles.ringSub}>{sublabel}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* FeatureTile                                                         */
/* ------------------------------------------------------------------ */

export function FeatureTile({
  icon,
  label,
  sub,
  onPress,
  style,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  sub?: string;
  onPress?: () => void;
  style?: ViewStyle;
}) {
  const c = usePalette();
  const styles = makeStyles(c);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed, style]}
    >
      <View style={styles.tileIcon}>
        <Ionicons name={icon} size={20} color={c.teal700} />
      </View>
      <Text style={styles.tileLabel} numberOfLines={2}>
        {label}
      </Text>
      {sub ? (
        <Text style={styles.tileSub} numberOfLines={2}>
          {sub}
        </Text>
      ) : null}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* EmptyState                                                          */
/* ------------------------------------------------------------------ */

export function EmptyState({
  icon = 'leaf-outline',
  title,
  body,
  actionLabel,
  onAction,
  style,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}) {
  const c = usePalette();
  const styles = makeStyles(c);
  return (
    <View style={[styles.empty, style]}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={22} color={c.teal700} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: 14, alignSelf: 'stretch' }}>
          <SecondaryButton label={actionLabel} onPress={onAction} block />
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar — geometric default avatars, cycled by name hash             */
/* ------------------------------------------------------------------ */

const AVATARS: ImageSourcePropType[] = [
  { uri: AVATAR_1_URI },
  { uri: AVATAR_2_URI },
  { uri: AVATAR_3_URI },
  { uri: AVATAR_4_URI },
];

/** Stable hash so the same person always gets the same avatar. */
export function avatarForName(name: string): ImageSourcePropType {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATARS[h % AVATARS.length];
}

export function Avatar({
  name,
  size = 44,
  style,
}: {
  name: string;
  size?: number;
  style?: ImageStyle;
}) {
  const c = usePalette();
  return (
    <Image
      source={avatarForName(name || '?')}
      accessibilityLabel={name}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: c.gold,
          backgroundColor: c.teal100,
        },
        style,
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    pressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
    card: {
      backgroundColor: c.white,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.line,
      padding: 20,
      marginBottom: 12,
      shadowColor: '#07140F',
      shadowOpacity: 0.08,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    heroWrap: {
      borderRadius: 24,
      marginBottom: 14,
      shadowColor: '#07140F',
      shadowOpacity: 0.18,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 5,
    },
    hero: { borderRadius: 24, overflow: 'hidden', justifyContent: 'flex-end' },
    heroImage: { borderRadius: 24 },
    heroOverlay: {
      flex: 1,
      justifyContent: 'flex-end',
      paddingHorizontal: 20,
      paddingVertical: 18,
    },
    heroEyebrow: {
      fontFamily: F.sans,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 2,
      color: '#E8C98E',
      textTransform: 'uppercase',
      marginBottom: 6,
    },
    heroTitle: {
      fontFamily: F.sans,
      fontSize: 23,
      fontWeight: '800',
      color: '#F4EBD9',
      letterSpacing: -0.3,
      lineHeight: 29,
    },
    heroSub: {
      fontFamily: F.sans,
      fontSize: 13.5,
      color: '#A9BDB3',
      lineHeight: 20,
      marginTop: 5,
    },
    heroAction: {
      alignSelf: 'flex-start',
      backgroundColor: '#0F766E',
      borderRadius: 999,
      paddingHorizontal: 18,
      paddingVertical: 10,
      marginTop: 14,
      minHeight: 42,
      justifyContent: 'center',
    },
    heroActionText: { fontFamily: F.sans, fontSize: 13.5, fontWeight: '800', color: '#F4EBD9' },
    sectionHead: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginTop: 20,
      marginBottom: 10,
    },
    sectionTitle: { fontFamily: F.sans, fontSize: 19, fontWeight: '800', color: c.ink, letterSpacing: -0.2 },
    sectionSub: { fontFamily: F.sans, fontSize: 13.5, color: c.muted, marginTop: 4, lineHeight: 20 },
    sectionAction: { fontFamily: F.sans, fontSize: 13.5, fontWeight: '800', color: c.teal700, paddingTop: 3 },
    btn: {
      borderRadius: 999,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 14,
      marginBottom: 12,
    },
    btnBlock: { width: '100%' },
    btnPrimary: {
      backgroundColor: c.teal700,
      shadowColor: '#0F766E',
      shadowOpacity: 0.3,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 6 },
      elevation: 4,
    },
    btnSecondary: { backgroundColor: c.white, borderWidth: 1.5, borderColor: c.line },
    btnDisabled: { opacity: 0.55 },
    btnTextPrimary: { fontFamily: F.sans, fontSize: 15, fontWeight: '800', color: c.onPrimary },
    btnTextSecondary: { fontFamily: F.sans, fontSize: 15, fontWeight: '800', color: c.teal700 },
    ringLabel: { fontFamily: F.sans, fontSize: 17, fontWeight: '800', color: c.ink },
    ringSub: { fontFamily: F.sans, fontSize: 10.5, fontWeight: '700', color: c.muted, marginTop: 1 },
    tile: {
      flexGrow: 1,
      flexBasis: '30%',
      backgroundColor: c.white,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      paddingHorizontal: 10,
      paddingTop: 16,
      paddingBottom: 14,
      alignItems: 'center',
      gap: 8,
      minHeight: 96,
    },
    tileIcon: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: c.teal100,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tileLabel: { fontFamily: F.sans, fontSize: 12.5, fontWeight: '700', color: c.ink, textAlign: 'center' },
    tileSub: { fontFamily: F.sans, fontSize: 11, color: c.muted, textAlign: 'center', lineHeight: 15 },
    empty: {
      backgroundColor: c.white,
      borderRadius: 22,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.line,
      padding: 22,
      marginBottom: 12,
      alignItems: 'center',
    },
    emptyIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.teal100,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 12,
    },
    emptyTitle: { fontFamily: F.sans, fontSize: 15.5, fontWeight: '800', color: c.ink, textAlign: 'center' },
    emptyBody: {
      fontFamily: F.sans,
      fontSize: 13,
      color: c.muted,
      marginTop: 6,
      lineHeight: 19,
      textAlign: 'center',
    },
  });
