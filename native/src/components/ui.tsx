/**
 * Shared UI primitives for the AHDORA native app.
 * Premium palette (see src/lib/theme.ts): warm ivory / deep navy
 * backgrounds, emerald headers and primary buttons, gold accents.
 * Pill buttons, chips, 52x32 switch, green-head gradient, 3-col tile
 * grid, segmented control, status pills, progress bar, fields.
 */
import { useRef, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { C, F, S, makeT, makeL, type Palette, memoByPalette } from '../lib/theme';
import { DARK, useAppTheme, usePalette} from '../lib/appTheme';

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: object;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <View style={styles.sectionHead}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {sub ? <Text style={styles.sectionSub}>{sub}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export type PillButtonVariant = 'primary' | 'peach' | 'ghost' | 'soft' | 'dark';

const LAYOUT_KEY = /^(flex|margin|width|minWidth|maxWidth|alignSelf|position|top|left|right|bottom)/;

/** Split a button style: layout goes on the outer wrapper, looks stay on the button. */
function splitButtonStyle(style: object | undefined): { outer: object; inner: object } {
  const flat = (StyleSheet.flatten(style as never) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const k of Object.keys(flat)) (LAYOUT_KEY.test(k) ? outer : inner)[k] = flat[k];
  return { outer, inner };
}

export function PillButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  busy = false,
  small = false,
  block = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: PillButtonVariant;
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  block?: boolean;
  style?: object;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const { animations } = useAppTheme();
  const { dark } = useAppTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const goldFace = dark && (variant === 'primary' || variant === 'peach');
  const btnStyle =
    variant === 'primary'
      ? styles.btnPrimary
      : variant === 'peach'
        ? styles.btnPeach
        : variant === 'ghost'
          ? styles.btnGhost
          : variant === 'soft'
            ? styles.btnSoft
            : styles.btnDark; // 'dark' kept only because Home.tsx uses it; preview has no dark button.
  const textStyle = goldFace
    ? styles.btnTextOnGold
    : variant === 'primary' || variant === 'dark'
      ? styles.btnTextLight
      : variant === 'peach'
        ? styles.btnTextPeach
        : styles.btnTextGhost;
  const to = (v: number) => () => {
    if (!animations) return;
    Animated.spring(scale, { toValue: v, speed: 40, bounciness: 4, useNativeDriver: true }).start();
  };
  const off = disabled || busy;
  const { outer, inner } = splitButtonStyle(style);
  return (
    <Animated.View style={[styles.btnWrap, block && styles.btnBlock, outer, { transform: [{ scale }] }]}>
      <Pressable
        onPress={() => {
          if (off) return;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
          onPress();
        }}
        onPressIn={to(0.96)}
        onPressOut={to(1)}
        disabled={off}
        hitSlop={6}
        style={[
          styles.btn,
          small && styles.btnSmall,
          block && styles.btnBlock,
          goldFace ? styles.btnGoldClip : btnStyle,
          off && styles.btnDisabled,
          inner,
        ]}
        accessibilityRole="button"
        accessibilityState={{ disabled: off, busy }}
      >
        {goldFace ? (
          <LinearGradient
            colors={['#F2DDB0', '#E8C98E', '#C9A25A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {busy ? (
          <ActivityIndicator color={goldFace ? '#0D211A' : variant === 'ghost' || variant === 'soft' ? c.teal700 : c.white} />
        ) : (
          <Text style={[textStyle, small && styles.btnTextSmall]}>{label}</Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function ProgressBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color?: string;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color ?? c.teal500 }]} />
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  tone = 'teal',
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  tone?: 'teal' | 'peach' | 'red' | 'muted';
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const isOn = !!selected;
  const { animations } = useAppTheme();
  const toneBg =
    tone === 'peach' ? c.peach : tone === 'red' ? c.missedBg : tone === 'muted' ? c.ice : c.white;
  const toneText =
    tone === 'peach' ? c.peachInk : tone === 'red' ? c.red : tone === 'muted' ? c.muted : c.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: isOn ? c.teal700 : toneBg },
        isOn && styles.chipOn,
        pressed && onPress && animations && styles.pressed,
      ]}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={selected !== undefined ? { selected } : undefined}
    >
      <Text style={[styles.chipText, { color: isOn ? c.onPrimary : toneText }]}>{label}</Text>
    </Pressable>
  );
}

