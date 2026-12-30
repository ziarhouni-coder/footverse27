import { useEffect, useRef, useState } from 'react';
import { Play, Trophy, Briefcase, Users, ChevronRight, Keyboard, Settings, User, Info, BookOpen, LogOut, LogIn, X, Clock, Crown, Database } from 'lucide-react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  CareerSave,
  DataPackRecord,
  LanguageCode,
  LifetimeProfile,
  MatchResult,
  MatchSettings,
  PlayerCareerSave,
  PlayerProfile,
  PublicUserTags,
  TournamentSave,
  UserSettings,
} from './shared/types';
import { getClubTeams, getNationalTeams, getTeamById } from './shared/teamsData';
import {
  applyCareerCupMatchResult,
  applyCareerMatchResult,
  applyPlayerCareerCupMatchResult,
  applyPlayerCareerMatchResult,
  applyTournamentMatchResult,
  DEFAULT_PROFILE,
  DEFAULT_USER_SETTINGS,
  recordMatchIntoProfile,
  resetUserSettingsOnly,
  saveProfile,
  saveUserSettings,
  setPersistenceEnabled,
  simulateOtherBracketMatchesInRound,
} from './game/storage';
import {
  ControlBindings,
  DEFAULT_CONTROLS,
  formatKeyCode,
  saveControls,
  setControlsPersistenceEnabled,
} from './game/controls';
import { sound } from './game/sound';
import { t } from './i18n/translations';
import {
  auth,
  deleteCloudDataPack,
  ensureAndLoadUserAccount,
  ensureAndSyncPublicTags,
  isAppOwnerUser,
  loadCloudDataPacks,
  signOut,
  syncCloudDataPack,
  syncGameSaveSlot,
  syncPublicTagDisplayName,
  syncUserAccountFields,
} from './lib/firebase';
import {
  hydrateDataPacksOnBoot,
  mergeDataPackLists,
  saveLocalDataPacks,
} from './game/datapacks';
import { ActiveMatchConfig, PitchView } from './components/PitchView';
import { PenaltyShootoutConfig, PenaltyShootoutView } from './components/PenaltyShootoutView';
import { KickOffView } from './components/KickOffView';
import { CareerView } from './components/CareerView';
import { TournamentView } from './components/TournamentView';
import { MultiplayerView } from './components/MultiplayerView';
import { DataPacksView } from './components/DataPacksView';
import { TeamCrest } from './components/TeamCrest';
import { TeamPickerModal } from './components/TeamPicker';
import { ControlsModal } from './components/ControlsModal';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { CreditsModal } from './components/CreditsModal';
import { AuthGate } from './components/AuthGate';
import { TutorialModal } from './components/TutorialModal';
import { PlayerTagBadges } from './components/PlayerTagBadges';
import { TagManagerModal } from './components/TagManagerModal';
import heroStadiumImg from './assets/images/hero_stadium_night_1798490978552.jpg';
import { BrandLogo } from './components/BrandLogo';

type RouteId = 'home' | 'kickoff' | 'career' | 'tournament' | 'multiplayer' | 'datapacks';

