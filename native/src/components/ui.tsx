/**
 * Shared UI primitives for the AHDORA native app (batch 1 foundation).
 * Palette (src/lib/theme.ts + appTheme.ts): warm ivory light theme,
 * deep navy + dark green-emerald dark theme, emerald actions,
 * restrained gold. Cards radius 20, inputs radius 14/min-height 52,
 * every interactive element has a 44–52 touch target. Pill buttons,
 * chips, checkbox, switch, green-head gradient, tile grid, segmented
 * control, status pills, progress bar, fields.
 */
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { F, S, type Palette } from '../lib/theme';
import { DARK, useAppTheme, usePalette} from '../lib/appTheme';

export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: object;
}) {
  const c = usePalette(); const styles = makeStyles(c);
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
  const c = usePalette(); const styles = makeStyles(c);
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
  const c = usePalette(); const styles = makeStyles(c);
  const { animations } = useAppTheme();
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
  const textStyle =
    variant === 'primary' || variant === 'dark'
      ? styles.btnTextLight
      : variant === 'peach'
        ? styles.btnTextPeach
        : styles.btnTextGhost;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        block && styles.btnBlock,
        btnStyle,
        (disabled || busy) && styles.btnDisabled,
        pressed && animations && styles.btnPressed,
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
    >
      {busy ? (
        <ActivityIndicator color={variant === 'ghost' || variant === 'soft' ? c.green : c.onPrimary} />
      ) : (
        <Text style={[textStyle, small && styles.btnTextSmall]}>{label}</Text>
      )}
    </Pressable>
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
  const c = usePalette(); const styles = makeStyles(c);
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
  const c = usePalette(); const styles = makeStyles(c);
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
        { backgroundColor: isOn ? c.greenDeep : toneBg },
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
  const c = usePalette(); const styles = makeStyles(c);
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

/** Deep-green header block: greenDeep→teal700 gradient, radius 28. */
export function TealHead({
  children,
  style,
}: {
  children: ReactNode;
  style?: object;
}) {
  const c = usePalette(); const styles = makeStyles(c);
  return (
    <LinearGradient
      colors={[c.greenDeep, c.teal700]}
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
  const c = usePalette(); const styles = makeStyles(c);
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
  const c = usePalette(); const styles = makeStyles(c);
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
  const c = usePalette(); const styles = makeStyles(c);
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
  const c = usePalette(); const styles = makeStyles(c);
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
      style={({ pressed }) => [styles.statusPill, styles.statusPillTouch, style, pressed && animations && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={textStyle}>{text}</Text>
    </Pressable>
  );
}


/**
 * Checkbox row — whole row is the touch target (min-height 48),
 * 24px box, emerald fill + check when on. Used for the signup
 * Terms & Privacy agreement (required before account creation).
 */
export function Checkbox({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const c = usePalette(); const styles = makeStyles(c);
  const { animations } = useAppTheme();
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.checkboxRow,
        disabled && styles.btnDisabled,
        pressed && animations && styles.pressed,
      ]}
    >
      <View style={[styles.checkboxBox, checked && styles.checkboxBoxOn]}>
        {checked ? <Ionicons name="checkmark" size={16} color={c.onPrimary} /> : null}
      </View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </Pressable>
  );
}

/** Field label: 12.5px bold emerald. */
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const c = usePalette(); const styles = makeStyles(c);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

/** Text input: radius 14, 1px line border, min-height 52, 15px text. */
export function Input(props: TextInputProps) {
  const c = usePalette(); const styles = makeStyles(c);
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...props}
      style={[styles.input, props.style]}
    />
  );
}

export function EmptyState({ title, body, dark = false }: { title: string; body?: string; dark?: boolean }) {
  const c = usePalette(); const styles = makeStyles(c);
  return (
    <View style={styles.empty}>
      <Text style={[styles.emptyTitle, dark && styles.emptyTitleDark]}>{title}</Text>
      {body ? <Text style={[styles.emptyBody, dark && styles.emptyBodyDark]}>{body}</Text> : null}
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  card: {
    backgroundColor: c.white,
    borderRadius: S.radius,
    borderWidth: 1,
    borderColor: c.line,
    padding: 18,
    marginBottom: S.gap,
    shadowColor: '#071321',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10, marginTop: 18 },
  sectionTitle: { fontFamily: F.sans, fontSize: 19, fontWeight: '800', color: c.ink },
  sectionSub: { fontFamily: F.sans, fontSize: 14, color: c.muted, marginTop: 4, lineHeight: 22 },
  pressed: { transform: [{ scale: 0.96 }] },
  btn: {
    borderRadius: 999,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 13,
    marginBottom: 12,
  },
  btnSmall: { minHeight: S.touchSm, paddingHorizontal: 16, paddingVertical: 8 },
  btnBlock: { width: '100%' },
  btnPrimary: { backgroundColor: c.greenDeep },
  btnPeach: { backgroundColor: c.teal700 },
  btnGhost: { backgroundColor: c.teal100 },
  btnSoft: { backgroundColor: c.white, borderWidth: 1, borderColor: c.line },
  btnDark: { backgroundColor: c.navy },
  btnDisabled: { opacity: 0.55 },
  btnPressed: { transform: [{ scale: 0.96 }] },
  btnTextLight: { fontFamily: F.sans, color: c.onPrimary, fontSize: 15, fontWeight: '800' },
  btnTextPeach: { fontFamily: F.sans, color: c.onPrimary, fontSize: 15, fontWeight: '800' },
  btnTextGhost: { fontFamily: F.sans, color: c.green, fontSize: 15, fontWeight: '800' },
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
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    marginBottom: 8,
    minHeight: S.touchSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipOn: { borderColor: c.greenDeep },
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
    borderColor: c.line,
    borderRadius: S.radius,
    paddingHorizontal: 8,
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 8,
    minHeight: 86,
  },
  tilePressed: { transform: [{ scale: 0.94 }] },
  tileDark: { backgroundColor: DARK.card, borderColor: DARK.border },
  tileIconDark: { backgroundColor: DARK.chip },
  tileLabelDark: { color: DARK.text },
  tileIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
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
    minHeight: S.touch,
    justifyContent: 'center',
    borderRadius: 999,
    paddingVertical: 11,
    alignItems: 'center',
  },
  segmentBtnOn: { backgroundColor: c.greenDeep },
  segmentText: { fontFamily: F.sans, fontSize: 14.5, fontWeight: '800', color: c.green },
  segmentTextOn: { color: c.onPrimary },
  statusPill: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPillTouch: { minHeight: S.touchSm, paddingHorizontal: 16 },
  statusPrayed: { backgroundColor: c.greenDeep, borderColor: c.greenDeep },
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
    color: c.green,
    marginBottom: 6,
    marginLeft: 4,
  },
  input: {
    fontFamily: F.sans,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: S.radiusSm,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    color: c.ink,
    minHeight: 52,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: S.touch,
    paddingVertical: 6,
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: c.muted,
    backgroundColor: c.white,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  checkboxBoxOn: { backgroundColor: c.greenDeep, borderColor: c.greenDeep },
  checkboxLabel: { fontFamily: F.sans, fontSize: 14, lineHeight: 20, color: c.ink, flex: 1 },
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
});
