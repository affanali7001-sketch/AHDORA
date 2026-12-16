/**
 * Study — rebuilt to the approved preview (§16 in the preview file).
 * Title "Study Planner", subject chips (tappable, "+ Subject jodo" adds
 * a real subject via the API), one "Aaj ke tasks" card with a small
 * Done button per row, real stat grid (today's focus minutes + study
 * streak from /api/study/stats), full-width teal button to Focus.
 * Real subjects/tasks API only; honest empty states, no fake numbers.
 */
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ScreenProps } from '../lib/nav';
import { stringsFor } from '../lib/strings';
import { Ionicons } from '@expo/vector-icons';
import { makeT, makeL, type Palette } from '../lib/theme';
import { usePalette } from '../lib/appTheme';
import { Card, Chip, Input, PillButton } from '../components/ui';
import { Avatar, HeroImageCard, SectionHeader } from '../components/premium';
import STUDY_HERO_URI from '../assets-embedded/study-hero';
import {
  createSubject,
  deleteSubject,
  discoverPeople,
  listFriends,
  listSubjects,
  listTasks,
  sendFriendRequest,
  setTaskStatus,
  studyStats,
  type PublicUser,
  type StudyStats,
  type StudySubject,
  type StudyTask,
} from '../lib/apiSocial';
import { setChallengeUserTarget } from '../lib/navTarget';