/** 52x32 switch: track switchOff grey off / teal500 (green) on, white 26px knob. */
export function Switch({
  value,
  onValueChange,
  disabled = false,
}: {
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <Pressable
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      style={[
        styles.switchTrack,
        { backgroundColor: value ? c.teal500 : c.switchOff },
        disabled && styles.btnDisabled,
      ]}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
    >
      <View style={[styles.switchKnob, value && styles.switchKnobOn]} />
    </Pressable>
  );
}

/** Deep-green header block: teal900→teal700 (deep green → primary green) gradient, radius 24. */
export function TealHead({
  children,
  style,
}: {
  children: ReactNode;
  style?: object;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <LinearGradient
      colors={[c.teal900, c.teal700]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[styles.tealHead, style]}
    >
      {children}
    </LinearGradient>
  );
}

/** 3-column tile grid (preview .tiles). */
export function TileGrid({ children }: { children: ReactNode }) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return <View style={styles.tiles}>{children}</View>;
}

/** One tile: white card, 42px icon chip in teal100 (tint); the `peach` prop (kept name) switches the chip to the tint surface. */
export function Tile({
  label,
  icon,
  onPress,
  peach = false,
  dark = false,
}: {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  peach?: boolean;
  /** Dark-theme variant: dark navy card, light label. */
  dark?: boolean;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const { animations } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        dark && styles.tileDark,
        pressed && animations && styles.tilePressed,
      ]}
      accessibilityRole="button"
    >
      <View
        style={[styles.tileIcon, peach && styles.tileIconPeach, dark && !peach && styles.tileIconDark]}
      >
        {icon}
      </View>
      <Text style={[styles.tileLabel, dark && styles.tileLabelDark]}>{label}</Text>
    </Pressable>
  );
}

