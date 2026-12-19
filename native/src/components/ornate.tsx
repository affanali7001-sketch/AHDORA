/**
 * AHDORA ornate kit: the look of the design mockups, drawn as vectors
 * (no image files): night-sky masjid skyline, arch header, lantern.
 * Used by the app shell header and the first-run screens.
 */
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { F } from '../lib/theme';

export const GOLD = '#E8C98E';
export const GOLD_DEEP = '#C9A25A';
export const BG = '#07140F';

const STARS: [number, number, number][] = [
  [8, 10, 1.2], [18, 26, 0.9], [30, 8, 1], [44, 20, 1.3], [57, 6, 0.9], [66, 24, 1.1],
  [77, 12, 0.9], [88, 28, 1.2], [93, 9, 1], [12, 40, 0.8], [38, 36, 0.8], [72, 40, 0.9],
];

/** Night sky with the Prophet's Mosque style skyline. Fills its parent. */
export const Skyline = memo(function Skyline({ glow = true }: { glow?: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 100 60" preserveAspectRatio="xMidYMax slice">
      <Defs>
        <SvgGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#07140F" />
          <Stop offset="0.55" stopColor="#0E3A30" />
          <Stop offset="0.85" stopColor="#2E4A3A" />
          <Stop offset="1" stopColor="#6B5436" />
        </SvgGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="60" fill="url(#sky)" />
      {STARS.map(([x, y, r], i) => (
        <Circle key={i} cx={x} cy={y} r={r * 0.35} fill="#F4EBD9" opacity={0.85} />
      ))}
      {/* crescent */}
      <Circle cx="82" cy="14" r="4.2" fill={GOLD} />
      <Circle cx="83.6" cy="13" r="3.8" fill="#0C3027" />
      {/* far buildings */}
      <Path d="M0 60 V47 h6 v-4 h5 v6 h6 v-8 h4 v10 h7 V60 Z" fill="#0A1F19" opacity={0.9} />
      <Path d="M62 60 V46 h6 v-6 h4 v8 h8 v-4 h5 v6 h7 V60 Z" fill="#0A1F19" opacity={0.9} />
      {/* minarets */}
      <Path d="M21 60 V30 l2 -6 l2 6 V60 Z" fill="#0F2A22" />
      <Path d="M20.4 34 h5.2 v1.2 h-5.2 Z M20.6 40 h4.8 v1.2 h-4.8 Z" fill={GOLD} opacity={0.8} />
      <Path d="M71 60 V28 l2.2 -7 l2.2 7 V60 Z" fill="#0F2A22" />
      <Path d="M70.3 33 h5.8 v1.2 h-5.8 Z M70.5 40 h5.4 v1.2 h-5.4 Z" fill={GOLD} opacity={0.8} />
      {/* main green dome with gold finial */}
      <Path d="M36 60 V44 h28 V60 Z" fill="#0F2A22" />
      <Path d="M39 44 a11 11 0 0 1 22 0 Z" fill="#14683F" />
      <Path d="M50 33 v-4 M49 29 h2" stroke={GOLD} strokeWidth="0.7" />
      {/* lit windows */}
      {[38, 42, 46, 50, 54, 58, 62].map((x) => (
        <Rect key={x} x={x} y={50} width="1.6" height="3.2" fill={GOLD} opacity={0.75} />
      ))}
      {glow ? <Rect x="0" y="52" width="100" height="8" fill="#6B5436" opacity={0.12} /> : null}
    </Svg>
  );
});

/** Gold dome-in-arch logo mark. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d="M6 36 V22 a14 16 0 0 1 28 0 V36" stroke={GOLD} strokeWidth="2" fill="none" />
      <Path d="M13 30 a7 8 0 0 1 14 0 Z" fill={GOLD} />
      <Path d="M20 22 v-3 M19 19 h2" stroke={GOLD} strokeWidth="1.5" />
      <Circle cx="24" cy="10" r="2" fill={GOLD} />
      <Circle cx="25" cy="9.4" r="1.7" fill="#0C3027" />
    </Svg>
  );
}

/** A hanging lantern, for the sides of first-run screens. */
export function Lantern({ height = 90 }: { height?: number }) {
  return (
    <Svg width={height * 0.45} height={height} viewBox="0 0 36 80">
      <Path d="M18 0 V14" stroke={GOLD_DEEP} strokeWidth="1" />
      <Path d="M10 18 h16 l-2 -4 h-12 Z" fill={GOLD_DEEP} />
      <Path d="M10 18 h16 l3 30 h-22 Z" fill="#E9B45F" opacity={0.9} />
      <Path d="M14 22 l1 22 M22 22 l-1 22" stroke="#7A5420" strokeWidth="0.8" />
      <Path d="M7 48 h22 l-4 8 h-14 Z" fill={GOLD_DEEP} />
      <Circle cx="18" cy="60" r="2" fill={GOLD_DEEP} />
    </Svg>
  );
}

