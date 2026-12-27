'use client';

import {
  ArrowLeft,
  Settings,
  MapPin,
  Edit3,
  Wallet,
  Trophy,
  Target,
  Zap,
  Activity,
  UserPlus,
  ChevronRight,
  ChevronLeft,
  LogOut,
  CreditCard,
  User as UserIcon,
  Gift,
  Mail,
  Phone,
  Key,
  Trash,
  FileText,
  Shield,
  ShieldCheck,
  Plus,
  Building2,
  Palette,
  Sparkles,
  Award,
  Crown,
  CheckCircle2,
  ArrowUpRight,
  Compass,
  Flame,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ContextSwitcher from '@/components/ContextSwitcher';
import { ThemeSelector, ThemeModal } from '@/components/theme';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { UserService, UserResponse, SportsProfileResponse } from '@/lib/api/user';
import { compressImageFile, COMPRESSION_PRESETS } from '@/lib/utils/imageCompression';
import { OrganizationService, Organization } from '@/lib/api/organization';
import { LocationService, FALLBACK_INDIAN_STATES, FALLBACK_STATE_DISTRICTS } from '@/lib/api/location';
import { RewardsService } from '@/lib/api/rewards';
import { MatchService, Match } from '@/lib/api/matches';

export default function ProfilePage() {
  const { userId: playerId, userUuid, token, logout, userEmail, userPhone, setUserEmail, isSuperAdmin, role } = useAuthStore();
  const {
    activeWorkspaceId,
    organizations: storeOrgs,
    setOrganizations: setStoreOrganizations,
    personalProfile,
    setPersonalProfile,
  } = useWorkspaceStore();
  const [profile, setProfile] = useState<UserResponse | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [userCredits, setUserCredits] = useState<number | null>(null);
  const [userMatches, setUserMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  const { theme, mode } = useAthlonTheme();

  const isUserSuperAdmin = Boolean(
    role === 'PLATFORM_SUPER_ADMIN' ||
    (Array.isArray(profile?.roles) && profile.roles.includes('PLATFORM_SUPER_ADMIN')) ||
    profile?.primaryRole === 'PLATFORM_SUPER_ADMIN' ||
    (typeof isSuperAdmin === 'function' && isSuperAdmin())
  );

  const sportsTrackRef = useRef<HTMLDivElement>(null);
  const orgsTrackRef = useRef<HTMLDivElement>(null);
  const historyTrackRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const sportsProfiles = profile?.sportsProfiles || [];
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [activeDesktopTab, setActiveDesktopTab] = useState<'all' | 'sports' | 'matches' | 'orgs' | 'identity'>('all');

  const { totalMatchesCount, winsCount, overallWinRate } = useMemo(() => {
    let wins = 0;
    let completed = 0;
    userMatches.forEach((m) => {
      if (m.status === 'COMPLETED') {
        completed++;
        const isWinner =
          m.winnerRegistrationId &&
          ((m.teamARegistrationId && m.winnerRegistrationId === m.teamARegistrationId) ||
            (m.teamBRegistrationId && m.winnerRegistrationId === m.teamBRegistrationId));
        if (isWinner) wins++;
      }
    });

    const rate = completed > 0 ? Math.round((wins / completed) * 100) : 0;
    return {
      totalMatchesCount: userMatches.length,
      winsCount: wins,
      overallWinRate: rate,
    };
  }, [userMatches]);

  const getSportStyle = (sportName: string) => {
    const s = (sportName || '').toLowerCase();
    if (s.includes('badminton')) {
      return { icon: Target, color: 'text-primary', badge: 'bg-primary/10 text-primary border-primary/25', line: 'from-primary to-emerald-400' };
    }
    if (s.includes('cricket')) {
      return { icon: Award, color: 'text-amber-400', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25', line: 'from-amber-400 to-yellow-500' };
    }
    if (s.includes('football') || s.includes('soccer')) {
      return { icon: Zap, color: 'text-emerald-400', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25', line: 'from-emerald-400 to-teal-500' };
    }
    if (s.includes('tennis') || s.includes('pickleball')) {
      return { icon: Trophy, color: 'text-sky-400', badge: 'bg-sky-500/10 text-sky-400 border-sky-500/25', line: 'from-sky-400 to-blue-500' };
    }
    return { icon: Activity, color: 'text-purple-400', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/25', line: 'from-purple-400 to-pink-500' };
  };

  const [isAddingSport, setIsAddingSport] = useState(false);
  const [newSportName, setNewSportName] = useState('Badminton');
  const [newCategory, setNewCategory] = useState('Beginner');
  const [newRanking, setNewRanking] = useState('');
  const [newHighlights, setNewHighlights] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editDistrict, setEditDistrict] = useState('');
  const [editState, setEditState] = useState('');
  const [editDob, setEditDob] = useState('');
  const [editGender, setEditGender] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [statesList, setStatesList] = useState<string[]>(FALLBACK_INDIAN_STATES);
  const [districtsList, setDistrictsList] = useState<string[]>([]);
  const [isLoadingLocations, setIsLoadingLocations] = useState(false);

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const res = await LocationService.getAllStates();
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = Array.from(new Set(res.data.map((s) => s.name))).sort();
          setStatesList(names);
        } else {
          setStatesList(FALLBACK_INDIAN_STATES);
        }
      } catch (err) {
        setStatesList(FALLBACK_INDIAN_STATES);
      }
    };
    fetchStates();
  }, []);

  useEffect(() => {
    if (!editState) {
      setDistrictsList([]);
      return;
    }

    const fetchDistricts = async () => {
      setIsLoadingLocations(true);
      try {
        const res = await LocationService.getDistrictsByStateName(editState);
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = Array.from(new Set(res.data.map((d) => d.name))).sort();
          setDistrictsList(names);
        } else if (FALLBACK_STATE_DISTRICTS[editState]) {
          setDistrictsList(FALLBACK_STATE_DISTRICTS[editState]);
        } else {
          setDistrictsList([]);
        }
      } catch (err) {
        if (FALLBACK_STATE_DISTRICTS[editState]) {
          setDistrictsList(FALLBACK_STATE_DISTRICTS[editState]);
        } else {
          setDistrictsList([]);
        }
      } finally {
        setIsLoadingLocations(false);
      }
    };

    fetchDistricts();
  }, [editState]);

  const handleEditProfileSubmit = async () => {
    if (!userUuid) return;
    setIsSavingProfile(true);
    try {
      const res = await UserService.updateUser({
        uuid: userUuid,
        firstName: editFirstName,
        lastName: editLastName,
        email: editEmail.trim() || undefined,
        phone: editPhone,
        city: editCity,
        district: editDistrict,
        state: editState,
        dob: editDob || undefined,
        gender: editGender || undefined,
      });
      if (res.success && res.data) {
        setProfile(res.data);
        setUserEmail(res.data.email || null);
        if (personalProfile) {
          setPersonalProfile({
            ...personalProfile,
            name: `${res.data.firstName || ''} ${res.data.lastName || ''}`.trim(),
            avatar: res.data.photo ? UserService.getPhotoUrl(res.data.photo) : personalProfile.avatar,
          });
        }
        setIsEditingProfile(false);
      }
    } catch (error) {
      console.error('Failed to update profile', error);
    } finally {
      setIsSavingProfile(false);
    }
  };

  // ── DOB / Gender display helpers ──
  const parseDob = (dob?: string) => {
    if (!dob) return null;
    const [y, m, d] = dob.split('T')[0].split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  };

  const formatDob = (dob?: string) => {
    const date = parseDob(dob);
    if (!date) return '';
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getAge = (dob?: string) => {
    const date = parseDob(dob);
    if (!date) return null;
    const today = new Date();
    let age = today.getFullYear() - date.getFullYear();
    const beforeBirthday =
      today.getMonth() < date.getMonth() ||
      (today.getMonth() === date.getMonth() && today.getDate() < date.getDate());
    if (beforeBirthday) age -= 1;
    return age >= 0 ? age : null;
  };

  const formatGender = (g?: string) => (g ? g.charAt(0).toUpperCase() + g.slice(1).toLowerCase() : '');

  // ── Profile completion (each field carries equal weight) ──
  const completionFields: { key: string; label: string; done: boolean }[] = [
    { key: 'photo', label: 'Photo', done: !!profile?.photo },
    { key: 'firstName', label: 'First Name', done: !!profile?.firstName?.trim() },
    { key: 'lastName', label: 'Last Name', done: !!profile?.lastName?.trim() },
    { key: 'email', label: 'Email', done: !!(profile?.email || userEmail) },
    { key: 'phone', label: 'Phone', done: !!profile?.phone?.trim() },
    { key: 'dob', label: 'Date of Birth', done: !!profile?.dob },
    { key: 'gender', label: 'Gender', done: !!profile?.gender },
    { key: 'state', label: 'State', done: !!profile?.state },
    { key: 'district', label: 'District', done: !!profile?.district },
    { key: 'city', label: 'City', done: !!profile?.city?.trim() },
  ];
  const completedCount = completionFields.filter((f) => f.done).length;
  const completionPercent = Math.round((completedCount / completionFields.length) * 100);
  const missingFields = completionFields.filter((f) => !f.done);

  const openEditProfile = () => {
    setEditFirstName(profile?.firstName || '');
    setEditLastName(profile?.lastName || '');
    setEditEmail(profile?.email || userEmail || '');
    setEditPhone(profile?.phone || userPhone || '');
    setEditCity(profile?.city || '');
    setEditDistrict(profile?.district || '');
    setEditState(profile?.state || '');
    setEditDob(profile?.dob || '');
    setEditGender(profile?.gender || '');
    setIsEditingProfile(true);
  };

  const completionCard = profile && (
    <section
      id="profile-completion-card"
      className="bg-surface border border-foreground/5 rounded-xl p-3.5 shadow-sm"
    >
      <div className="flex items-center gap-3">
        {/* Circular progress ring */}
        <div className="relative w-12 h-12 shrink-0">
          <svg viewBox="0 0 36 36" className="w-12 h-12 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-foreground/10" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              strokeWidth="3.5"
              strokeLinecap="round"
              stroke="var(--athlon-primary)"
              strokeDasharray={`${(completionPercent / 100) * 97.4} 97.4`}
              style={{ transition: 'stroke-dasharray 0.6s ease' }}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[11px] font-black text-foreground">
            {completionPercent}%
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/70">
              Profile Completion
            </span>
            </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-foreground/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${completionPercent}%`, transition: 'width 0.6s ease' }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-foreground/60 font-medium">
            {completionPercent === 100
              ? 'Your profile is complete. Nice work!'
              : 'Complete your profile to get better match & tournament recommendations.'}
          </p>
        </div>
      </div>
    </section>
  );

  const handleAddSportsProfile = async () => {
    if (!userUuid) return;
    setIsSubmitting(true);
    try {
      const res = await UserService.addSportsProfile({
        userUuid,
        sportName: newSportName,
        category: newCategory,
        currentRanking: newRanking ? parseInt(newRanking) : undefined,
        careerHighlights: newHighlights,
      });
      if (res.success) {
        setIsAddingSport(false);
        setNewRanking('');
        setNewHighlights('');
        const profileRes = await UserService.getUserByUuid(userUuid);
        if (profileRes.success && profileRes.data) {
          setProfile(profileRes.data);
          setSelectedSportId(res.data.uuid);
        }
      }
    } catch (error) {
      console.error('Failed to add sports profile', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (sportsProfiles.length > 0 && !selectedSportId) {
      setSelectedSportId(sportsProfiles[0].uuid);
    }
  }, [sportsProfiles, selectedSportId]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    }
    if (isSettingsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSettingsOpen]);

  useEffect(() => {
    if (!userUuid && !playerId && !token) {
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      if (!userUuid) {
        setLoading(false);
        return;
      }
      try {
        const [res, orgsRes, walletRes] = await Promise.allSettled([
          UserService.getUserByUuid(userUuid),
          OrganizationService.getByUserUuid(userUuid),
          RewardsService.getWallet(userUuid),
        ]);
        if (res.status === 'fulfilled' && res.value?.success && res.value.data) {
          const data = res.value.data;
          setProfile(data);

          // Dynamically sync Super Admin role if present on profile
          const dynamicRoles: string[] = data.roles || [];
          const dynamicPrimaryRole: string = data.primaryRole || '';
          if (dynamicRoles.includes('PLATFORM_SUPER_ADMIN') || dynamicPrimaryRole === 'PLATFORM_SUPER_ADMIN') {
            useAuthStore.setState({
              role: 'PLATFORM_SUPER_ADMIN',
              platformRoles: Array.from(new Set([...(useAuthStore.getState().platformRoles || []), 'PLATFORM_SUPER_ADMIN'])),
            });
          }

          setEditFirstName(data.firstName || '');
          setEditLastName(data.lastName || '');
          setEditPhone(data.phone || '');
          setEditCity(data.city || '');
          setEditDistrict(data.district || '');
          setEditState(data.state || '');
          setEditDob(data.dob || '');
          setEditGender(data.gender || '');
          setPersonalProfile({
            id: data.uuid,
            name: `${data.firstName || ''} ${data.lastName || ''}`.trim(),
            athlonId: '',
            avatar: data.photo ? UserService.getPhotoUrl(data.photo) : '',
          });
        }
        if (orgsRes.status === 'fulfilled' && orgsRes.value?.data && Array.isArray(orgsRes.value.data)) {
          const apiOrgs = orgsRes.value.data.map((o: any) => ({
            id: o.uuid || o.organizationUuid,
            name: o.name,
            type: o.type,
            logo: o.logo,
            role: o.role || 'MEMBER',
          }));
          setOrganizations(orgsRes.value.data);
          const currentOrgs = useWorkspaceStore.getState().organizations || [];
          const mergedMap = new Map<string, any>();
          currentOrgs.forEach((org) => mergedMap.set(org.id, org));
          apiOrgs.forEach((org: any) => mergedMap.set(org.id, org));
          setStoreOrganizations(Array.from(mergedMap.values()));
        }
        if (walletRes.status === 'fulfilled' && walletRes.value?.data) {
          setUserCredits(walletRes.value.data.balance ?? 0);
        }
        if (playerId) {
          try {
            const matchesRes = await MatchService.getByUser(Number(playerId));
            if (matchesRes?.data && Array.isArray(matchesRes.data)) {
              setUserMatches(matchesRes.data);
            } else {
              setUserMatches([]);
            }
          } catch (err) {
            console.warn('Failed to load user match history', err);
            setUserMatches([]);
          }
        }
      } catch (error) {
        console.error('Failed to fetch profile', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [playerId, userUuid, token]);

  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetUuid = userUuid || profile?.uuid;
    if (!file || !targetUuid) {
      console.warn('Upload aborted: missing file or user uuid', { file, targetUuid });
      return;
    }

    setIsUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, COMPRESSION_PRESETS.AVATAR);
      const res = await UserService.uploadProfilePhoto(targetUuid, compressed.file);
      if (res.success && res.data) {
        setProfile(res.data);
        if (personalProfile) {
          setPersonalProfile({
            ...personalProfile,
            avatar: res.data.photo ? UserService.getPhotoUrl(res.data.photo) : '',
          });
        }
      }
    } catch (error) {
      console.error('Error uploading photo', error);
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - 100% UNTOUCHED ORIGINAL DESIGN
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-20 overflow-y-auto">
        {/* Top Navbar */}
        <header className="sticky top-0 z-50 flex items-center justify-between px-4 py-3 bg-background/90 backdrop-blur-md border-b border-foreground/5 safe-header">
          <div className="flex items-center gap-2">
            <Link href="/home" className="p-1.5 -ml-1.5 text-foreground hover:text-primary transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-sm font-black uppercase tracking-wider">My Profile</h1>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className="p-1.5 -mr-1.5 text-foreground hover:text-gray-300 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>

            {isSettingsOpen && (
              <div className="absolute right-0 top-10 w-60 bg-surface border border-foreground/10 rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex flex-col">
                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      openEditProfile();
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-foreground/5 transition-colors text-left border-b border-foreground/5"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-foreground/70" /> Edit Profile
                  </button>
                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      setIsThemeModalOpen(true);
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-foreground/5 transition-colors text-left border-b border-foreground/5"
                  >
                    <Palette className="w-3.5 h-3.5 text-primary" /> Appearance &amp; Theme
                  </button>
                  <Link
                    href="/settings"
                    onClick={() => setIsSettingsOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-foreground hover:bg-foreground/5 transition-colors text-left border-b border-foreground/5"
                  >
                    <Settings className="w-3.5 h-3.5 text-foreground/70" /> Settings
                  </Link>
                  <button
                    onClick={() => {
                      setIsSettingsOpen(false);
                      handleLogout();
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500/10 transition-colors text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="w-full max-w-lg mx-auto px-4 flex flex-col gap-3.5 pt-4">
          {/* User Identity Header */}
          <section className="flex flex-col items-center relative">
            {/* Avatar with Glow */}
            <div className="relative mb-2.5">
              <div className="absolute inset-0 bg-primary rounded-full blur-lg opacity-25" />
              <div
                className="relative w-20 h-20 rounded-full bg-primary p-[2.5px] cursor-pointer group"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-full h-full rounded-full bg-background border-2 border-[#0A0F1A] overflow-hidden relative">
                  {isUploadingPhoto && (
                    <div className="absolute inset-0 bg-black/50 z-20 flex items-center justify-center">
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Edit3 className="w-5 h-5 text-white" />
                  </div>
                  {profile?.photo ? (
                    <img
                      src={UserService.getPhotoUrl(profile.photo)}
                      alt="User Avatar"
                      className="w-full h-full object-cover relative z-0"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : personalProfile?.avatar && !personalProfile.avatar.includes('umpire.png') ? (
                    <img
                      src={personalProfile.avatar}
                      alt="User Avatar"
                      className="w-full h-full object-cover relative z-0"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-surface text-primary font-black text-xl">
                      {profile?.firstName ? (
                        profile.firstName.charAt(0).toUpperCase()
                      ) : userEmail ? (
                        userEmail.charAt(0).toUpperCase()
                      ) : (
                        <UserIcon className="w-7 h-7 text-primary" />
                      )}
                    </div>
                  )}
                </div>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handlePhotoUpload}
              />
            </div>

            {!isEditingProfile ? (
              <>
                <h2 className="text-lg font-black text-foreground tracking-wide mt-1">
                  {loading ? (
                    <span className="inline-block w-32 h-5 bg-white/10 rounded-md animate-pulse" />
                  ) : profile ? (
                    `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Athlete'
                  ) : (
                    personalProfile?.name || (userEmail ? userEmail.split('@')[0] : 'Athlete')
                  )}
                </h2>

                {profile?.phone && (
                  <div className="flex items-center gap-1.5 text-foreground/50 mt-0.5">
                    <Phone className="w-3 h-3" />
                    <span className="text-[11px] font-medium">{profile.phone}</span>
                  </div>
                )}

                {(profile?.city || profile?.district || profile?.state) && (
                  <div className="flex items-center gap-1.5 text-primary/90 mt-0.5">
                    <MapPin className="w-3 h-3" />
                    <span className="text-[11px] font-medium">
                      {[profile.city, profile.district, profile.state].filter(Boolean).join(', ')}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="w-full mt-3 flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="First Name"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs text-foreground focus:border-primary outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Last Name"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs text-foreground focus:border-primary outline-none"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs text-foreground focus:border-primary outline-none"
                />
                <input
                  type="email"
                  placeholder="Email for notifications (optional)"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs text-foreground focus:border-primary outline-none"
                />

                {/* Date of Birth & Gender */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9.5px] font-bold uppercase text-foreground/50 block mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={editDob}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setEditDob(e.target.value)}
                      className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs text-foreground focus:border-primary outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[9.5px] font-bold uppercase text-foreground/50 block mb-1">Gender</label>
                    <select
                      value={editGender}
                      onChange={(e) => setEditGender(e.target.value)}
                      className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs font-bold text-foreground focus:border-primary outline-none cursor-pointer"
                    >
                      <option value="">-- Select --</option>
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                </div>

                {/* Dynamic State Selection */}
                <div>
                  <label className="text-[9.5px] font-bold uppercase text-foreground/50 block mb-1">State</label>
                  <select
                    value={editState}
                    onChange={(e) => {
                      const chosenState = e.target.value;
                      setEditState(chosenState);
                      setEditDistrict('');
                    }}
                    className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs font-bold text-foreground focus:border-primary outline-none cursor-pointer"
                  >
                    <option value="">-- Choose State --</option>
                    {statesList.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dynamic District Selection & City */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9.5px] font-bold uppercase text-foreground/50 block mb-1">District</label>
                    <select
                      value={editDistrict}
                      onChange={(e) => setEditDistrict(e.target.value)}
                      disabled={!editState}
                      className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs font-bold text-foreground focus:border-primary outline-none disabled:opacity-40 cursor-pointer"
                    >
                      <option value="">
                        {!editState ? 'Select state' : districtsList.length === 0 ? 'No districts' : '-- Select District --'}
                      </option>
                      {districtsList.map((district) => (
                        <option key={district} value={district}>
                          {district}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[9.5px] font-bold uppercase text-foreground/50 block mb-1">City / Town</label>
                    <input
                      type="text"
                      placeholder="e.g. Kozhikode"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      className="w-full bg-surface border border-foreground/10 rounded-lg p-2.5 text-xs text-foreground focus:border-primary outline-none"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-1">
                  <button
                    onClick={() => setIsEditingProfile(false)}
                    className="px-3.5 py-1.5 text-xs font-bold text-foreground/60 hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleEditProfileSubmit}
                    disabled={isSavingProfile}
                    className="px-4 py-2 text-xs font-bold bg-primary text-black rounded-lg hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSavingProfile && (
                      <span className="w-3 h-3 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                    )}
                    Save Changes
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Core Stats Grid */}
          <section className="grid grid-cols-3 gap-2">
            <div className="bg-surface border border-foreground/5 p-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-sm">
              <Activity className="w-3.5 h-3.5 text-primary mb-0.5" />
              <span className="text-sm sm:text-base font-black text-foreground font-mono">{sportsProfiles[0]?.totalMatches ?? 0}</span>
              <span className="text-[7.5px] uppercase tracking-wider text-foreground/50 font-extrabold">Matches</span>
            </div>
            <div className="bg-surface border border-foreground/5 p-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-sm">
              <Trophy className="w-3.5 h-3.5 text-emerald-400 mb-0.5" />
              <span className="text-sm sm:text-base font-black text-emerald-400 font-mono">{sportsProfiles[0]?.matchesWon ?? 0}</span>
              <span className="text-[7.5px] uppercase tracking-wider text-foreground/50 font-extrabold">Wins</span>
            </div>
            <div className="bg-surface border border-primary/20 p-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 shadow-sm relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none" />
              <Target className="w-3.5 h-3.5 text-primary mb-0.5 relative z-10" />
              <span className="text-sm sm:text-base font-black text-primary relative z-10 font-mono">
                {sportsProfiles[0]?.winRate ? `${Math.round(sportsProfiles[0].winRate)}%` : '0%'}
              </span>
              <span className="text-[7.5px] uppercase tracking-wider text-primary font-extrabold relative z-10">Win Rate</span>
            </div>
          </section>

          {/* ══════════════════════════════════════════════════════════════════════
              SUPER ADMIN CONSOLE - ADAPTIVE LIGHT/DARK & THEME PALETTE CARD
             ══════════════════════════════════════════════════════════════════════ */}
          {isUserSuperAdmin && (
            <Link
              href="/admin"
              className="relative w-full rounded-2xl p-4 overflow-hidden border bg-surface shadow-sm group active:scale-[0.98] hover:border-primary/40 transition-all duration-300 block"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {/* Glowing Shield Icon Container */}
                  <div
                    className="relative w-12 h-12 rounded-2xl p-[1.5px] shadow-lg shrink-0 transition-transform duration-300 group-hover:scale-105"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--athlon-primary), color-mix(in srgb, var(--athlon-primary) 35%, var(--athlon-card)))',
                      boxShadow: '0 4px 14px 0 color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
                    }}
                  >
                    <div
                      className="w-full h-full rounded-[14px] flex items-center justify-center transition-colors"
                      style={{
                        backgroundColor: mode === 'light' ? 'var(--athlon-card)' : 'color-mix(in srgb, var(--athlon-card) 85%, black)',
                      }}
                    >
                      <ShieldCheck
                        className="w-6 h-6 transition-colors"
                        style={{
                          color: 'var(--athlon-primary)',
                          filter: 'drop-shadow(0 0 6px color-mix(in srgb, var(--athlon-primary) 50%, transparent))',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase tracking-widest border transition-colors"
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--athlon-primary) 14%, transparent)',
                          color: 'var(--athlon-primary)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
                        }}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full animate-pulse"
                          style={{ backgroundColor: 'var(--athlon-primary)' }}
                        />
                        Platform
                      </span>

                    </div>
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-foreground group-hover:opacity-90 transition-opacity">
                      Super Admin
                    </h3>
                  </div>
                </div>

                {/* Stylish Launch Button Pill */}
                <div
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl border font-black text-[10px] uppercase tracking-wider transition-all shrink-0 shadow-sm group-hover:scale-105"
                  style={{
                    backgroundColor: 'color-mix(in srgb, var(--athlon-primary) 14%, transparent)',
                    color: 'var(--athlon-primary)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 32%, transparent)',
                  }}
                >
                  <span>Enter</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              {/* Subtitle & Quick Capability Strip */}
              <div
                className="relative z-10 mt-3 pt-2.5 border-t flex items-center justify-between gap-2 flex-wrap text-[10px]"
                style={{
                  borderColor: 'color-mix(in srgb, var(--athlon-primary) 15%, var(--athlon-border))',
                }}
              >
                <span className="text-foreground/60 font-medium truncate">
                  Manage users, packages, requests &amp; audit trails
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className="px-1.5 py-0.5 rounded text-[8.5px] font-bold border transition-colors"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--athlon-primary) 8%, var(--athlon-surface))',
                      borderColor: 'color-mix(in srgb, var(--athlon-primary) 20%, var(--athlon-border))',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    Users
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[8.5px] font-bold border transition-colors"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--athlon-primary) 8%, var(--athlon-surface))',
                      borderColor: 'color-mix(in srgb, var(--athlon-primary) 20%, var(--athlon-border))',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    Packages
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[8.5px] font-bold border transition-colors"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--athlon-primary) 8%, var(--athlon-surface))',
                      borderColor: 'color-mix(in srgb, var(--athlon-primary) 20%, var(--athlon-border))',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    Approvals
                  </span>
                </div>
              </div>
            </Link>
          )}

          {/* PROFILE COMPLETION */}
          {completionCard}

          {/* PERSONAL INFO */}
          <section className="bg-surface border border-foreground/5 rounded-xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 flex items-center justify-between border-b border-foreground/5">
              <div className="flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-primary" />
                <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/70">Personal Info</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-foreground/30" />
            </div>
            <div className="divide-y divide-foreground/5">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-foreground/70">Email</span>
                <span className="text-xs font-semibold text-foreground">{profile?.email || userEmail || '-'}</span>
              </div>
              {profile?.phone && (
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/70">Phone</span>
                  <span className="text-xs font-semibold text-foreground">{profile.phone}</span>
                </div>
              )}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-foreground/70">Date of Birth</span>
                {profile?.dob ? (
                  <span className="text-xs font-semibold text-foreground">
                    {formatDob(profile.dob)}
                    {getAge(profile.dob) !== null && (
                      <span className="text-foreground/50 font-medium"> · {getAge(profile.dob)} yrs</span>
                    )}
                  </span>
                ) : (
                  <button type="button" onClick={openEditProfile} className="text-xs font-bold text-primary">
                    + Add
                  </button>
                )}
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-xs font-medium text-foreground/70">Gender</span>
                {profile?.gender ? (
                  <span className="text-xs font-semibold text-foreground">{formatGender(profile.gender)}</span>
                ) : (
                  <button type="button" onClick={openEditProfile} className="text-xs font-bold text-primary">
                    + Add
                  </button>
                )}
              </div>
              {profile?.city && (
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/70">City</span>
                  <span className="text-xs font-semibold text-foreground">{profile.city}</span>
                </div>
              )}
              {profile?.district && (
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/70">District</span>
                  <span className="text-xs font-semibold text-foreground">{profile.district}</span>
                </div>
              )}
              {profile?.state && (
                <div className="px-3.5 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground/70">State</span>
                  <span className="text-xs font-semibold text-foreground">{profile.state}</span>
                </div>
              )}
            </div>
          </section>

          {/* APPEARANCE & THEMES (Color + 2D/3D Icons) */}
          <section className="bg-surface border border-foreground/5 rounded-xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 border-b border-foreground/5 flex items-center justify-between">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/70">Appearance &amp; Style</span>
              <span className="text-[9.5px] font-bold text-primary uppercase">Customize</span>
            </div>
            <button
              onClick={() => setIsThemeModalOpen(true)}
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-foreground/5 transition-colors text-left"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground">Theme &amp; Icon Mode</div>
                  <div className="text-[11px] text-foreground/60">Change color palette and 2D / 3D icon graphics</div>
                </div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-foreground/40" />
            </button>
          </section>

          {/* REWARDS */}
          <section className="bg-surface border border-primary/20 rounded-xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 border-b border-primary/10">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/70">Rewards</span>
            </div>
            <Link
              href="/referrals"
              className="w-full px-3.5 py-3 flex items-center justify-between gap-2.5 hover:bg-foreground/5 transition-all text-left group"
            >
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <Gift className="w-4 h-4 text-primary" />
                </div>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                    Referrals
                  </span>
                  <span className="text-[10px] font-medium text-foreground/60 truncate">
                    Invite players · earn credits
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="bg-primary/20 text-primary border border-primary/30 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                  {userCredits !== null ? `${userCredits} credits` : '0 credits'}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-foreground/40 group-hover:text-primary transition-colors" />
              </div>
            </Link>
          </section>

          {/* LEGAL */}
          <section className="bg-surface border border-foreground/5 rounded-xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 border-b border-foreground/5">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/70">Legal</span>
            </div>
            <Link
              href="/terms"
              className="w-full px-3.5 py-3 flex items-center justify-between border-b border-foreground/5 hover:bg-foreground/5 transition-colors text-left"
            >
              <span className="text-xs font-medium text-foreground">Terms &amp; Conditions</span>
              <ChevronRight className="w-3.5 h-3.5 text-foreground/40" />
            </Link>
            <Link
              href="/privacy"
              className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-foreground/5 transition-colors text-left"
            >
              <span className="text-xs font-medium text-foreground">Privacy Policy</span>
              <ChevronRight className="w-3.5 h-3.5 text-foreground/40" />
            </Link>
          </section>

          {/* SUPPORT & HELP */}
          <section className="bg-surface border border-foreground/5 rounded-xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 border-b border-foreground/5">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/70">Support &amp; Help</span>
            </div>
            <button className="w-full px-3.5 py-3 flex items-center justify-between border-b border-foreground/5 hover:bg-foreground/5 transition-colors text-left">
              <div className="flex items-center gap-2.5">
                <Mail className="w-3.5 h-3.5 text-foreground/60" />
                <span className="text-xs font-medium text-foreground">admin@athlon.com</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-foreground/40" />
            </button>
            <button className="w-full px-3.5 py-3 flex items-center justify-between hover:bg-foreground/5 transition-colors text-left">
              <div className="flex items-center gap-2.5">
                <Phone className="w-3.5 h-3.5 text-foreground/60" />
                <span className="text-xs font-medium text-foreground">+91 8891704026</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-foreground/40" />
            </button>
          </section>

          {/* ACCOUNT */}
          <section className="bg-surface border border-red-500/20 rounded-xl overflow-hidden shadow-sm">
            <div className="px-3.5 py-2.5 border-b border-red-500/10">
              <span className="text-[9.5px] font-black uppercase tracking-wider text-red-500/70">Account</span>
            </div>

            <div className="flex flex-col border-b border-red-500/10 px-3.5 py-3">
              <button className="flex items-center gap-2.5 text-[#FF7722] font-bold text-xs w-full text-left hover:text-[#FF7722]/80 transition-colors">
                <Key className="w-3.5 h-3.5" /> Reset Password
              </button>
              <p className="text-[11px] text-foreground/40 mt-2 leading-relaxed">
                You logged in using Google. Please continue with Google sign-in.
              </p>
            </div>

            <button
              onClick={() => handleLogout()}
              className="w-full px-3.5 py-3 flex items-center gap-2.5 border-b border-red-500/10 text-red-400 font-bold text-xs hover:bg-red-500/5 transition-colors text-left"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>

            <button className="w-full px-3.5 py-3 flex items-center gap-2.5 text-red-400 font-bold text-xs hover:bg-red-500/5 transition-colors text-left">
              <Trash className="w-3.5 h-3.5" /> Delete Account
            </button>
          </section>
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
             - CLEAN SETTINGS STUDIO (LINEAR / APPLE STYLE)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen pb-24 bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 pt-8">
          {/* 1. Minimal Top Identity Header */}
          <header className="pb-6 border-b border-border/70 flex items-center justify-between gap-6">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Change profile photo"
                className="relative w-14 h-14 rounded-2xl overflow-hidden bg-card border border-border/80 flex items-center justify-center shrink-0 group cursor-pointer shadow-xs"
              >
                {isUploadingPhoto && (
                  <div className="absolute inset-0 bg-black/55 z-20 flex items-center justify-center">
                    <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/45 z-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Edit3 className="w-4 h-4 text-white" />
                </div>
                {profile?.photo ? (
                  <img
                    src={UserService.getPhotoUrl(profile.photo)}
                    alt="User Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : personalProfile?.avatar ? (
                  <img src={personalProfile.avatar} alt="User Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xl font-black text-primary">
                    {profile?.firstName ? (
                      profile.firstName.charAt(0).toUpperCase()
                    ) : userEmail ? (
                      userEmail.charAt(0).toUpperCase()
                    ) : (
                      <UserIcon className="w-5 h-5 text-primary" />
                    )}
                  </span>
                )}
              </button>

              <div className="min-w-0">
                <h1 className="text-2xl font-bold tracking-tight text-foreground truncate">
                  {profile
                    ? `${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Athlete'
                    : personalProfile?.name || (userEmail ? userEmail.split('@')[0] : 'Athlete')}
                </h1>
                <p className="text-xs text-text-muted mt-0.5 truncate">
                  {[profile?.email || userEmail, profile?.phone || userPhone].filter(Boolean).join(' · ') ||
                    'Manage your athlete profile, workspaces, and preferences'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsThemeModalOpen(true)}
                className="h-9 px-3.5 rounded-xl border border-border/80 bg-card hover:border-primary/40 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-primary" />
                <span>Appearance</span>
              </button>
              <button
                type="button"
                onClick={openEditProfile}
                className="h-9 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer shadow-xs"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            </div>
          </header>

          {/* 2. Two-Column Settings Studio */}
          <div className="grid grid-cols-12 gap-10 pt-8 items-start">
            {/* ── LEFT VERTICAL NAVIGATION ── */}
            <aside className="col-span-3 sticky top-24 space-y-6">
              <nav className="space-y-1">
                <div className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-text-muted">
                  Account
                </div>
                {[
                  { id: 'all', label: 'Overview', icon: UserIcon },
                  { id: 'identity', label: 'Personal Info', icon: Shield },
                  { id: 'matches', label: 'Match History', icon: Trophy, count: totalMatchesCount },
                  { id: 'orgs', label: 'Workspaces', icon: Building2, count: organizations.length },
                ].map((item) => {
                  const IconComp = item.icon;
                  const active = activeDesktopTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveDesktopTab(item.id as any)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                        active
                          ? 'bg-card text-foreground font-semibold ring-1 ring-border/80 shadow-xs'
                          : 'text-text-muted hover:text-foreground hover:bg-card/50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <IconComp className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-text-muted'}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span className="text-[11px] font-mono text-text-muted tabular-nums">{item.count}</span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <nav className="space-y-1 pt-4 border-t border-border/60">
                <div className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-text-muted">
                  Preferences
                </div>

                <button
                  type="button"
                  onClick={() => setIsThemeModalOpen(true)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-text-muted hover:text-foreground hover:bg-card/50 transition-all cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Palette className="w-4 h-4 text-text-muted" />
                    <span>Theme &amp; Mode</span>
                  </span>
                </button>

                <Link
                  href="/referrals"
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-text-muted hover:text-foreground hover:bg-card/50 transition-all"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Gift className="w-4 h-4 text-text-muted" />
                    <span>Referrals</span>
                  </span>
                  <span className="text-[11px] font-mono text-primary font-semibold tabular-nums">
                    {userCredits !== null ? userCredits : 0}
                  </span>
                </Link>

                {isUserSuperAdmin && (
                  <Link
                    href="/admin"
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-primary hover:bg-card/50 transition-all"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-primary" />
                      <span>Admin Console</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </nav>

              <div className="pt-4 border-t border-border/60">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium text-error/85 hover:text-error hover:bg-error/10 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </aside>

            {/* ── RIGHT MAIN CONTENT PANEL ── */}
            <main className="col-span-9 space-y-8 min-w-0">
              {/* Overview Summary Strip */}
              {activeDesktopTab === 'all' && (
                <section className="space-y-4">
                  <div className="rounded-2xl border border-border/80 bg-card grid grid-cols-4 divide-x divide-border/70">
                    <div className="px-5 py-4">
                      <div className="text-[11px] font-medium text-text-muted">Matches Played</div>
                      <div className="text-xl font-bold tabular-nums text-foreground mt-1">{totalMatchesCount}</div>
                    </div>
                    <div className="px-5 py-4">
                      <div className="text-[11px] font-medium text-text-muted">Win Rate</div>
                      <div className="text-xl font-bold tabular-nums text-foreground mt-1">{overallWinRate}%</div>
                    </div>
                    <div className="px-5 py-4">
                      <div className="text-[11px] font-medium text-text-muted">Workspaces</div>
                      <div className="text-xl font-bold tabular-nums text-foreground mt-1">{organizations.length}</div>
                    </div>
                    <div className="px-5 py-4">
                      <div className="text-[11px] font-medium text-text-muted">Reward Credits</div>
                      <div className="text-xl font-bold tabular-nums text-foreground mt-1">
                        {userCredits !== null ? userCredits : 0}
                      </div>
                    </div>
                  </div>

                  {completionPercent < 100 && (
                    <div className="rounded-2xl border border-border/80 bg-card px-5 py-3.5 flex items-center justify-between gap-6">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <span className="text-xs font-semibold text-foreground shrink-0">
                          Profile completion · <span className="text-primary font-mono">{completionPercent}%</span>
                        </span>
                        <div className="h-1.5 flex-1 max-w-xs rounded-full bg-surface overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-500"
                            style={{ width: `${completionPercent}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={openEditProfile}
                        className="text-xs font-semibold text-primary hover:underline shrink-0 cursor-pointer"
                      >
                        Complete {missingFields.length} fields →
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Personal Info Settings Table */}
              {(activeDesktopTab === 'all' || activeDesktopTab === 'identity') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-foreground">Personal Information</h2>
                      <p className="text-xs text-text-muted mt-0.5">
                        Your public athlete identity, contact details, and tournament eligibility info.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openEditProfile}
                      className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Edit details
                    </button>
                  </div>

                  <div className="rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
                    {[
                      {
                        label: 'Full Name',
                        value:
                          profile?.firstName || profile?.lastName
                            ? `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
                            : null,
                      },
                      {
                        label: 'Email Address',
                        value: profile?.email || userEmail || null,
                      },
                      {
                        label: 'Mobile Phone',
                        value: profile?.phone || userPhone || null,
                      },
                      {
                        label: 'Location',
                        value: [profile?.city, profile?.district, profile?.state].filter(Boolean).join(', ') || null,
                      },
                      {
                        label: 'Date of Birth',
                        value: profile?.dob
                          ? `${formatDob(profile.dob)}${
                              getAge(profile.dob) !== null ? ` (${getAge(profile.dob)} yrs)` : ''
                            }`
                          : null,
                      },
                      {
                        label: 'Gender',
                        value: profile?.gender ? formatGender(profile.gender) : null,
                      },
                    ].map((row) => (
                      <div key={row.label} className="px-5 py-3.5 flex items-center justify-between gap-4">
                        <span className="text-xs font-medium text-text-muted w-40 shrink-0">{row.label}</span>
                        <div className="flex-1 text-right">
                          {row.value ? (
                            <span className="text-sm font-medium text-foreground">{row.value}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={openEditProfile}
                              className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                            >
                              + Add
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Connected Workspaces List */}
              {(activeDesktopTab === 'all' || activeDesktopTab === 'orgs') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-foreground">Workspaces</h2>
                      <p className="text-xs text-text-muted mt-0.5">
                        Venues, academies, and clubs connected to your account.
                      </p>
                    </div>
                    <Link href="/academies" className="text-xs font-semibold text-primary hover:underline">
                      Explore academies →
                    </Link>
                  </div>

                  {organizations.length === 0 ? (
                    <div className="rounded-2xl border border-border/80 bg-card px-5 py-5 flex items-center justify-between gap-4">
                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-foreground">No workspaces connected</div>
                        <p className="text-xs text-text-muted">
                          Join an academy or subscribe to a workspace plan to manage venues, clubs, or coaching.
                        </p>
                      </div>
                      <Link
                        href="/academies"
                        className="h-9 px-3.5 rounded-xl border border-border/80 bg-surface hover:border-primary/40 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 shrink-0 transition-all"
                      >
                        <span>Browse</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-primary" />
                      </Link>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
                      {organizations.map((org, index) => {
                        const orgKey = (org as any).uuid || org.orgId || (org as any).id || index;
                        const orgHref = `/org/${(org as any).uuid || org.orgId || (org as any).id}/dashboard`;
                        const orgRoleLabel =
                          org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER'
                            ? 'Venue Manager'
                            : org.type === 'COACH'
                            ? 'Freelance Coach'
                            : org.type || 'Academy / Club';

                        return (
                          <Link
                            key={orgKey}
                            href={orgHref}
                            className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface/60 transition-colors group"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className="w-9 h-9 rounded-xl border border-primary/20 flex items-center justify-center text-primary font-bold text-sm shrink-0"
                                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                              >
                                {org.name ? org.name.charAt(0).toUpperCase() : 'O'}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                  {org.name}
                                </div>
                                <div className="text-xs text-text-muted truncate">{orgRoleLabel}</div>
                              </div>
                            </div>
                            <span className="text-xs font-semibold text-text-muted group-hover:text-primary inline-flex items-center gap-1 shrink-0 transition-colors">
                              <span>Open</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Match History List */}
              {(activeDesktopTab === 'all' || activeDesktopTab === 'matches') && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-foreground">Match History</h2>
                      <p className="text-xs text-text-muted mt-0.5">
                        Recent tournament fixtures and verified scorecards.
                      </p>
                    </div>
                    <Link href="/home/matches" className="text-xs font-semibold text-primary hover:underline">
                      Open Match Center →
                    </Link>
                  </div>

                  {userMatches.length === 0 ? (
                    <div className="rounded-2xl border border-border/80 bg-card px-5 py-5 flex items-center justify-between gap-4">
                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-foreground">No matches recorded yet</div>
                        <p className="text-xs text-text-muted">
                          Register for a tournament or play a scored match to start tracking your record.
                        </p>
                      </div>
                      <Link
                        href="/home/tournaments"
                        className="h-9 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-110 shrink-0 transition-all"
                      >
                        <span>Explore Tournaments</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
                      {userMatches.map((m) => {
                        const isCompleted = m.status === 'COMPLETED';
                        const isWin =
                          isCompleted &&
                          m.winnerRegistrationId &&
                          ((m.teamARegistrationId && m.winnerRegistrationId === m.teamARegistrationId) ||
                            (m.teamBRegistrationId && m.winnerRegistrationId === m.teamBRegistrationId));
                        const opponentName = m.teamBName || m.teamAName || 'Opponent TBD';
                        const matchStatusText = isCompleted ? (isWin ? 'Win' : 'Loss') : m.status || 'Scheduled';
                        const scoreDisplay = m.setScores
                          ? typeof m.setScores === 'string'
                            ? m.setScores
                            : Array.isArray(m.setScores)
                            ? m.setScores.join(', ')
                            : JSON.stringify(m.setScores)
                          : m.status || 'Upcoming';

                        return (
                          <Link
                            key={m.id || m.uuid}
                            href="/home/matches"
                            className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-surface/60 transition-colors group"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <span
                                className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border shrink-0 ${
                                  isCompleted
                                    ? isWin
                                      ? 'bg-primary/10 text-primary border-primary/25'
                                      : 'bg-error/10 text-error border-error/25'
                                    : 'bg-surface text-text-muted border-border/70'
                                }`}
                              >
                                {matchStatusText}
                              </span>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                  {m.tournamentName || 'Tournament Match'}
                                </div>
                                <div className="text-xs text-text-muted truncate">
                                  vs {opponentName} · {m.matchDate || 'Upcoming'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs font-mono font-bold text-primary">{scoreDisplay}</span>
                              <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-primary transition-colors" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </main>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal Dialog */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div
            className="w-full max-w-md p-6 rounded-[32px] border space-y-5 shadow-2xl bg-card"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-foreground">Edit Athlete Profile</h3>
              <button
                onClick={() => setIsEditingProfile(false)}
                className="text-foreground/50 hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">First Name</label>
                  <input
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">Last Name</label>
                  <input
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">
                  Email Address <span className="text-foreground/40 font-normal normal-case">(optional, for notifications)</span>
                </label>
                <input
                  type="email"
                  placeholder="athlete@example.com"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                />
              </div>

              {/* Date of Birth & Gender */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">Date of Birth</label>
                  <input
                    id="edit-profile-dob"
                    type="date"
                    value={editDob}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEditDob(e.target.value)}
                    className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">Gender</label>
                  <select
                    id="edit-profile-gender"
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value)}
                    className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary cursor-pointer"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  >
                    <option value="">-- Select --</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>

              {/* Dynamic State Selection */}
              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">State</label>
                <select
                  value={editState}
                  onChange={(e) => {
                    const chosenState = e.target.value;
                    setEditState(chosenState);
                    setEditDistrict('');
                  }}
                  className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary cursor-pointer"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <option value="">-- Choose State --</option>
                  {statesList.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dynamic District & City Selection */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">District</label>
                  <select
                    value={editDistrict}
                    onChange={(e) => setEditDistrict(e.target.value)}
                    disabled={!editState}
                    className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary disabled:opacity-40 cursor-pointer"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  >
                    <option value="">
                      {!editState ? 'Select state first' : districtsList.length === 0 ? 'No districts' : '-- Choose District --'}
                    </option>
                    {districtsList.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">City / Town</label>
                  <input
                    type="text"
                    placeholder="e.g. Kozhikode"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsEditingProfile(false)}
                className="px-4 py-2 text-xs font-bold text-foreground/60 hover:text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={handleEditProfileSubmit}
                disabled={isSavingProfile}
                className="px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs uppercase tracking-wider flex items-center gap-2"
              >
                {isSavingProfile && (
                  <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                )}
                <span>Save Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Sport Profile Modal Dialog */}
      {isAddingSport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in">
          <div
            className="w-full max-w-md p-6 rounded-[32px] border space-y-5 shadow-2xl bg-card"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-foreground">Add Sports Profile</h3>
              <button
                onClick={() => setIsAddingSport(false)}
                className="text-foreground/50 hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">Sport Discipline</label>
                <select
                  value={newSportName}
                  onChange={(e) => setNewSportName(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <option value="Badminton">Badminton</option>
                  <option value="Cricket">Cricket</option>
                  <option value="Football">Football</option>
                  <option value="Volleyball">Volleyball</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">Skill Tier</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Professional">Professional</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">
                  Current Ranking (Optional)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 15"
                  value={newRanking}
                  onChange={(e) => setNewRanking(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-bold text-foreground bg-surface outline-none focus:border-primary"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-foreground/50 block mb-1">
                  Career Highlights (Optional)
                </label>
                <textarea
                  placeholder="e.g. Winner of State Open 2025"
                  value={newHighlights}
                  onChange={(e) => setNewHighlights(e.target.value)}
                  className="w-full p-3 rounded-xl border text-xs font-medium text-foreground bg-surface outline-none focus:border-primary resize-none h-20"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsAddingSport(false)}
                className="px-4 py-2 text-xs font-bold text-foreground/60 hover:text-foreground"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSportsProfile}
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs uppercase tracking-wider flex items-center gap-2"
              >
                {isSubmitting && (
                  <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                )}
                <span>Save Sport Profile</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ThemeModal open={isThemeModalOpen} onClose={() => setIsThemeModalOpen(false)} />

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `,
        }}
      />
    </div>
  );
}