/** Segmented control: teal100 (tint) track, teal900 (deep green) active pill. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <View style={styles.segmented}>
      {options.map((opt) => {
        const on = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[styles.segmentBtn, on && styles.segmentBtnOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.segmentText, on && styles.segmentTextOn]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export type PrayerStatus = 'prayed' | 'missed' | 'qaza' | 'not-yet' | 'none';

/** Status pill: prayed green/white, missed pink/red, qaza amber, not-yet plain. */
export function StatusPill({
  state,
  label,
  onPress,
}: {
  state: PrayerStatus;
  label?: string;
  onPress?: () => void;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const { animations } = useAppTheme();
  const norm = state === 'none' ? 'not-yet' : state;
  const text =
    label ??
    (norm === 'prayed' ? 'Prayed' : norm === 'missed' ? 'Missed' : norm === 'qaza' ? 'Qaza' : 'Not yet');
  const style =
    norm === 'prayed'
      ? styles.statusPrayed
      : norm === 'missed'
        ? styles.statusMissed
        : norm === 'qaza'
          ? styles.statusQaza
          : styles.statusNotYet;
  const textStyle =
    norm === 'prayed'
      ? styles.statusTextPrayed
      : norm === 'missed'
        ? styles.statusTextMissed
        : norm === 'qaza'
          ? styles.statusTextQaza
          : styles.statusTextNotYet;
  if (!onPress) {
    return (
      <View style={[styles.statusPill, style]}>
        <Text style={textStyle}>{text}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.statusPill, style, pressed && animations && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={textStyle}>{text}</Text>
    </Pressable>
  );
}

/** Field label: 12.5px bold teal700 (primary green). */
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

/** Text input: radius 16, 1.5px line border, 13px/16px padding, 15px text. */
export function Input(props: TextInputProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

export function EmptyState({ title, body, dark = false }: { title: string; body?: string; dark?: boolean }) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  return (
    <View style={styles.empty}>
      <Text style={[styles.emptyTitle, dark && styles.emptyTitleDark]}>{title}</Text>
      {body ? <Text style={[styles.emptyBody, dark && styles.emptyBodyDark]}>{body}</Text> : null}
    </View>
  );
}

const makeStyles = memoByPalette((c: Palette) => StyleSheet.create({
  card: {
    backgroundColor: c.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(201,162,90,0.42)',
    padding: 20,
    marginBottom: S.gap,
    shadowColor: '#07140F',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, marginTop: 18 },
  sectionTitle: { fontFamily: F.sans, fontSize: 19, fontWeight: '800', color: c.ink },
  sectionSub: { fontFamily: F.sans, fontSize: 14, color: c.muted, marginTop: 4, lineHeight: 22 },
  pressed: { transform: [{ scale: 0.96 }] },
  btn: {
    borderRadius: 999,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginBottom: 0,
  },
  btnSmall: { minHeight: 44, paddingHorizontal: 16, paddingVertical: 8 },
  btnBlock: { width: '100%' },
  btnPrimary: { backgroundColor: c.teal700 },
  btnPeach: { backgroundColor: c.peachMid },
  btnGhost: { backgroundColor: c.teal100 },
  btnSoft: { backgroundColor: c.white, borderWidth: 1, borderColor: c.line },
  btnDark: { backgroundColor: c.teal900 },
  btnDisabled: { opacity: 0.55 },
  btnWrap: { marginBottom: 12 },
  btnGoldClip: { overflow: 'hidden' },
  btnTextOnGold: { fontFamily: F.sans, color: '#0D211A', fontSize: 15, fontWeight: '800' },
  btnPressed: { transform: [{ scale: 0.96 }] },
  btnTextLight: { fontFamily: F.sans, color: c.onPrimary, fontSize: 15, fontWeight: '800' },
  btnTextPeach: { fontFamily: F.sans, color: c.onPrimary, fontSize: 15, fontWeight: '800' },
  btnTextGhost: { fontFamily: F.sans, color: c.teal900, fontSize: 15, fontWeight: '800' },
  btnTextSmall: { fontSize: 13.5 },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: c.teal100,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 999 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.line,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  chipOn: { borderColor: c.teal700 },
  chipText: { fontFamily: F.sans, fontSize: 13, fontWeight: '700' },
  switchTrack: {
    width: 52,
    height: 32,
    borderRadius: 999,
    justifyContent: 'center',
    flexShrink: 0,
  },
  switchKnob: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.onPrimary,
    marginLeft: 3,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  switchKnobOn: { transform: [{ translateX: 20 }] },
  tealHead: {
    borderRadius: S.radiusLg,
    paddingHorizontal: 18,
    paddingVertical: 20,
    marginTop: 2,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: 'rgba(201,162,90,0.5)',
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 8,
    minHeight: 86,
  },
  tilePressed: { transform: [{ scale: 0.94 }] },
  tileDark: { backgroundColor: DARK.card, borderColor: 'rgba(201,162,90,0.5)' },
  tileIconDark: { backgroundColor: DARK.chip },
  tileLabelDark: { color: DARK.text },
  tileIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: 'rgba(201,162,90,0.6)',
    backgroundColor: c.teal100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileIconPeach: { backgroundColor: c.peach },
  tileLabel: {
    fontFamily: F.sans,
    fontSize: 12.5,
    fontWeight: '700',
    color: c.ink,
    textAlign: 'center',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: c.teal100,
    borderRadius: 999,
    padding: 5,
    marginTop: 16,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  segmentBtnOn: { backgroundColor: c.teal900 },
  segmentText: { fontFamily: F.sans, fontSize: 14.5, fontWeight: '800', color: c.teal900 },
  segmentTextOn: { color: c.onPrimary },
  statusPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPrayed: { backgroundColor: c.teal500, borderColor: c.teal500 },
  statusMissed: { backgroundColor: c.missedBg, borderColor: c.missedBorder },
  statusQaza: { backgroundColor: c.qazaBg, borderColor: c.qazaBorder },
  statusNotYet: {},
  statusTextPrayed: { fontFamily: F.sans, fontSize: 12, fontWeight: '800', color: c.onPrimary },
  statusTextMissed: { fontFamily: F.sans, fontSize: 12, fontWeight: '800', color: c.red },
  statusTextQaza: { fontFamily: F.sans, fontSize: 12, fontWeight: '800', color: c.amber },
  statusTextNotYet: { fontFamily: F.sans, fontSize: 12, fontWeight: '800', color: c.muted },
  field: { marginTop: 14 },
  fieldLabel: {
    fontFamily: F.sans,
    fontSize: 12.5,
    fontWeight: '700',
    color: c.teal700,
    marginBottom: 6,
    marginLeft: 4,
  },
  input: {
    fontFamily: F.sans,
    backgroundColor: c.white,
    borderWidth: 1.5,
    borderColor: c.line,
    borderRadius: S.radiusSm,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: c.ink,
    minHeight: 50,
  },
  empty: {
    backgroundColor: c.white,
    borderRadius: S.radius,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.line,
    padding: 18,
    marginBottom: S.gap,
  },
  emptyTitle: { fontFamily: F.sans, fontSize: 15, fontWeight: '700', color: c.ink },
  emptyTitleDark: { color: DARK.text },
  emptyBody: { fontFamily: F.sans, fontSize: 13, color: c.muted, marginTop: 4, lineHeight: 18 },
  emptyBodyDark: { color: DARK.muted },
}));