/**
 * The shared screen header: skyline art, logo, section name, and the
 * three real shortcuts (search, notifications, profile/settings).
 */
export function ScreenHeader({
  title,
  subtitle,
  onSearch,
  onBell,
  onSettings,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  onSearch?: () => void;
  onBell?: () => void;
  onSettings?: () => void;
  compact?: boolean;
}) {
  const h = compact ? 92 : 124;
  return (
    <View style={[styles.header, { height: h }]}>
      <View style={StyleSheet.absoluteFill}>
        <Skyline />
      </View>
      <LinearGradient
        colors={['rgba(7,20,15,0.55)', 'rgba(7,20,15,0)', 'rgba(7,20,15,0.9)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.row}>
        <LogoMark size={30} />
        <View style={styles.brandCol}>
          <Text style={styles.brand}>AHDORA</Text>
          <Text style={styles.sectionLabel} numberOfLines={1}>{title}</Text>
        </View>
        <View style={styles.icons}>
          {onSearch ? <HeaderIcon name="search-outline" label="Search" onPress={onSearch} /> : null}
          {onBell ? <HeaderIcon name="notifications-outline" label="Notifications" onPress={onBell} /> : null}
          {onSettings ? <HeaderIcon name="settings-outline" label="Settings" onPress={onSettings} /> : null}
        </View>
      </View>
      {!compact ? (
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function HeaderIcon({
  name,
  label,
  onPress,
}: {
  name: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={name} size={20} color={GOLD} />
    </Pressable>
  );
}

/** Rounded top "arch" window used on first-run screens: skyline inside a gold arch. */
export function ArchHero({ height = 230 }: { height?: number }) {
  return (
    <View style={[styles.arch, { height }]}>
      <Skyline />
      <LinearGradient
        colors={['rgba(7,20,15,0)', 'rgba(7,20,15,0.95)']}
        style={[StyleSheet.absoluteFill, { top: '55%' }]}
      />
      <View style={styles.archLogo}>
        <LogoMark size={46} />
        <Text style={styles.archBrand}>AHDORA</Text>
        <Text style={styles.archTag}>Islamic Lifestyle App</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderBottomWidth: 1,
    borderColor: 'rgba(232,201,142,0.5)',
    backgroundColor: BG,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, gap: 10 },
  brandCol: { flex: 1 },
  brand: { fontFamily: F.sans, fontSize: 16, fontWeight: '800', color: '#F4EBD9', letterSpacing: 2 },
  sectionLabel: { fontFamily: F.sans, fontSize: 10.5, color: '#A9BDB3' },
  icons: { flexDirection: 'row', gap: 6 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(7,20,15,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(232,201,142,0.35)',
  },
  titleBlock: { position: 'absolute', left: 18, right: 18, bottom: 12 },
  title: { fontFamily: F.sans, fontSize: 22, fontWeight: '800', color: '#F4EBD9' },
  subtitle: { fontFamily: F.sans, fontSize: 12.5, color: '#A9BDB3', marginTop: 1 },
  arch: {
    marginHorizontal: 18,
    marginTop: 18,
    overflow: 'hidden',
    borderTopLeftRadius: 140,
    borderTopRightRadius: 140,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 2,
    borderColor: GOLD_DEEP,
    backgroundColor: BG,
  },
  archLogo: { position: 'absolute', top: 24, left: 0, right: 0, alignItems: 'center' },
  archBrand: { fontFamily: F.sans, fontSize: 30, fontWeight: '800', color: '#F4EBD9', letterSpacing: 4, marginTop: 2 },
  archTag: { fontFamily: F.sans, fontSize: 12, color: '#C9D3CC', marginTop: 2 },
});
