/**
 * Friends — rebuilt to the approved preview (§21 in the preview file).
 * Order: Discover → Pending → My friends. Name-only search
 * ("Dost dhundho (naam se)"). Discover rows show avatar (teal/peach
 * alternating) + name + "Sirf naam aur initial dikhta hai" + teal
 * "Request bhejo" pill (sent state "Bhej di ✓"). Pending rows have
 * teal Accept + ghost Reject pills; incoming challenge invites are
 * folded into the same card. My friends rows show the friend's REAL
 * shared challenge progress (🔥 streak · challenge name, from
 * GET /api/friends/:id/shared-challenges) + ghost "Challenge" button
 * to Challenges. No auto-friending, no email search, no Remove link.
 * Real friends API throughout (discover returns id+name+initial only).
 */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiFetch } from '../lib/api';
import type { ScreenProps } from '../lib/nav';
import { stringsFor } from '../lib/strings';
import { Ionicons } from '@expo/vector-icons';
import { makeT, makeL, type Palette } from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { Card, Field, Input, PillButton } from '../components/ui';
import { Avatar } from '../components/premium';
import {
  acceptChallengeInvite,
  acceptFriendRequest,
  declineChallengeInvite,
  discoverPeople,
  listChallengeInvites,
  listFriendRequests,
  listFriends,
  rejectFriendRequest,
  searchPeople,
  sendFriendRequest,
  type ChallengeInvite,
  type FriendRequestItem,
  type PublicUser,
} from '../lib/apiSocial';
import { setChallengeUserTarget } from '../lib/navTarget';

type SharedProgress = {
  challengeTitle: string;
  friend: { currentDay: number; totalDays: number; completedDays: number };
};

async function sharedWith(friendId: string): Promise<SharedProgress | null> {
  try {
    const response = await apiFetch(`/api/friends/${encodeURIComponent(friendId)}/shared-challenges`);
    const data = (await response.json().catch(() => ({}))) as { shared?: SharedProgress[] };
    return Array.isArray(data.shared) && data.shared.length > 0 ? data.shared[0] : null;
  } catch {
    return null;
  }
}