function cap(value: string): string {
  return value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export default function StudyScreen({ lang, goTo }: ScreenProps) {
  const c = usePalette(); const t = makeT(c); const l = makeL(c); const styles = makeStyles(c);
  const s = stringsFor(lang);
  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [stats, setStats] = useState<StudyStats | null>(null);
  const [allUsers, setAllUsers] = useState<PublicUser[]>([]);
  // Which of the listed users are already friends (friends get only
  // the Challenge button; everyone else ALSO gets a Send request
  // button — the user asked for both on every name row, 2026-11-22).
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [reqSentIds, setReqSentIds] = useState<Set<string>>(new Set());
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [challengeQuery, setChallengeQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingSubject, setAddingSubject] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  /** Subject whose remove confirmation is showing (tap the chosen
      subject again to reveal it — see onSubjectChip). */
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [subs, tks, st, frs, disc] = await Promise.all([
        listSubjects(),
        listTasks(),
        studyStats(),
        listFriends().catch(() => [] as PublicUser[]),
        discoverPeople(50).catch(() => [] as PublicUser[]),
      ]);
      setSubjects(subs);
      setTasks(tks);
      setStats(st);
      setFriendIds(new Set(frs.map((f) => f.id)));
      // Challenge card shows EVERYONE (friends + new people), not
      // just friends — a non-friend gets a request first, then an
      // invite (see Challenges). Dedupe by id.
      const seen = new Set<string>();
      const merged: PublicUser[] = [];
      for (const u of [...frs, ...disc]) {
        if (!seen.has(u.id)) {
          seen.add(u.id);
          merged.push(u);
        }
      }
      setAllUsers(merged);
      if (subs.length > 0) setSelectedId((prev) => prev ?? subs[0].id);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setLoading(false);
    }
  }, [s.errorGeneric]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Send a friend request to a non-friend from the challenge card. */
  async function sendRequest(userId: string) {
    if (busyUserId) return;
    setBusyUserId(userId);
    setError('');
    try {
      await sendFriendRequest(userId);
      setReqSentIds((prev) => new Set(prev).add(userId));
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setBusyUserId(null);
    }
  }

  async function addSubject() {
    const name = newSubject.trim();
    if (!name || busy) return;
    setBusy(true);
    setError('');
    try {
      const created = await createSubject(name);
      setSubjects((prev) => [...prev, created]);
      setSelectedId(created.id);
      setNewSubject('');
      setAddingSubject(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function toggleTask(task: StudyTask) {
    if (busyTaskId) return;
    const next = task.status === 'Completed' ? 'Pending' : 'Completed';
    setBusyTaskId(task.id);
    try {
      const updated = await setTaskStatus(task.id, next);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setBusyTaskId(null);
    }
  }

  /**
   * Tapping a subject chip selects it (tasks filter to it). Tapping
   * the ALREADY-selected chip again reveals the remove option for
   * that subject — a confirm row with Remove / Cancel. Deleting
   * always takes two deliberate taps plus the explicit question,
   * so one accidental tap can never remove a subject.
   */
  function onSubjectChip(sub: StudySubject) {
    if (selectedId === sub.id) {
      setConfirmDeleteId((prev) => (prev === sub.id ? null : sub.id));
      return;
    }
    setSelectedId(sub.id);
    setConfirmDeleteId(null);
  }

  /** Real server-side delete (DELETE /api/study/subjects/:id). The
      server unlinks the subject's tasks instead of deleting them,
      so the tasks stay, just unassigned. */
  async function removeSubject() {
    const id = confirmDeleteId;
    if (!id || deletingId) return;
    setDeletingId(id);
    setError('');
    try {
      await deleteSubject(id);
      const rest = subjects.filter((sub) => sub.id !== id);
      setSubjects(rest);
      // The deleted subject was selected: fall back to the first
      // remaining subject (or none when it was the last one).
      if (selectedId === id) setSelectedId(rest.length > 0 ? rest[0].id : null);
      setConfirmDeleteId(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : s.errorGeneric);
    } finally {
      setDeletingId(null);
    }
  }

  const confirmDeleteSubject = confirmDeleteId
    ? subjects.find((sub) => sub.id === confirmDeleteId) ?? null
    : null;

  const subjectName = (id: string | null) =>
    subjects.find((sub) => sub.id === id)?.name ?? null;
  const visibleTasks = selectedId ? tasks.filter((t) => t.subjectId === selectedId) : tasks;
  const todayTasks = visibleTasks;

  return (
    <ScrollView contentContainerStyle={l.scroll} showsVerticalScrollIndicator={false}>
      <HeroImageCard
        image={{ uri: STUDY_HERO_URI }}
        title={s.studyTitle}
        subtitle={s.studySub}
        height={180}
      />

      {loading ? (
        <ActivityIndicator color={c.teal700} style={{ marginVertical: 24 }} />
      ) : error && subjects.length === 0 && tasks.length === 0 ? (
        <Card>
          <Text style={t.error}>{error}</Text>
          <PillButton label={s.retry} onPress={() => void load()} />
        </Card>
      ) : (
        <View>
          {error ? <Text style={t.error}>{error}</Text> : null}

          {/* Subject chips — tap to select; tap the selected one
              again and the remove option appears below. */}
          <SectionHeader title={lang === 'hi' ? 'Mere subjects' : 'My subjects'} style={{ marginTop: 6 }} />
          <View style={styles.chips}>
            {subjects.map((sub) => (
              <Chip
                key={sub.id}
                label={sub.name}
                selected={selectedId === sub.id}
                onPress={() => onSubjectChip(sub)}
              />
            ))}
            <Chip
              label={`+ ${s.studyAdd}`}
              tone="peach"
              onPress={() => setAddingSubject((v) => !v)}
            />
          </View>
          {confirmDeleteSubject ? (
            <View style={styles.removeRow}>
              <Text style={styles.removeText}>
                {s.studyRemoveQ.replace('{name}', confirmDeleteSubject.name)}
              </Text>
              <View style={styles.removeBtns}>
                <PillButton
                  label={s.studyRemove}
                  small
                  onPress={() => void removeSubject()}
                  busy={deletingId === confirmDeleteSubject.id}
                  disabled={deletingId !== null}
                  style={{ backgroundColor: c.red }}
                />
                <PillButton
                  label={s.cancel}
                  small
                  variant="ghost"
                  onPress={() => setConfirmDeleteId(null)}
                  disabled={deletingId !== null}
                />
              </View>
            </View>
          ) : null}
          {addingSubject ? (
            <View style={styles.addRow}>
              <Input
                value={newSubject}
                onChangeText={setNewSubject}
                placeholder={s.studyAddNamePh}
                editable={!busy}
                onSubmitEditing={() => void addSubject()}
                style={{ flex: 1 }}
              />
              <PillButton label={s.studyAdd} small onPress={() => void addSubject()} busy={busy} />
              <PillButton
                label={s.studyAddCancel}
                small
                variant="ghost"
                onPress={() => {
                  setAddingSubject(false);
                  setNewSubject('');
                }}
              />
            </View>
          ) : null}
          {subjects.length === 0 && !addingSubject ? (
            <Text style={styles.note}>{s.studyNoSubjects}</Text>
          ) : null}

          {/* Today's tasks — one card, small Done button per row */}
          <Card>
            <Text style={t.cardTitle}>{s.studyToday}</Text>
            {todayTasks.length === 0 ? (
              <Text style={[t.cardBody, { marginTop: 8 }]}>{s.studyNoTasks}</Text>
            ) : (
              todayTasks.map((task) => {
                const done = task.status === 'Completed';
                const subName = subjectName(task.subjectId);
                const metaParts: string[] = [];
                if (subName) metaParts.push(subName);
                if (task.dueDate) metaParts.push(task.dueDate);
                metaParts.push(`${cap(task.priority)} priority`);
                if (task.durationMinutes) metaParts.push(`${task.durationMinutes} min`);
                return (
                  <View key={task.id} style={styles.taskRow}>
                    <Ionicons
                      name={done ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={done ? c.teal500 : c.muted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.taskTitle, done && styles.taskDone]}>{task.title}</Text>
                      <Text style={styles.taskMeta}>{metaParts.join(' · ')}</Text>
                    </View>
                    <PillButton
                      label={s.taskDone}
                      small
                      variant={done ? 'ghost' : 'primary'}
                      onPress={() => void toggleTask(task)}
                      disabled={busyTaskId === task.id}
                    />
                  </View>
                );
              })
            )}
          </Card>

          {/* Real stats */}
          <View style={styles.statGrid}>
            <View style={styles.stat}>
              <View style={styles.statIcon}>
                <Ionicons name="timer-outline" size={19} color={c.teal700} />
              </View>
              <Text style={styles.statValue}>{stats ? `${stats.todayFocusMinutes} min` : '—'}</Text>
              <Text style={styles.statLabel}>{s.studyTodayMin}</Text>
            </View>
            <View style={styles.stat}>
              <View style={styles.statIcon}>
                <Ionicons name="flame-outline" size={19} color={c.bronze} />
              </View>
              <Text style={styles.statValue}>{stats ? stats.streak : '—'}</Text>
              <Text style={styles.statLabel}>{s.studyStreak}</Text>
            </View>
          </View>

          {/* Challenge a friend — study together. Everyone is listed
              (friends + new people), with a name search. The Challenge
              button opens Challenges with that person pre-selected. */}
          <Card>
            <Text style={t.cardTitle}>{s.studyChallengeTitle}</Text>
            <Text style={[t.cardBody, { marginTop: 6 }]}>{s.studyChallengeBody}</Text>
            <View style={{ marginTop: 10 }}>
              <Input
                value={challengeQuery}
                onChangeText={setChallengeQuery}
                placeholder={s.chInviteSearchPh}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>
            {(() => {
              const q = challengeQuery.trim().toLowerCase();
              const rows = allUsers.filter((u) => !q || u.name.toLowerCase().includes(q));
              if (rows.length === 0) {
                return (
                  <Text style={[t.cardBody, { marginTop: 8 }]}>{s.studyNoFriendsCh}</Text>
                );
              }
              return rows.slice(0, 5).map((f) => {
                const isFriend = friendIds.has(f.id);
                const reqSent = reqSentIds.has(f.id);
                return (
                <View key={f.id} style={styles.friendRow}>
                  <Avatar name={f.name} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.friendName}>{f.name}</Text>
                    <View style={styles.pointsRow}>
                      <Ionicons name="star" size={13} color={c.bronze} />
                      <Text style={styles.taskMeta}>
                        {typeof f.points === 'number' ? f.points : 0} {s.frPoints}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.userBtns}>
                    {!isFriend ? (
                      <PillButton
                        label={reqSent ? s.frSent : s.frReq}
                        small
                        variant={reqSent ? 'ghost' : 'primary'}
                        disabled={reqSent || busyUserId === f.id}
                        onPress={() => void sendRequest(f.id)}
                      />
                    ) : null}
                    <PillButton
                      label={s.frChallenge}
                      small
                      variant="ghost"
                      onPress={() => {
                        setChallengeUserTarget({ id: f.id, name: f.name });
                        goTo('challenges');
                      }}
                    />
                  </View>
                </View>
                );
              });
            })()}
            <View style={{ marginTop: 12 }}>
              <PillButton
                label={allUsers.length === 0 ? s.frTitle : s.studyChallengeBtn}
                variant="peach"
                block
                onPress={() => goTo(allUsers.length === 0 ? 'friends' : 'challenges')}
              />
            </View>
          </Card>

          <PillButton label={s.studyFocusBtn} block onPress={() => goTo('focus')} />
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 2 },
  removeRow: {
    marginTop: 10,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 14,
    padding: 12,
  },
  removeText: { fontFamily: 'PlusJakartaSans', fontSize: 13.5, color: c.ink, lineHeight: 19 },
  removeBtns: { flexDirection: 'row', gap: 8, marginTop: 10 },
  addRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4, marginBottom: 8 },
  note: { fontSize: 13, color: c.muted, marginTop: 4, lineHeight: 18 },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  taskTitle: { fontFamily: 'PlusJakartaSans', fontSize: 14.5, fontWeight: '700', color: c.ink },
  taskDone: { textDecorationLine: 'line-through', color: c.muted },
  taskMeta: { fontFamily: 'PlusJakartaSans', fontSize: 12.5, color: c.muted, marginTop: 2 },
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  pointsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: c.teal100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  friendName: { fontFamily: 'PlusJakartaSans', fontSize: 14.5, fontWeight: '700', color: c.ink },
  userBtns: { flexDirection: 'column', gap: 6, alignItems: 'flex-end' },
  statGrid: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: {
    flex: 1,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 22,
    padding: 16,
    shadowColor: '#071321',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  statValue: { fontFamily: 'PlusJakartaSans', fontSize: 23, fontWeight: '800', color: c.ink },
  statLabel: { fontFamily: 'PlusJakartaSans', fontSize: 12.5, color: c.muted, fontWeight: '600', marginTop: 2 },
});