type ActiveMatchBase = Omit<ActiveMatchConfig, 'controls' | 'controlsModalOpen' | 'onOpenControls'>;
type ActivePenaltyBase = Omit<PenaltyShootoutConfig, 'controls' | 'controlsModalOpen' | 'onOpenControls'>;

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');
  const [showTutorial, setShowTutorial] = useState(false);
  const guestTutorialShownRef = useRef(false);
  const hydratingRef = useRef(false);

  const [route, setRoute] = useState<RouteId>('home');
  const [activeMatch, setActiveMatch] = useState<ActiveMatchBase | null>(null);
  const [activePenalties, setActivePenalties] = useState<ActivePenaltyBase | null>(null);
  const [career, setCareer] = useState<CareerSave | null>(null);
  const [playerCareer, setPlayerCareer] = useState<PlayerCareerSave | null>(null);
  const [tournament, setTournament] = useState<TournamentSave | null>(null);
  const [inspectTeamId, setInspectTeamId] = useState<string | null>(null);
  const [controls, setControls] = useState<ControlBindings>(() => structuredClone(DEFAULT_CONTROLS));
  const [userSettings, setUserSettings] = useState<UserSettings>(() => ({ ...DEFAULT_USER_SETTINGS }));
  const [profile, setProfile] = useState<LifetimeProfile>(() => ({ ...DEFAULT_PROFILE }));
  const [showControls, setShowControls] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [showTagManager, setShowTagManager] = useState(false);
  const [userTags, setUserTags] = useState<PublicUserTags | null>(null);
  const [dataPacks, setDataPacks] = useState<DataPackRecord[]>(() => hydrateDataPacksOnBoot());
  const [dataPackRev, setDataPackRev] = useState(0);

  const lang = userSettings.language;
  const canPersistCloud = Boolean(user && !isGuest && user.emailVerified);
  const isAppOwner = Boolean(!isGuest && isAppOwnerUser(user));

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setPersistenceEnabled(false);
        setControlsPersistenceEnabled(false);
        setUserTags(null);
        setShowTagManager(false);
        setLoadingAccount(false);
        setAuthReady(true);
        return;
      }

      setIsGuest(false);
      setLoadingAccount(true);
      hydratingRef.current = true;
      setPersistenceEnabled(Boolean(nextUser.emailVerified));
      setControlsPersistenceEnabled(Boolean(nextUser.emailVerified));

      try {
        const bundle = await ensureAndLoadUserAccount(
          nextUser.uid,
          nextUser.displayName ?? nextUser.email?.split('@')[0],
          nextUser.emailVerified
        );
        setProfile(bundle.profile);
        setUserSettings(bundle.settings);
        setControls(bundle.controls);
        setCareer(bundle.career);
        setPlayerCareer(bundle.playerCareer);
        setTournament(bundle.tournament);
        try {
          const cloudPacks = await loadCloudDataPacks(nextUser.uid);
          if (cloudPacks.length > 0) {
            setDataPacks((prev) => {
              const merged = mergeDataPackLists(prev, cloudPacks);
              saveLocalDataPacks(merged);
              return merged;
            });
            setDataPackRev((r) => r + 1);
          }
        } catch {
          // keep local datapacks if cloud load fails
        }
        try {
          const syncedTags = await ensureAndSyncPublicTags(
            nextUser.uid,
            bundle.profile.displayName,
            nextUser.emailVerified,
            isAppOwnerUser(nextUser)
          );
          setUserTags(syncedTags);
        } catch {
          setUserTags(
            isAppOwnerUser(nextUser)
              ? { ownerId: nextUser.uid, displayName: bundle.profile.displayName, isOwner: true, isVip: false, isTester: false }
              : null
          );
        }
        if (!nextUser.emailVerified) {
          setAccountNotice('Verify your email address to enable automatic cloud saving.');
        }
        if (!bundle.tutorialSeen) {
          setShowTutorial(true);
        }
      } catch {
        setAccountNotice('Could not load saved cloud data right now. Playing with temporary session data.');
        setProfile({
          ...DEFAULT_PROFILE,
          displayName: nextUser.displayName ?? nextUser.email?.split('@')[0] ?? 'Player',
        });
      } finally {
        hydratingRef.current = false;
        setLoadingAccount(false);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    sound.applyVolumes(userSettings.masterVolume, userSettings.musicVolume, userSettings.sfxVolume, userSettings.muted);
    document.documentElement.style.setProperty('--ui-user-scale', String(userSettings.uiScale));
    if (hydratingRef.current || !authReady || !canPersistCloud || !user) return;
    saveUserSettings(userSettings);
    void syncUserAccountFields(user.uid, { settings: userSettings });
  }, [userSettings, authReady, canPersistCloud, user]);

  useEffect(() => {
    if (hydratingRef.current || !authReady || !canPersistCloud || !user) return;
    saveControls(controls);
    void syncUserAccountFields(user.uid, { controls });
  }, [controls, authReady, canPersistCloud, user]);

  const handleGuestContinue = () => {
    setPersistenceEnabled(false);
    setControlsPersistenceEnabled(false);
    hydratingRef.current = true;
    setProfile({ ...DEFAULT_PROFILE, displayName: 'Guest' });
    setUserSettings({ ...DEFAULT_USER_SETTINGS });
    setControls(structuredClone(DEFAULT_CONTROLS));
    setCareer(null);
    setPlayerCareer(null);
    setTournament(null);
    setRoute('home');
    setAccountNotice('');
    setUserTags(null);
    setShowTagManager(false);
    setIsGuest(true);
    hydratingRef.current = false;
    if (!guestTutorialShownRef.current) {
      guestTutorialShownRef.current = true;
      setShowTutorial(true);
    }
  };

  const handleSignOut = async () => {
    setActiveMatch(null);
    setActivePenalties(null);
    setShowSettings(false);
    setShowProfile(false);
    setShowControls(false);
    setShowCredits(false);
    setShowTutorial(false);
    setShowTagManager(false);
    setUserTags(null);
    setIsGuest(false);
    setAccountNotice('');
    setPersistenceEnabled(false);
    setControlsPersistenceEnabled(false);
    hydratingRef.current = true;
    setCareer(null);
    setPlayerCareer(null);
    setTournament(null);
    setProfile({ ...DEFAULT_PROFILE });
    setUserSettings({ ...DEFAULT_USER_SETTINGS });
    setControls(structuredClone(DEFAULT_CONTROLS));
    hydratingRef.current = false;
    if (user) {
      await signOut(auth).catch(() => undefined);
    }
  };

  const handleUpdateCareer = (next: CareerSave | null) => {
    setCareer(next);
    if (canPersistCloud && user) {
      void syncGameSaveSlot(user.uid, 'career', next);
    }
  };

  const handleUpdatePlayerCareer = (next: PlayerCareerSave | null) => {
    setPlayerCareer(next);
    if (canPersistCloud && user) {
      void syncGameSaveSlot(user.uid, 'player_career', next);
    }
  };

  const handleUpdateTournament = (next: TournamentSave | null) => {
    setTournament(next);
    if (canPersistCloud && user) {
      void syncGameSaveSlot(user.uid, 'tournament', next);
    }
  };

  const commitDataPacks = (next: DataPackRecord[]) => {
    setDataPacks(next);
    saveLocalDataPacks(next);
    setDataPackRev((r) => r + 1);
  };

  const handleSaveDataPack = (pack: DataPackRecord) => {
    const exists = dataPacks.some((p) => p.id === pack.id);
    const next = exists ? dataPacks.map((p) => (p.id === pack.id ? pack : p)) : [pack, ...dataPacks];
    commitDataPacks(next);
    if (canPersistCloud && user) {
      void syncCloudDataPack(user.uid, pack).catch(() => undefined);
    }
  };

  const handleToggleDataPack = (packId: string) => {
    const target = dataPacks.find((p) => p.id === packId);
    if (!target) return;
    const updated = { ...target, enabled: !target.enabled, updatedAt: Date.now() };
    const next = dataPacks.map((p) => (p.id === packId ? updated : p));
    commitDataPacks(next);
    if (canPersistCloud && user) {
      void syncCloudDataPack(user.uid, updated).catch(() => undefined);
    }
  };

  const handleDeleteDataPack = (packId: string) => {
    const next = dataPacks.filter((p) => p.id !== packId);
    commitDataPacks(next);
    if (canPersistCloud && user) {
      void deleteCloudDataPack(user.uid, packId).catch(() => undefined);
    }
  };

  const handleImportDataPack = (pack: DataPackRecord) => {
    handleSaveDataPack(pack);
  };

  const handleUpdateProfile = (next: LifetimeProfile) => {
    setProfile(next);
    if (canPersistCloud && user) {
      saveProfile(next);
      void syncUserAccountFields(user.uid, {
        displayName: next.displayName,
        avatarColor: next.avatarColor,
        avatarEmoji: next.avatarEmoji,
        preferredTeamId: next.preferredTeamId,
        badge: next.badge,
      });
      void syncPublicTagDisplayName(user.uid, next.displayName).catch(() => undefined);
      setUserTags((prev) => (prev ? { ...prev, displayName: next.displayName } : prev));
    }
  };

  const handleResetSettings = () => {
    const fresh = resetUserSettingsOnly();
    setUserSettings(fresh);
    const defaultCtrl = structuredClone(DEFAULT_CONTROLS);
    setControls(defaultCtrl);
    if (canPersistCloud && user) {
      saveControls(defaultCtrl);
      void syncUserAccountFields(user.uid, { settings: fresh, controls: defaultCtrl });
    }
  };

  const recordResult = (result: MatchResult, side: 'home' | 'away', trophyName?: string) => {
    setProfile((prev) => {
      const next = recordMatchIntoProfile(prev, result, side, trophyName);
      if (canPersistCloud && user) {
        void syncUserAccountFields(user.uid, {
          matchesPlayed: next.matchesPlayed,
          wins: next.wins,
          draws: next.draws,
          losses: next.losses,
          goals: next.goals,
          assists: next.assists,
          penaltiesWon: next.penaltiesWon,
          trophies: next.trophies,
        });
      }
      return next;
    });
  };

  const launchPracticeMode = (homeTeamId = 'real_madrid', awayTeamId = 'barcelona', withKeeper = true) => {
    setActiveMatch({
      mode: 'practice',
      practiceWithKeeper: withKeeper,
      label: withKeeper ? 'Practice Mode · With Keeper' : 'Practice Mode · Open Goal',
      homeTeamId,
      awayTeamId,
      settings: {
        stadiumId: 'classic',
        themeId: 'night_stadium',
        teamSize: 1,
        timeLimitSeconds: 0,
        scoreLimit: 0,
        difficulty: 'pro',
        extraTimeGoldenGoal: false,
        penaltiesAfterExtraTime: false,
      },
      userSide: 'home',
      onExit: () => setActiveMatch(null),
    });
  };

  const handleFinishTutorial = (goToPractice?: boolean) => {
    setShowTutorial(false);
    if (canPersistCloud && user) {
      void syncUserAccountFields(user.uid, { tutorialSeen: true });
    }
    if (goToPractice) {
      launchPracticeMode(profile.preferredTeamId || 'real_madrid', 'barcelona', true);
    }
  };

  const launchQuickMatch = (homeTeamId = 'real_madrid', label = 'Quick Match · El Clásico 2026/27') => {
    const awayTeamId = homeTeamId === 'real_madrid' ? 'barcelona' : 'real_madrid';
    const timeLimitSeconds = userSettings.defaultMatchMinutes * 60;
    setActiveMatch({
      mode: 'kickoff',
      label,
      homeTeamId,
      awayTeamId,
      settings: {
        stadiumId: 'classic',
        themeId: 'night_stadium',
        teamSize: 2,
        timeLimitSeconds,
        scoreLimit: 5,
        difficulty: 'pro',
        extraTimeGoldenGoal: true,
        penaltiesAfterExtraTime: true,
      },
      userSide: 'home',
      onComplete: (res) => {
        recordResult(res, 'home');
        setActiveMatch(null);
      },
      onGoToPenalties: (tiedResult) => {
        setActiveMatch(null);
        setActivePenalties({
          homeTeamId: tiedResult.homeTeamId,
          awayTeamId: tiedResult.awayTeamId,
          label: 'Quick Match · Penalty Shootout',
          themeId: 'night_stadium',
          mode: 'vs_cpu',
          userSide: 'home',
          difficulty: 'pro',
          baseScore: { home: tiedResult.homeScore, away: tiedResult.awayScore },
          onComplete: (winner) => {
            recordResult({ ...tiedResult, penaltyWinner: winner }, 'home');
            setActivePenalties(null);
          },
          onExit: () => setActivePenalties(null),
        });
      },
      onExit: () => setActiveMatch(null),
    });
  };

  const launchQuickPenalties = () => {
    setActivePenalties({
      homeTeamId: 'real_madrid',
      awayTeamId: 'barcelona',
      label: 'Penalty Shootout · El Clásico 2026/27',
      themeId: 'night_stadium',
      mode: 'vs_cpu',
      userSide: 'home',
      difficulty: 'pro',
      onExit: () => setActivePenalties(null),
    });
  };

  const handleStartKickOff = (
    homeTeamId: string,
    awayTeamId: string,
    settings: MatchSettings,
    mode: 'kickoff' | 'penalties' | 'practice',
    practiceWithKeeper = true
  ) => {
    if (mode === 'practice') {
      setActiveMatch({
        mode: 'practice',
        practiceWithKeeper,
        label: practiceWithKeeper ? 'Practice Mode · With Keeper' : 'Practice Mode · Open Goal',
        homeTeamId,
        awayTeamId,
        settings: {
          ...settings,
          teamSize: 1,
          timeLimitSeconds: 0,
          scoreLimit: 0,
          extraTimeGoldenGoal: false,
          penaltiesAfterExtraTime: false,
        },
        userSide: 'home',
        onExit: () => setActiveMatch(null),
      });
      return;
    }

    if (mode === 'penalties') {
      setActivePenalties({
        homeTeamId,
        awayTeamId,
        label: 'Penalty Shootout · 2026/27',
        themeId: settings.themeId,
        mode: 'vs_cpu',
        userSide: 'home',
        difficulty: settings.difficulty,
        onExit: () => setActivePenalties(null),
      });
      return;
    }

    setActiveMatch({
      mode,
      label: 'Kick Off · 2026/27',
      homeTeamId,
      awayTeamId,
      settings,
      userSide: 'home',
      onComplete: (res) => {
        recordResult(res, 'home');
        setActiveMatch(null);
      },
      onGoToPenalties: settings.penaltiesAfterExtraTime
        ? (tiedResult) => {
            setActiveMatch(null);
            setActivePenalties({
              homeTeamId: tiedResult.homeTeamId,
              awayTeamId: tiedResult.awayTeamId,
              label: 'Kick Off · Penalty Shootout',
              themeId: settings.themeId,
              mode: 'vs_cpu',
              userSide: 'home',
              difficulty: settings.difficulty,
              baseScore: { home: tiedResult.homeScore, away: tiedResult.awayScore },
              onExit: () => setActivePenalties(null),
            });
          }
        : undefined,
      onExit: () => setActiveMatch(null),
    });
  };

  const handlePlayCareerFixture = (opts: {
    fixtureId: string;
    homeTeamId: string;
    awayTeamId: string;
    label: string;
    settings: MatchSettings;
    homeLineup?: PlayerProfile[];
    awayLineup?: PlayerProfile[];
    userSide: 'home' | 'away';
    mode?: 'manager' | 'player';
    competition?: 'league' | 'champions_league' | 'world_cup';
    cupMatchId?: string;
  }) => {
    const isCup = opts.competition === 'champions_league' || opts.competition === 'world_cup';
    const isGroupCupMatch = isCup && Boolean(opts.cupMatchId?.includes('_g'));
    const commitResult = (res: MatchResult, penalties?: { homePenScore: number; awayPenScore: number }) => {
      let trophyWon: string | undefined;
      if (isCup && opts.cupMatchId && opts.competition && opts.competition !== 'league') {
        if (opts.mode === 'player' && playerCareer) {
          const updated = applyPlayerCareerCupMatchResult(playerCareer, opts.competition, opts.cupMatchId, res, penalties);
          handleUpdatePlayerCareer(updated);
          const cup = opts.competition === 'world_cup' ? updated.worldCup : updated.championsLeague;
          if (cup?.completed && cup.championTeamId === cup.userTeamId) {
            trophyWon = cup.name;
          }
        } else if (career) {
          const updated = applyCareerCupMatchResult(career, opts.competition, opts.cupMatchId, res, penalties);
          handleUpdateCareer(updated);
          const cup = opts.competition === 'world_cup' ? updated.worldCup : updated.championsLeague;
          if (cup?.completed && cup.championTeamId === cup.userTeamId) {
            trophyWon = cup.name;
          }
        }
      } else if (opts.mode === 'player' && playerCareer) {
        const updated = applyPlayerCareerMatchResult(playerCareer, opts.fixtureId, res);
        handleUpdatePlayerCareer(updated);
        if (updated.completed && updated.standings[0]?.teamId === updated.clubId) {
          trophyWon = `Player Career Champion ${updated.seasonLabel}`;
        }
      } else if (career) {
        const updated = applyCareerMatchResult(career, opts.fixtureId, res);
        handleUpdateCareer(updated);
        if (updated.completed && updated.championTeamId === updated.teamId) {
          trophyWon = `League Champion ${updated.seasonLabel}`;
        }
      }
      recordResult(res, opts.userSide, trophyWon);
    };

    setActiveMatch({
      mode: 'career',
      label: opts.label,
      homeTeamId: opts.homeTeamId,
      awayTeamId: opts.awayTeamId,
      settings: opts.settings,
      homeLineup: opts.homeLineup,
      awayLineup: opts.awayLineup,
      userSide: opts.userSide,
      allowDraw: !isCup || isGroupCupMatch,
      onComplete: (res: MatchResult) => {
        commitResult(res);
        setActiveMatch(null);
        setRoute('career');
      },
      onGoToPenalties: isCup && !isGroupCupMatch
        ? (tiedResult: MatchResult) => {
            setActiveMatch(null);
            setActivePenalties({
              homeTeamId: opts.homeTeamId,
              awayTeamId: opts.awayTeamId,
              label: `${opts.label} · Penalties`,
              themeId: opts.settings.themeId,
              mode: 'vs_cpu',
              userSide: opts.userSide,
              difficulty: opts.settings.difficulty,
              baseScore: { home: tiedResult.homeScore, away: tiedResult.awayScore },
              onComplete: (winner, homePenScore, awayPenScore) => {
                commitResult({ ...tiedResult, penaltyWinner: winner }, { homePenScore, awayPenScore });
                setActivePenalties(null);
                setRoute('career');
              },
              onExit: () => {
                setActivePenalties(null);
                setRoute('career');
              },
            });
          }
        : undefined,
      onExit: () => {
        setActiveMatch(null);
        setRoute('career');
      },
    });
  };

  const handlePlayTournamentMatch = (opts: {
    matchId: string;
    homeTeamId: string;
    awayTeamId: string;
    label: string;
    settings: MatchSettings;
    userSide: 'home' | 'away';
  }) => {
    const matchObj = tournament?.matches.find((m) => m.id === opts.matchId);
    const isGroupOrLeague = Boolean(matchObj?.isGroupOrLeague || matchObj?.round === -1);
    setActiveMatch({
      mode: 'tournament',
      label: opts.label,
      homeTeamId: opts.homeTeamId,
      awayTeamId: opts.awayTeamId,
      settings: opts.settings,
      userSide: opts.userSide,
      allowDraw: isGroupOrLeague,
      onComplete: (res: MatchResult) => {
        let trophyWon: string | undefined;
        if (tournament) {
          const played = tournament.matches.find((m) => m.id === opts.matchId);
          let updated = applyTournamentMatchResult(tournament, opts.matchId, res.homeScore, res.awayScore);
          if (played) {
            updated = simulateOtherBracketMatchesInRound(updated, played.round, played.matchday);
          }
          if (updated.completed && updated.championTeamId === updated.userTeamId) {
            trophyWon = updated.name;
          }
          setTournament(updated);
          if (canPersistCloud && user) void syncGameSaveSlot(user.uid, 'tournament', updated);
        }
        recordResult(res, opts.userSide, trophyWon);
        setActiveMatch(null);
        setRoute('tournament');
      },
      onGoToPenalties: isGroupOrLeague ? undefined : (tiedResult: MatchResult) => {
        setActiveMatch(null);
        setActivePenalties({
          homeTeamId: opts.homeTeamId,
          awayTeamId: opts.awayTeamId,
          label: `${opts.label} · Penalties`,
          themeId: opts.settings.themeId,
          mode: 'vs_cpu',
          userSide: opts.userSide,
          difficulty: opts.settings.difficulty,
          baseScore: { home: tiedResult.homeScore, away: tiedResult.awayScore },
          onComplete: (winner, homePenScore, awayPenScore) => {
            let trophyWon: string | undefined;
            if (tournament) {
              const played = tournament.matches.find((m) => m.id === opts.matchId);
              let updated = applyTournamentMatchResult(
                tournament,
                opts.matchId,
                tiedResult.homeScore,
                tiedResult.awayScore,
                { homePenScore, awayPenScore }
              );
              if (played) {
                updated = simulateOtherBracketMatchesInRound(updated, played.round);
              }
              if (updated.completed && updated.championTeamId === updated.userTeamId) {
                trophyWon = updated.name;
              }
              handleUpdateTournament(updated);
            }
            recordResult({ ...tiedResult, penaltyWinner: winner }, opts.userSide, trophyWon);
            setActivePenalties(null);
            setRoute('tournament');
          },
          onExit: () => {
            setActivePenalties(null);
            setRoute('tournament');
          },
        });
      },
      onExit: () => {
        setActiveMatch(null);
        setRoute('tournament');
      },
    });
  };

  const handleStartLocal2PFromMP = (homeTeamId: string, awayTeamId: string) => {
    setActiveMatch({
      mode: 'local_2p',
      label: 'Local 2-Player Duel',
      homeTeamId,
      awayTeamId,
      settings: {
        stadiumId: 'classic',
        themeId: 'classic_turf',
        teamSize: 1,
        timeLimitSeconds: userSettings.defaultMatchMinutes * 60,
        scoreLimit: 5,
        difficulty: 'pro',
        extraTimeGoldenGoal: true,
      },
      userSide: 'both',
      onExit: () => {
        setActiveMatch(null);
        setRoute('multiplayer');
      },
    });
  };

  if (!authReady || loadingAccount) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#0C1116] text-slate-200 gap-4 px-6">
        <BrandLogo className="w-72 sm:w-96" />
        <div className="text-xs text-slate-400">
          {loadingAccount ? 'Loading your account...' : 'Starting up...'}
        </div>
      </div>
    );
  }

  if (!user && !isGuest) {
    return (
      <AuthGate
        onGuestContinue={handleGuestContinue}
        onNotice={(msg) => setAccountNotice(msg)}
      />
    );
  }

  if (activePenalties) {
    return (
      <>
        <PenaltyShootoutView
          config={{
            ...activePenalties,
            controls,
            controlsModalOpen: showControls,
            onOpenControls: () => setShowControls(true),
            userSettings,
          }}
        />
        {showControls && (
          <ControlsModal
            bindings={controls}
            onChange={setControls}
            onClose={() => setShowControls(false)}
          />
        )}
      </>
    );
  }

  if (activeMatch) {
    return (
      <>
        <PitchView
          config={{
            ...activeMatch,
            controls,
            controlsModalOpen: showControls,
            onOpenControls: () => setShowControls(true),
            userSettings,
          }}
        />
        {showControls && (
          <ControlsModal
            bindings={controls}
            onChange={setControls}
            onClose={() => setShowControls(false)}
          />
        )}
      </>
    );
  }

  const navItems: Array<{ id: RouteId; label: string }> = [
    { id: 'home', label: t(lang, 'nav.home') },
    { id: 'kickoff', label: t(lang, 'nav.kickoff') },
    { id: 'career', label: t(lang, 'nav.career') },
    { id: 'tournament', label: t(lang, 'nav.tournament') },
    { id: 'multiplayer', label: t(lang, 'nav.multiplayer') },
    { id: 'datapacks', label: 'Datapacks' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0C1116] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-[#0C1116]/90 backdrop-blur-md border-b border-white/10">
        <button
          onClick={() => setRoute('home')}
          className="inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="FootVerse 27 Home"
        >
          <BrandLogo className="w-[124px] sm:w-[144px]" />
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((nav) => {
            const active = route === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setRoute(nav.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#1DB954] text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {!isGuest && userTags && (userTags.isOwner || userTags.isVip || userTags.isTester) && (
            <PlayerTagBadges tags={userTags} className="hidden xl:inline-flex" />
          )}
          {isAppOwner && (
            <button
              onClick={() => setShowTagManager(true)}
              title="Manage VIP & Tester Tags"
              aria-label="Manage VIP & Tester Tags"
              className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-xs font-bold text-amber-200 transition cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tags</span>
            </button>
          )}
          {isGuest ? (
            <button
              onClick={handleSignOut}
              title="Sign in to save your progress"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 rounded-lg transition cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              Guest · Not Saved
            </button>
          ) : (
            <button
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-slate-300" />
            </button>
          )}
          <button
            onClick={() => setShowProfile(true)}
            title={t(lang, 'nav.profile')}
            aria-label={t(lang, 'nav.profile')}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
          >
            <User className="w-4 h-4 text-slate-200" />
          </button>
          <button
            onClick={() => setShowTutorial(true)}
            title="Full Game Tutorial"
            aria-label="Full Game Tutorial"
            className="h-8 px-2.5 rounded-lg inline-flex items-center gap-1.5 bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 transition cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#3BE477]" />
            <span className="hidden lg:inline">Tutorial</span>
          </button>
          <button
            onClick={() => setShowSettings(true)}
            title={t(lang, 'nav.settings')}
            aria-label={t(lang, 'nav.settings')}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-200" />
          </button>
          <button
            onClick={() => launchQuickMatch()}
            className="px-3.5 py-2 text-xs font-semibold text-[#052E16] bg-[#1DB954] hover:bg-[#17A348] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t(lang, 'nav.quickMatch')}
          </button>
        </div>
      </header>

      {/* Notice Banner (e.g., verify email or guest reminder on mobile) */}
      {(accountNotice || isGuest) && (
        <div className={`px-4 py-2 text-xs flex items-center justify-between gap-3 border-b ${isGuest ? 'bg-amber-500/10 border-amber-400/20 text-amber-100 sm:hidden' : 'bg-[#1DB954]/10 border-[#1DB954]/25 text-slate-100'}`}>
          <span>{accountNotice || 'Playing as Guest — progress will not be saved.'}</span>
          {isGuest ? (
            <button onClick={handleSignOut} className="font-bold text-amber-300 whitespace-nowrap cursor-pointer">
              Sign In
            </button>
          ) : (
            <button onClick={() => setAccountNotice('')} aria-label="Dismiss notice" className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Mobile Compact Nav */}
      <nav className="md:hidden flex items-center gap-1 px-4 py-2 border-b border-white/5 overflow-x-auto bg-[#0E141B]">
        {navItems.map((nav) => (
          <button
            key={nav.id}
            onClick={() => setRoute(nav.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              route === nav.id ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400'
            }`}
          >
            {nav.label}
          </button>
        ))}
      </nav>

      {/* Main Content View */}
      <main className="flex-1">
        {route === 'home' && (
          <HomeHub
            key={`home_${dataPackRev}`}
            lang={lang}
            career={career}
            tournament={tournament}
            onNavigate={setRoute}
            onQuickMatch={() => launchQuickMatch()}
            onQuickPenalties={launchQuickPenalties}
            onInspectTeam={(id) => setInspectTeamId(id)}
          />
        )}
        {route === 'kickoff' && (
          <KickOffView
            key={`kickoff_${dataPackRev}`}
            controls={controls}
            onOpenControls={() => setShowControls(true)}
            onStartMatch={handleStartKickOff}
          />
        )}
        {route === 'career' && (
          <CareerComingSoon
            onNavigate={setRoute}
            onOpenTutorial={() => setShowTutorial(true)}
          />
        )}
        {route === 'tournament' && (
          <TournamentView
            key={`tournament_${dataPackRev}`}
            tournament={tournament}
            onUpdateTournament={handleUpdateTournament}
            onPlayMatch={handlePlayTournamentMatch}
          />
        )}
        {route === 'multiplayer' && (
          <MultiplayerView
            key={`mp_${dataPackRev}`}
            controls={controls}
            controlsModalOpen={showControls}
            onOpenControls={() => setShowControls(true)}
            defaultDisplayName={profile.displayName}
            currentUid={canPersistCloud ? user?.uid : undefined}
            currentUserTags={userTags}
          />
        )}
        {route === 'datapacks' && (
          <DataPacksView
            packs={dataPacks}
            onCreateOrUpdatePack={handleSaveDataPack}
            onDeletePack={handleDeleteDataPack}
            onTogglePack={handleToggleDataPack}
            onImportPack={handleImportDataPack}
            defaultAuthor={profile.displayName}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="px-6 xl:px-12 py-6 border-t border-white/5 text-xs text-slate-500 max-w-[1680px] mx-auto w-full flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>{t(lang, 'footer.tagline')}</span>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <span className="hidden lg:inline">
            {t(lang, 'nav.controls')}: {formatKeyCode(controls.p1.up)}
            {formatKeyCode(controls.p1.left)}
            {formatKeyCode(controls.p1.down)}
            {formatKeyCode(controls.p1.right)} · {formatKeyCode(controls.p1.kick)} ·{' '}
            {formatKeyCode(controls.p1.switchPlayer)}
          </span>
          <button
            onClick={() => setShowControls(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5" />
            {t(lang, 'nav.controls')}
          </button>
          <button
            onClick={() => setRoute('datapacks')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-[#3BE477]" />
            Datapacks
          </button>
          <button
            onClick={() => setShowTutorial(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#3BE477]" />
            Tutorial
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            {t(lang, 'nav.settings')}
          </button>
          <button
            onClick={() => setShowCredits(true)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            {t(lang, 'nav.credits')}
          </button>
        </div>
      </footer>

      {showControls && (
        <ControlsModal
          bindings={controls}
          onChange={setControls}
          onClose={() => setShowControls(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          settings={userSettings}
          controls={controls}
          onChange={setUserSettings}
          onOpenControls={() => {
            setShowSettings(false);
            setShowControls(true);
          }}
          onResetDefaults={handleResetSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showProfile && (
        <ProfileModal
          profile={profile}
          lang={lang}
          uid={canPersistCloud ? user?.uid : undefined}
          tags={userTags}
          isAppOwner={isAppOwner}
          onOpenTagManager={() => {
            setShowProfile(false);
            setShowTagManager(true);
          }}
          onSave={handleUpdateProfile}
          onClose={() => setShowProfile(false)}
        />
      )}

      {showTagManager && isAppOwner && user && (
        <TagManagerModal
          currentOwnerUid={user.uid}
          onTagsChanged={(updated) => {
            if (updated.ownerId === user.uid) {
              setUserTags(updated);
            }
          }}
          onClose={() => setShowTagManager(false)}
        />
      )}

      {showCredits && (
        <CreditsModal lang={lang} onClose={() => setShowCredits(false)} />
      )}

      {showTutorial && (
        <TutorialModal controls={controls} onFinish={handleFinishTutorial} />
      )}

      {inspectTeamId && (
        <TeamPickerModal
          title={`${getTeamById(inspectTeamId).name} · 2026/27 Squad`}
          selectedId={inspectTeamId}
          onSelect={(id) => {
            setInspectTeamId(null);
            launchQuickMatch(id, `${getTeamById(id).shortName} · Quick Match`);
          }}
          onClose={() => setInspectTeamId(null)}
        />
      )}
    </div>
  );
}

interface HomeHubProps {
  lang: LanguageCode;
  career: CareerSave | null;
  tournament: TournamentSave | null;
  onNavigate: (r: RouteId) => void;
  onQuickMatch: () => void;
  onQuickPenalties: () => void;
  onInspectTeam: (id: string) => void;
}

function HomeHub({ lang, career, tournament, onNavigate, onQuickMatch, onQuickPenalties, onInspectTeam }: HomeHubProps) {
  const featuredClubs = getClubTeams().slice(0, 8);
  const featuredNations = getNationalTeams().slice(0, 12);

  return (
    <div className="animate-view-in">
      {/* Full-Width Stadium Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <img
          src={heroStadiumImg}
          alt="Floodlit European football stadium at dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1116] via-[#0C1116]/82 to-[#0C1116]/35" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0C1116] via-transparent to-transparent" />

        <div className="relative w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-16 sm:py-24 xl:py-28">
          <div className="mb-5 -ml-2">
            <BrandLogo className="w-[260px] sm:w-[360px] lg:w-[440px]" />
          </div>
          <p className="text-xs font-medium text-[#1DB954] tracking-wide">{t(lang, 'hero.eyebrow')}</p>
          <h1
            className="font-display font-extrabold text-white tracking-tight mt-2 max-w-3xl leading-[0.95]"
            style={{ fontSize: 'clamp(2.6rem, 6.2vw, 5.25rem)', textWrap: 'balance' }}
          >
            {t(lang, 'hero.title')}
          </h1>
          <p className="mt-4 text-base text-slate-300 max-w-xl leading-relaxed">
            {t(lang, 'hero.subtitle')}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              onClick={onQuickMatch}
              className="flex items-center gap-2 px-7 py-3 bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-display font-bold text-xl tracking-wide rounded-lg transition-colors cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              {t(lang, 'hero.playQuickMatch')}
            </button>
            <button
              onClick={() => onNavigate('multiplayer')}
              className="flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/15 text-white font-medium text-sm rounded-lg transition-colors cursor-pointer"
            >
              {t(lang, 'hero.onlineMultiplayer')}
            </button>
            <button
              onClick={onQuickPenalties}
              className="flex items-center gap-2 px-6 py-3 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 font-medium text-sm rounded-lg transition-colors cursor-pointer"
            >
              {t(lang, 'hero.penaltyShootout')}
            </button>
          </div>
        </div>
      </section>

      {/* Primary 4 Game Modes */}
      <section className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <ModeCard
            icon={Play}
            title={t(lang, 'card.kickoff.title')}
            subtitle={t(lang, 'card.kickoff.subtitle')}
            meta={t(lang, 'card.kickoff.meta')}
            onClick={() => onNavigate('kickoff')}
          />
          <ModeCard
            icon={Briefcase}
            title={t(lang, 'card.career.title')}
            subtitle={t(lang, 'card.career.subtitle')}
            meta={t(lang, 'card.career.meta')}
            comingSoon
            onClick={() => onNavigate('career')}
          />
          <ModeCard
            icon={Trophy}
            title={t(lang, 'card.tournament.title')}
            subtitle={tournament ? tournament.name : t(lang, 'card.tournament.subtitle')}
            meta={tournament ? t(lang, 'card.tournament.active') : t(lang, 'card.tournament.meta')}
            onClick={() => onNavigate('tournament')}
          />
          <ModeCard
            icon={Users}
            title={t(lang, 'card.multiplayer.title')}
            subtitle={t(lang, 'card.multiplayer.subtitle')}
            meta={t(lang, 'card.multiplayer.meta')}
            onClick={() => onNavigate('multiplayer')}
          />
        </div>
      </section>

      {/* Featured Clubs */}
      <section className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 pb-12">
        <div className="flex items-end justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">{t(lang, 'home.featuredClubs')}</h2>
            <p className="text-xs text-slate-400 mt-1">{t(lang, 'home.featuredClubsSub')}</p>
          </div>
          <button
            onClick={() => onNavigate('kickoff')}
            className="text-xs font-semibold text-[#1DB954] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            {t(lang, 'home.viewAllTeams')}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {featuredClubs.map((club) => (
            <button
              key={club.id}
              onClick={() => onInspectTeam(club.id)}
              className="group p-3.5 rounded-lg bg-[#141B23] border border-white/5 hover:border-[#1DB954] transition-colors flex flex-col items-center gap-2.5 cursor-pointer"
            >
              <TeamCrest team={club} size={42} className="group-hover:scale-105 transition-transform" />
              <div className="text-center min-w-0 w-full">
                <div className="text-xs font-semibold text-white truncate">{club.shortName}</div>
                <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">{club.rating} OVR</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* National Teams Strip */}
      <section className="w-full max-w-[1680px] mx-auto px-5 sm:px-8 xl:px-12 pb-16">
        <div className="pb-4 border-b border-white/10">
          <h2 className="font-display text-3xl font-bold text-white tracking-tight">{t(lang, 'home.nationalTeams')}</h2>
          <p className="text-xs text-slate-400 mt-1">{t(lang, 'home.nationalTeamsSub')}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {featuredNations.map((nation) => (
            <button
              key={nation.id}
              onClick={() => onInspectTeam(nation.id)}
              className="p-3.5 rounded-lg bg-[#141B23] border border-white/5 hover:border-[#1DB954] transition-colors flex items-center gap-3 text-left cursor-pointer"
            >
              <TeamCrest team={nation} size={34} />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">{nation.shortName}</div>
                <div className="text-[11px] font-mono tabular-nums text-slate-400">{nation.rating} OVR</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function CareerComingSoon({
  onNavigate,
  onOpenTutorial,
}: {
  onNavigate: (r: RouteId) => void;
  onOpenTutorial: () => void;
}) {
  return (
    <div className="max-w-3xl mx-auto px-6 py-16 sm:py-24 animate-view-in">
      <div className="bg-[#141B23] border border-white/10 rounded-2xl p-8 sm:p-12 text-center space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center">
          <Clock className="w-8 h-8 text-amber-300" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Coming Soon</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
            Career Mode
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
            Both <span className="text-white font-semibold">Manager Career</span> and{' '}
            <span className="text-white font-semibold">Player Career</span> are currently being rebuilt from the ground up so they can come back bigger, deeper, and smoother.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate('kickoff')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1DB954] hover:bg-[#17A348] text-[#052E16] font-bold text-sm transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Play Kick Off
          </button>
          <button
            onClick={() => onNavigate('tournament')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            Tournaments
          </button>
          <button
            onClick={() => onNavigate('multiplayer')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition cursor-pointer"
          >
            <Users className="w-4 h-4 text-sky-300" />
            Multiplayer
          </button>
          <button
            onClick={onOpenTutorial}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold text-sm transition cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#3BE477]" />
            Tutorial
          </button>
        </div>
      </div>
    </div>
  );
}

const ModeCard: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  meta: string;
  comingSoon?: boolean;
  onClick: () => void;
}> = ({ icon: Icon, title, subtitle, meta, comingSoon, onClick }) => (
  <button
    onClick={onClick}
    className={`group p-6 rounded-xl bg-[#141B23] border transition-colors text-left flex flex-col justify-between min-h-[190px] cursor-pointer ${
      comingSoon ? 'border-amber-400/25 hover:border-amber-400/50' : 'border-white/10 hover:border-[#1DB954]'
    }`}
  >
    <div>
      <div className="flex items-center justify-between">
        <Icon className={`w-5 h-5 ${comingSoon ? 'text-amber-300' : 'text-[#1DB954]'}`} />
        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
      </div>
      <h3 className="font-display text-3xl font-bold text-white mt-4 leading-none">{title}</h3>
      <p className="text-xs text-slate-400 mt-2 leading-relaxed">{subtitle}</p>
    </div>
    <div className={`pt-4 mt-4 border-t border-white/5 text-xs font-medium ${comingSoon ? 'text-amber-300' : 'text-slate-500'}`}>
      {meta}
    </div>
  </button>
);