export default function FriendsScreen({ lang, goTo }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const s = stringsFor(lang);
  const [friends, setFriends] = useState<(PublicUser & { since: string })[]>([]);
  const [discover, setDiscover] = useState<PublicUser[]>([]);
  const [incoming, setIncoming] = useState<FriendRequestItem[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequestItem[]>([]);
  const [outgoingIds, setOutgoingIds] = useState<Set<string>>(new Set());
  const [invites, setInvites] = useState<ChallengeInvite[]>([]);
  const [streaks, setStreaks] = useState<Record<string, SharedProgress | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PublicUser[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [fr, disc, reqs, inv] = await Promise.all([
        listFriends(),
        discoverPeople(),
        listFriendRequests(),
        listChallengeInvites(),
      ]);
      setFriends(fr);
      setDiscover(disc);
      setIncoming(reqs.incoming);
      setOutgoing(reqs.outgoing);
      setOutgoingIds(new Set(reqs.outgoing.map((r) => r.other?.id).filter(Boolean) as string[]));
      setInvites(inv.incoming);
      // Real shared challenge progress per friend (shared fields only).
      const settled = await Promise.allSettled(
        fr.map(async (f) => ({ id: f.id, shared: await sharedWith(f.id) })),
      );
      const map: Record<string, SharedProgress | null> = {};
      for (const result of settled) {
        if (result.status === 'fulfilled') map[result.value.id] = result.value.shared;
      }
      setStreaks(map);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [s.errorGeneric]);

  useEffect(() => {
    void load();
  }, [load]);

  async function runSearch(text: string) {
    setQuery(text);
    if (text.trim().length < 2) {
      setResults(null);
      return;
    }
    setSearching(true);
    try {
      setResults(await searchPeople(text.trim()));
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
      setResults([]);
    } finally {
      setSearching(false);
    }
  }

  async function sendRequest(person: PublicUser) {
    if (busyId) return;
    setBusyId(person.id);
    setError('');
    try {
      await sendFriendRequest(person.id);
      setSentIds((prev) => new Set(prev).add(person.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setBusyId(null);
    }
  }

  async function act(id: string, fn: (id: string) => Promise<void>) {
    if (busyId) return;
    setBusyId(id);
    setError('');
    try {
      await fn(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setBusyId(null);
    }
  }

  function challenge(person: PublicUser) {
    setChallengeUserTarget({ id: person.id, name: person.name });
    goTo('challenges');
  }

  const friendIds = new Set(friends.map((f) => f.id));
  const pendingCount = incoming.length + invites.length;
  const shownDiscover = (results !== null ? results : discover).filter((p) => !friendIds.has(p.id));

  const discoverRow = (person: PublicUser, index: number) => {
    const sent = sentIds.has(person.id) || outgoingIds.has(person.id);
    return (
      <View key={person.id} style={styles.row}>
        <Avatar name={person.name} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{person.name}</Text>
          <View style={styles.pointsRow}>
            <Ionicons name="star" size={13} color={c.bronze} />
            <Text style={styles.sub}>
              {typeof person.points === 'number' ? person.points : 0} {s.frPoints}
            </Text>
          </View>
          <Text style={styles.sub}>{s.frPrivacy}</Text>
        </View>
        <View style={styles.discoverBtns}>
          <PillButton
            label={sent ? s.frSent : s.frReq}
            small
            variant={sent ? 'ghost' : 'primary'}
            onPress={() => void sendRequest(person)}
            disabled={sent || busyId === person.id}
          />
          <PillButton
            label={s.frChallenge}
            small
            variant="ghost"
            onPress={() => challenge(person)}
          />
        </View>
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      <Text style={t.title}>{s.frTitle}</Text>
      <Text style={t.sub}>{s.frSub}</Text>

      <Field label={s.frSearchLbl}>
        <Input
          value={query}
          onChangeText={(t) => void runSearch(t)}
          placeholder="e.g. Ahmed…"
          autoCapitalize="words"
          autoCorrect={false}
        />
      </Field>
      {searching ? <Text style={styles.note}>{s.loading}</Text> : null}
      <Text style={styles.note}>{s.frSearchHint}</Text>

      {loading ? (
        <ActivityIndicator color={c.teal700} style={{ marginVertical: 24 }} />
      ) : error && friends.length === 0 && discover.length === 0 ? (
        <Card>
          <Text style={t.error}>{error}</Text>
          <PillButton label={s.retry} onPress={() => void load()} />
        </Card>
      ) : (
        <View>
          {error ? <Text style={t.error}>{error}</Text> : null}

          {/* Pending FIRST — incoming requests + challenge invites. The
              user asked (2026-11-22) that requests be visible at once
              (see / accept / reject), not buried under Discover. */}
          <Card>
            <View style={styles.cardHead}>
              <View style={styles.cardIcon}>
                <Ionicons name="mail-unread-outline" size={18} color={c.teal700} />
              </View>
              <Text style={t.cardTitle}>{pendingCount > 0 ? `${s.frPending} (${pendingCount})` : s.frPending}</Text>
              {pendingCount > 0 ? (
                <Text style={styles.countBadge}>{pendingCount}</Text>
              ) : null}
            </View>
            {incoming.length === 0 && invites.length === 0 ? (
              <Text style={[t.cardBody, { marginTop: 6 }]}>{s.frNoPending}</Text>
            ) : (
              <>
                {incoming.map((r, i) =>
                  r.other ? (
                    <View key={r.id} style={styles.row}>
                      <Avatar name={r.other.name} size={44} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.name}>{r.other.name}</Text>
                        <Text style={styles.sub}>{s.frSentYou}</Text>
                      </View>
                      <View style={styles.reqBtns}>
                        <PillButton
                          label={s.frAccept}
                          small
                          onPress={() => void act(r.id, acceptFriendRequest)}
                          disabled={busyId === r.id}
                        />
                        <PillButton
                          label={s.frReject}
                          small
                          variant="ghost"
                          onPress={() => void act(r.id, rejectFriendRequest)}
                          disabled={busyId === r.id}
                        />
                      </View>
                    </View>
                  ) : null,
                )}
                {invites.map((inv) => (
                  <View key={inv.id} style={styles.row}>
                    <Avatar name={inv.other?.name ?? '?'} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{inv.other?.name ?? ''}</Text>
                      <Text style={styles.sub}>
                        {inv.challenge?.title ?? 'Challenge'} · {inv.challenge?.durationDays ?? ''} days
                      </Text>
                    </View>
                    <View style={styles.reqBtns}>
                      <PillButton
                        label={s.frAccept}
                        small
                        onPress={() => void act(inv.id, acceptChallengeInvite)}
                        disabled={busyId === inv.id}
                      />
                      <PillButton
                        label={s.frReject}
                        small
                        variant="ghost"
                        onPress={() => void act(inv.id, declineChallengeInvite)}
                        disabled={busyId === inv.id}
                      />
                    </View>
                  </View>
                ))}
              </>
            )}
          </Card>

          {/* Discover — after Pending */}
          <Card>
            <View style={styles.cardHead}>
              <View style={styles.cardIcon}>
                <Ionicons name="people-outline" size={18} color={c.teal700} />
              </View>
              <Text style={t.cardTitle}>{s.frDiscover}</Text>
            </View>
            {shownDiscover.length === 0 ? (
              <Text style={[t.cardBody, { marginTop: 6 }]}>{s.frNoDiscover}</Text>
            ) : (
              shownDiscover.map((person, i) => discoverRow(person, i))
            )}
          </Card>

          {/* Requests you sent — who you asked, so you can see it.
              A friend request is accepted only when the other side
              accepts it; until then it waits here. */}
          <Card>
            <Text style={t.cardTitle}>{s.frOutgoing}</Text>
            {outgoing.length === 0 ? (
              <Text style={[t.cardBody, { marginTop: 6 }]}>{s.frNoOutgoing}</Text>
            ) : (
              outgoing.map((r, i) =>
                r.other ? (
                  <View key={r.id} style={styles.row}>
                    <Avatar name={r.other.name} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{r.other.name}</Text>
                      <View style={styles.pointsRow}>
                        <Ionicons name="star" size={13} color={c.bronze} />
                        <Text style={styles.sub}>
                          {typeof r.other.points === 'number' ? r.other.points : 0} {s.frPoints}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.sentTag}>{s.frSent}</Text>
                  </View>
                ) : null,
              )
            )}
          </Card>

          {/* My friends */}
          <Card>
            <View style={styles.cardHead}>
              <View style={styles.cardIcon}>
                <Ionicons name="heart-outline" size={18} color={c.teal700} />
              </View>
              <Text style={[t.cardTitle, { flex: 1 }]}>{s.frMine}</Text>
              {friends.length > 0 ? <Text style={styles.countBadge}>{friends.length}</Text> : null}
            </View>
            {friends.length === 0 ? (
              <Text style={[t.cardBody, { marginTop: 6 }]}>{s.frNoFriends}</Text>
            ) : (
              friends.map((f, i) => {
                const shared = streaks[f.id];
                return (
                  <View key={f.id} style={styles.row}>
                    <Avatar name={f.name} size={44} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{f.name}</Text>
                      {shared ? (
                        <View style={styles.pointsRow}>
                          <Ionicons name="flame" size={13} color={c.bronze} />
                          <Text style={styles.sub}>
                            {shared.friend.completedDays} din streak · {shared.challengeTitle}
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.sub}>{s.frNoShared}</Text>
                      )}
                    </View>
                    <PillButton label={s.frChallenge} small variant="ghost" onPress={() => challenge(f)} />
                  </View>
                );
              })
            )}
          </Card>
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  note: { fontFamily: 'PlusJakartaSans', fontSize: 13, color: c.muted, marginTop: 6 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: c.teal100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadge: {
    fontFamily: 'PlusJakartaSans',
    fontSize: 12,
    fontWeight: '800',
    color: c.onPrimary,
    backgroundColor: c.teal700,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  name: { fontFamily: 'PlusJakartaSans', fontSize: 14.5, fontWeight: '700', color: c.ink },
  sub: { fontFamily: 'PlusJakartaSans', fontSize: 12.5, color: c.muted, marginTop: 2 },
  reqBtns: { flexDirection: 'row', gap: 6 },
  discoverBtns: { flexDirection: 'column', gap: 6, alignItems: 'flex-end' },
  sentTag: {
    fontFamily: 'PlusJakartaSans',
    fontSize: 11.5,
    fontWeight: '800',
    color: c.teal700,
    backgroundColor: c.teal100,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    overflow: 'hidden',
  },
});
