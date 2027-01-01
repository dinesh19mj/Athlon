'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
  Loader2,
  CheckCircle2,
  Sparkles,
  Award,
  Dumbbell,
  Eye,
  Camera,
  Share2,
  Check,
  X,
  Save,
  Info,
  Calendar,
  ChevronDown,
  ChevronRight,
  Flame,
  FileCheck,
  MapPinned,
  Lock,
  Compass,
  Rocket,
  AlertTriangle,
  Clock,
  Layers,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { OrganizationService, OrganizationProfile } from '@/lib/api/organization';
import { venueApi, VenuePublishReadinessDto } from '@/lib/api/venue';
import {
  LocationService,
  DistrictItem,
  StateItem,
  FALLBACK_INDIAN_STATES,
  FALLBACK_STATE_DISTRICTS,
} from '@/lib/api/location';
import { SportMetadataService } from '@/lib/api/tournaments';
import { compressImageFile, COMPRESSION_PRESETS } from '@/lib/utils/imageCompression';

export const POPULAR_SPORTS = [
  { name: 'Badminton', icon: '🏸' },
  { name: 'Cricket', icon: '🏏' },
  { name: 'Football', icon: '⚽' },
  { name: 'Tennis', icon: '🎾' },
  { name: 'Table Tennis', icon: '🏓' },
  { name: 'Basketball', icon: '🏀' },
  { name: 'Swimming', icon: '🏊' },
  { name: 'Squash', icon: '🎯' },
  { name: 'Pickleball', icon: '🏓' },
  { name: 'Volleyball', icon: '🏐' },
  { name: 'Athletics', icon: '🏃' },
  { name: 'Martial Arts', icon: '🥋' },
  { name: 'Chess', icon: '♟️' },
];

interface OrganizationProfileEditorProps {
  orgId: string;
  onSaved?: (data: any) => void;
  onCancel?: () => void;
  isModal?: boolean;
}

export function OrganizationProfileEditor({
  orgId,
  onSaved,
  onCancel,
  isModal = false,
}: OrganizationProfileEditorProps) {
  const { getActiveOrganization, updateOrganization, organizations } = useWorkspaceStore();
  const activeOrg = getActiveOrganization() || organizations.find((o) => o.id === orgId);

  const [activeTab, setActiveTab] = useState<'general' | 'credentials' | 'location' | 'sports'>('general');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  // Profile Form States
  const [name, setName] = useState(activeOrg?.name || '');
  const [type, setType] = useState<'PERSONAL' | 'ACADEMY' | 'ASSOCIATION' | 'CLUB' | 'COURT' | 'ORGANIZER' | 'COACH'>(
    (activeOrg?.type as any) || 'ACADEMY'
  );
  const isClub = type === 'CLUB' || activeOrg?.type === 'CLUB';
  const isCoach = type === 'COACH' || activeOrg?.type === 'COACH';
  const isOrganizer = type === 'ORGANIZER' || activeOrg?.type === 'ORGANIZER';
  const isAssociation = type === 'ASSOCIATION' || activeOrg?.type === 'ASSOCIATION';
  const isCourt =
    String(type).toUpperCase() === 'COURT' ||
    String(type).toUpperCase() === 'VENUE' ||
    String(activeOrg?.type).toUpperCase() === 'COURT' ||
    String(activeOrg?.type).toUpperCase() === 'VENUE';
  const isCommunity =
    String(type).toUpperCase() === 'COMMUNITY' ||
    String(activeOrg?.type).toUpperCase() === 'COMMUNITY';
  const isSingleSport = isClub || isCoach || isCommunity;

  const orgCopy = useMemo(() => {
    if (isCourt) {
      return {
        bannerFallbackBio: 'Set your venue tagline, court surfaces, operating hours, and booking facilities.',
        identityTitle: 'Venue & Court Identity',
        identitySubtitle: 'Set your public venue name, tagline, court overview, and live booking availability.',
        nameLabel: 'Venue / Court Arena Name *',
        namePlaceholder: 'e.g. Airflix Indoor Badminton Arena',
        bioPlaceholder: 'e.g. Premium BWF-grade wooden & synthetic indoor courts with floodlights',
        regIdLabel: 'Venue / Business Reg. ID',
        regIdPlaceholder: 'e.g. VEN/KL/2024',
        statusLabel: 'Booking Availability Status',
        statusOptions: [
          { value: 'OPEN', label: 'Bookings Open', desc: 'Accepting court reservations', color: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
          { value: 'LIMITED', label: 'Limited Slots', desc: 'Peak hours filling fast', color: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' },
          { value: 'CLOSED', label: 'Bookings Closed', desc: 'Temporarily closed for booking', color: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' },
        ],
        aboutLabel: 'About Venue, Court Surfaces & Amenities',
        aboutPlaceholder: 'Describe your court flooring (wooden/synthetic/turf), lighting, parking, locker rooms, operating hours, and booking rules...',
        sportsHeading: 'Sports & Courts Available',
      };
    }
    if (isOrganizer) {
      return {
        bannerFallbackBio: 'Set your organizer bio, tournament hosting credentials, and event vision.',
        identityTitle: 'Organizer Identity & Profile',
        identitySubtitle: 'Set public organizer name, tournament bio, event vision, and registration details.',
        nameLabel: 'Organizer / Organization Name *',
        namePlaceholder: 'e.g. Apex Smash Open Tournament Committee',
        bioPlaceholder: 'e.g. Premier organizer of state & district ranking badminton championships',
        regIdLabel: 'Reg. / License ID',
        regIdPlaceholder: 'e.g. ORG/TN/2023',
        statusLabel: 'Registration Status',
        statusOptions: [
          { value: 'OPEN', label: 'Entries Open', desc: 'Accepting event entries', color: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
          { value: 'LIMITED', label: 'Limited Entries', desc: 'Few slots remaining', color: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' },
          { value: 'CLOSED', label: 'Entries Closed', desc: 'Registrations closed', color: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' },
        ],
        aboutLabel: 'About Tournament Organization & Event Vision',
        aboutPlaceholder: 'Describe your tournament organizing experience, past championships, venues managed, rules followed, and organizing vision...',
        sportsHeading: 'Sports & Tournaments Hosted',
      };
    }
    if (isAssociation) {
      return {
        bannerFallbackBio: 'Set your association mission, sports governance details, and affiliated zones.',
        identityTitle: 'Association Identity & Profile',
        identitySubtitle: 'Set sports association name, governance details, mission, and affiliation status.',
        nameLabel: 'Association Name *',
        namePlaceholder: 'e.g. District Badminton Association',
        bioPlaceholder: 'e.g. Official governing body for district sports tournaments & rankings',
        regIdLabel: 'Reg. / Affiliation ID',
        regIdPlaceholder: 'e.g. BAI/AFF/2022',
        statusLabel: 'Affiliation Intake Status',
        statusOptions: [
          { value: 'OPEN', label: 'Affiliations Open', desc: 'Accepting club & player registrations', color: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
          { value: 'LIMITED', label: 'Limited Intake', desc: 'Seasonal window closing soon', color: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' },
          { value: 'CLOSED', label: 'Affiliations Closed', desc: 'Closed until next season', color: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' },
        ],
        aboutLabel: 'About Sports Association & Governance',
        aboutPlaceholder: 'Describe your association structure, state/national affiliations, tournaments governed, and sports development roadmap...',
        sportsHeading: 'Sports Disciplines Governed',
      };
    }
    if (isClub || isCommunity) {
      return {
        bannerFallbackBio: isClub
          ? 'Set your club tagline, weekly play sessions, and member community details.'
          : 'Set your community mission, sports activities, member meetups, and group spirit.',
        identityTitle: isClub ? 'Club Identity & Profile' : 'Community Identity & Profile',
        identitySubtitle: isClub
          ? 'Set your sports club name, tagline, club story, and member intake status.'
          : 'Set your sports community name, mission, group details, and membership status.',
        nameLabel: isClub ? 'Club Name *' : 'Community Name *',
        namePlaceholder: isClub ? 'e.g. Smashers Badminton Club' : 'e.g. Weekend Shuttle Runners Community',
        bioPlaceholder: isClub
          ? 'e.g. Active competitive & recreational club with weekly ladders and socials'
          : 'e.g. Friendly local sports community hosting weekend matches and meetups',
        regIdLabel: 'Club / Reg. ID',
        regIdPlaceholder: 'e.g. CLB/2024/01',
        statusLabel: 'Membership Status',
        statusOptions: [
          { value: 'OPEN', label: 'Open to Join', desc: 'Accepting new members', color: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
          { value: 'LIMITED', label: 'Limited Spots', desc: 'Few member spots open', color: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' },
          { value: 'CLOSED', label: 'Invite Only', desc: 'By invitation or waitlist', color: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' },
        ],
        aboutLabel: isClub ? 'About Club & Member Culture' : 'About Community & Activities',
        aboutPlaceholder: 'Describe your regular playing sessions, skill levels welcomed, club tournaments, and member perks...',
        sportsHeading: isClub ? 'Club Sport Discipline' : 'Community Sport',
      };
    }
    if (isCoach) {
      return {
        bannerFallbackBio: 'Set your coaching philosophy, career achievements, and training methodologies.',
        identityTitle: 'Coach Identity & Profile',
        identitySubtitle: 'Set coach profile name, training philosophy, career credentials, and intake status.',
        nameLabel: 'Coach / Training Brand Name *',
        namePlaceholder: 'e.g. Coach Arjun High-Performance Badminton',
        bioPlaceholder: 'e.g. Certified BWF Level 2 coach specializing in singles footwork & tactics',
        regIdLabel: 'Coach License / Cert. ID',
        regIdPlaceholder: 'e.g. BWF/L2/2023',
        statusLabel: 'Trainee Intake Status',
        statusOptions: [
          { value: 'OPEN', label: 'Accepting Trainees', desc: 'Open for 1-on-1 & group slots', color: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
          { value: 'LIMITED', label: 'Limited Slots', desc: 'Few weekly slots left', color: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' },
          { value: 'CLOSED', label: 'Fully Booked', desc: 'Waitlist active', color: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' },
        ],
        aboutLabel: 'About Coaching Philosophy & Ethos',
        aboutPlaceholder: 'Describe your coaching methodology, training plans, athlete progression results, and session format...',
        sportsHeading: 'Coaching Sport Discipline',
      };
    }
    return {
      bannerFallbackBio: 'Set your academy tagline, coaching ethos, and public sports facilities.',
      identityTitle: 'Academy Identity & Profile',
      identitySubtitle: 'Set public academy name, bio, coaching philosophy, and admission intake status.',
      nameLabel: 'Organization / Academy Name *',
      namePlaceholder: 'e.g. Apex Smash Badminton Academy',
      bioPlaceholder: 'e.g. Nurturing state & national badminton champions since 2018',
      regIdLabel: 'Reg. / Affiliation ID',
      regIdPlaceholder: 'e.g. BAI/AFF/2022',
      statusLabel: 'Admissions Status',
      statusOptions: [
        { value: 'OPEN', label: 'Admissions Open', desc: 'Accepting enrollments', color: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
        { value: 'LIMITED', label: 'Limited Slots', desc: 'Few seats remaining', color: 'text-amber-600 dark:text-amber-400 border-amber-500/30 bg-amber-500/10' },
        { value: 'CLOSED', label: 'Admissions Closed', desc: 'Waitlist active', color: 'text-rose-600 dark:text-rose-400 border-rose-500/30 bg-rose-500/10' },
      ],
      aboutLabel: 'About Academy & Coaching Philosophy',
      aboutPlaceholder: 'Describe your training ethos, certified coaches, batch structures, athlete milestones, and fitness regimen...',
      sportsHeading: 'Sports Disciplines Offered',
    };
  }, [isCourt, isOrganizer, isAssociation, isClub, isCommunity, isCoach]);

  // Coach Credentials & Experience States
  const [coachingExperienceYears, setCoachingExperienceYears] = useState<number | ''>(5);
  const [coachingCertifications, setCoachingCertifications] = useState<string[]>(['Certified Coach']);
  const [newCertInput, setNewCertInput] = useState('');
  const [coachingSpecializations, setCoachingSpecializations] = useState<string[]>(['Singles Tactics', 'Footwork & Agility']);
  const [newSpecInput, setNewSpecInput] = useState('');
  const [playingAchievements, setPlayingAchievements] = useState('');
  const [bio, setBio] = useState('');
  const [description, setDescription] = useState('');
  const [establishedYear, setEstablishedYear] = useState<number | ''>(2020);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [admissionStatus, setAdmissionStatus] = useState<string>('OPEN');

  // Branding States
  const [logoUrl, setLogoUrl] = useState(activeOrg?.logo || '');
  const [coverError, setCoverError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [coverUrl, setCoverUrl] = useState(
    'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1600&q=80'
  );

  // Contact & Location States
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [postalCode, setPostalCode] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [locatingPin, setLocatingPin] = useState(false);
  const [instagram, setInstagram] = useState('');

  // Location lists for dynamic dropdowns
  const [statesList, setStatesList] = useState<string[]>(FALLBACK_INDIAN_STATES);
  const [districtsList, setDistrictsList] = useState<string[]>([]);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  // Sports
  const [selectedSports, setSelectedSports] = useState<string[]>(['Badminton']);
  const [customSportInput, setCustomSportInput] = useState('');
  const [dynamicSports, setDynamicSports] = useState<{ name: string; icon: string }[]>(POPULAR_SPORTS);
  const [loadingSports, setLoadingSports] = useState<boolean>(false);

  // Media files & raw backend identifiers
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [savedLogoRaw, setSavedLogoRaw] = useState<string>('');
  const [savedCoverRaw, setSavedCoverRaw] = useState<string>('');

  // Snapshot tracking for live published status
  const [initialSnapshot, setInitialSnapshot] = useState<string>('');

  // Venue Draft / Publish Readiness State
  const [venueReadiness, setVenueReadiness] = useState<VenuePublishReadinessDto | null>(null);
  const [publishingVenue, setPublishingVenue] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  // Fetch dynamic sports from master table
  useEffect(() => {
    async function fetchSports() {
      try {
        setLoadingSports(true);
        const res: any = await SportMetadataService.getAllSports();
        const sportsData: any[] = Array.isArray(res?.data?.data)
          ? res.data.data
          : Array.isArray(res?.data)
            ? res.data
            : [];
        if (Array.isArray(sportsData) && sportsData.length > 0) {
          const mapped = sportsData.map((s: any) => ({
            name: s.sportName,
            icon: s.emoji || '🏅',
          }));
          setDynamicSports(mapped);
        }
      } catch (err) {
        console.warn('Using fallback sports list for settings editor:', err);
      } finally {
        setLoadingSports(false);
      }
    }
    fetchSports();
  }, []);

  // Fetch states on mount
  useEffect(() => {
    async function fetchStates() {
      try {
        const res = await LocationService.getAllStates();
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = Array.from(new Set(res.data.map((s: StateItem) => s.name))).sort() as string[];
          setStatesList(names);
        } else {
          setStatesList(FALLBACK_INDIAN_STATES);
        }
      } catch {
        setStatesList(FALLBACK_INDIAN_STATES);
      }
    }
    fetchStates();
  }, []);

  // Fetch districts on state change
  useEffect(() => {
    if (!state) {
      setDistrictsList([]);
      return;
    }
    async function fetchDistricts() {
      try {
        setLoadingDistricts(true);
        const res = await LocationService.getDistrictsByStateName(state);
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = Array.from(new Set(res.data.map((d: DistrictItem) => d.name))).sort() as string[];
          setDistrictsList(names);
        } else {
          setDistrictsList(FALLBACK_STATE_DISTRICTS[state] || []);
        }
      } catch {
        setDistrictsList(FALLBACK_STATE_DISTRICTS[state] || []);
      } finally {
        setLoadingDistricts(false);
      }
    }
    fetchDistricts();
  }, [state]);

  // Load existing profile from backend
  useEffect(() => {
    async function loadProfile() {
      if (!orgId) return;
      try {
        setLoading(true);
        const res = await OrganizationService.getProfileByOrgUuid(orgId);
        const data = res?.data || res;
        if (data) {
          const loadedName = data.name || activeOrg?.name || '';
          const loadedType = (data.type as any) || 'ACADEMY';
          const loadedBio = data.bio || '';
          const loadedDesc = data.description || '';
          const loadedYear = data.establishedYear !== undefined && data.establishedYear !== null ? data.establishedYear : 2020;
          const loadedReg = data.registrationNumber || '';
          const loadedAdmission = data.admissionStatus || 'OPEN';
          const loadedAddr = data.address || '';
          const loadedCity = data.city || '';
          const loadedDistrict = data.district || '';
          const loadedState = data.state || '';
          const loadedCountry = data.country || 'India';
          const loadedPostal = data.postalCode || '';
          const loadedPhoneRaw = data.contactPhone || '';
          const loadedPhoneDigits = loadedPhoneRaw.replace(/\D/g, '');
          const loadedPhone =
            loadedPhoneDigits.length > 10 && loadedPhoneDigits.startsWith('91')
              ? loadedPhoneDigits.slice(2, 12)
              : loadedPhoneDigits.slice(0, 10);
          const loadedEmail = data.contactEmail || '';
          const loadedWeb = data.website || '';
          const loadedMapsUrl = data.googleMapsUrl || '';
          const loadedInsta = data.socialInstagram || '';

          let loadedSports = ['Badminton'];
          if (data.sportsOffered) {
            const sportsList = data.sportsOffered.split(',').map((s: string) => s.trim()).filter(Boolean);
            if (sportsList.length > 0) {
              loadedSports = (loadedType === 'CLUB' || loadedType === 'COACH' || activeOrg?.type === 'CLUB' || activeOrg?.type === 'COACH') && sportsList.length > 1
                ? [sportsList[0]]
                : sportsList;
            }
          }

          // Parse coach credentials if available
          if (data.amenities) {
            try {
              const parsed = JSON.parse(data.amenities);
              if (parsed && typeof parsed === 'object') {
                if (parsed.experienceYears !== undefined) setCoachingExperienceYears(parsed.experienceYears);
                if (Array.isArray(parsed.certifications)) setCoachingCertifications(parsed.certifications);
                if (Array.isArray(parsed.specializations)) setCoachingSpecializations(parsed.specializations);
                if (parsed.playingAchievements) setPlayingAchievements(parsed.playingAchievements);
              }
            } catch {
              // Ignore non-json
            }
          }

          setName(loadedName);
          setType(loadedType);
          setBio(loadedBio);
          setDescription(loadedDesc);
          setEstablishedYear(loadedYear);
          setRegistrationNumber(loadedReg);
          setAdmissionStatus(loadedAdmission);
          setAddress(loadedAddr);
          setCity(loadedCity);
          setDistrict(loadedDistrict);
          setState(loadedState);
          setCountry(loadedCountry);
          setPostalCode(loadedPostal);
          setContactPhone(loadedPhone);
          setContactEmail(loadedEmail);
          setWebsite(loadedWeb);
          setGoogleMapsUrl(loadedMapsUrl);
          setInstagram(loadedInsta);
          setSelectedSports(loadedSports);

          if (data.logo) {
            setLogoUrl(OrganizationService.getLogoUrl(data.logo));
            setSavedLogoRaw(data.logo);
          }
          if (data.banner) {
            setCoverUrl(OrganizationService.getBannerUrl(data.banner));
            setSavedCoverRaw(data.banner);
          }

          setInitialSnapshot(
            JSON.stringify({
              name: loadedName.trim(),
              type: loadedType,
              bio: loadedBio.trim(),
              description: loadedDesc.trim(),
              establishedYear: loadedYear,
              registrationNumber: loadedReg.trim(),
              admissionStatus: loadedAdmission,
              address: loadedAddr.trim(),
              city: loadedCity.trim(),
              district: loadedDistrict.trim(),
              state: loadedState,
              country: loadedCountry,
              postalCode: loadedPostal.trim(),
              contactPhone: loadedPhone.trim(),
              contactEmail: loadedEmail.trim(),
              website: loadedWeb.trim(),
              googleMapsUrl: loadedMapsUrl.trim(),
              instagram: loadedInsta.trim(),
              selectedSports: loadedSports,
              savedLogoRaw: data.logo || '',
              savedCoverRaw: data.banner || '',
            })
          );
        }
      } catch (err: any) {
        console.warn('Could not fetch existing profile, using defaults:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [orgId, activeOrg]);

  const refreshVenueReadiness = async () => {
    if (!isCourt || !orgId) return null;
    try {
      const res = await venueApi.getPublishReadiness(orgId);
      if (res?.success && res.data) {
        setVenueReadiness(res.data);
        return res.data;
      }
    } catch (err) {
      console.warn('Could not load venue publish readiness:', err);
    }
    return null;
  };

  useEffect(() => {
    if (isCourt && orgId) {
      refreshVenueReadiness();
    }
  }, [isCourt, orgId]);

  const currentSnapshot = JSON.stringify({
    name: name.trim(),
    type,
    bio: bio.trim(),
    description: description.trim(),
    establishedYear,
    registrationNumber: registrationNumber.trim(),
    admissionStatus,
    address: address.trim(),
    city: city.trim(),
    district: district.trim(),
    state,
    country,
    postalCode: postalCode.trim(),
    contactPhone: contactPhone.trim(),
    contactEmail: contactEmail.trim(),
    website: website.trim(),
    googleMapsUrl: googleMapsUrl.trim(),
    instagram: instagram.trim(),
    selectedSports,
    savedLogoRaw,
    savedCoverRaw,
  });

  const hasUnpublishedChanges = useMemo(() => {
    if (!initialSnapshot) return false;
    if (logoFile !== null || coverFile !== null) return true;
    return initialSnapshot !== currentSnapshot;
  }, [initialSnapshot, currentSnapshot, logoFile, coverFile]);

  const profileHealth = useMemo(() => {
    let score = 0;
    const checks = [
      { name: 'Organization Name', passed: Boolean(name.trim()), weight: 20 },
      { name: 'Logo Avatar', passed: Boolean(logoUrl), weight: 15 },
      { name: 'Cover Banner', passed: Boolean(coverUrl), weight: 15 },
      { name: 'Location Details', passed: Boolean(city.trim() && address.trim()), weight: 25 },
      { name: 'Contact Phone', passed: Boolean(contactPhone.trim()), weight: 10 },
      { name: 'Sports Listed', passed: selectedSports.length > 0, weight: 15 },
    ];
    checks.forEach((c) => {
      if (c.passed) score += c.weight;
    });
    return { score, checks };
  }, [name, logoUrl, coverUrl, city, address, contactPhone, selectedSports]);

  const displayedSports = useMemo(() => {
    const list = [...dynamicSports];
    selectedSports.forEach((sportName) => {
      if (!list.some((item) => item.name.toLowerCase() === sportName.toLowerCase())) {
        list.push({ name: sportName, icon: '🏅' });
      }
    });
    return list;
  }, [dynamicSports, selectedSports]);

  const handleSportToggle = (sport: string) => {
    if (isSingleSport) {
      setSelectedSports([sport]);
      return;
    }
    setSelectedSports((prev) =>
      prev.includes(sport) ? prev.filter((s) => s !== sport) : [...prev, sport]
    );
  };

  const handleAddCustomSport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSportInput.trim()) return;
    const s = customSportInput.trim();
    if (isSingleSport) {
      setSelectedSports([s]);
    } else {
      if (!selectedSports.includes(s)) {
        setSelectedSports((prev) => [...prev, s]);
      }
    }
    setCustomSportInput('');
  };

  const handleAddCert = (cert: string) => {
    const val = cert.trim();
    if (!val || coachingCertifications.includes(val)) return;
    setCoachingCertifications([...coachingCertifications, val]);
    setNewCertInput('');
  };

  const handleRemoveCert = (cert: string) => {
    setCoachingCertifications(coachingCertifications.filter((c) => c !== cert));
  };

  const handleAddSpec = (spec: string) => {
    const val = spec.trim();
    if (!val || coachingSpecializations.includes(val)) return;
    setCoachingSpecializations([...coachingSpecializations, val]);
    setNewSpecInput('');
  };

  const handleRemoveSpec = (spec: string) => {
    setCoachingSpecializations(coachingSpecializations.filter((s) => s !== spec));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const res = await compressImageFile(file, COMPRESSION_PRESETS.AVATAR);
        setLogoFile(res.file);
        setLogoError(false);
        setLogoUrl(res.previewUrl);
      } catch {
        setLogoFile(file);
        setLogoError(false);
        setLogoUrl(URL.createObjectURL(file));
      }
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const res = await compressImageFile(file, COMPRESSION_PRESETS.BANNER);
        setCoverFile(res.file);
        setCoverError(false);
        setCoverUrl(res.previewUrl);
      } catch {
        setCoverFile(file);
        setCoverError(false);
        setCoverUrl(URL.createObjectURL(file));
      }
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const formData = new FormData();
      formData.append('organizationUuid', orgId);
      if (name) formData.append('name', name);
      if (type) formData.append('type', type);
      if (bio) formData.append('bio', bio);
      if (description) formData.append('description', description);
      if (establishedYear !== '') formData.append('establishedYear', establishedYear.toString());
      if (registrationNumber) formData.append('registrationNumber', registrationNumber);
      if (admissionStatus) formData.append('admissionStatus', admissionStatus);
      if (address) formData.append('address', address);
      if (city) formData.append('city', city);
      if (district) formData.append('district', district);
      if (state) formData.append('state', state);
      if (country) formData.append('country', country);
      if (postalCode) formData.append('postalCode', postalCode);
      if (contactPhone) formData.append('contactPhone', `+91${contactPhone}`);
      if (contactEmail) formData.append('contactEmail', contactEmail);
      if (website) formData.append('website', website);
      if (googleMapsUrl) formData.append('googleMapsUrl', googleMapsUrl.trim());
      if (instagram) formData.append('socialInstagram', instagram);
      formData.append('sportsOffered', selectedSports.join(','));
      if (!isCourt) {
        formData.append('isPublic', '1');
      }

      if (logoFile) {
        formData.append('logoFile', logoFile);
      } else if (savedLogoRaw) {
        formData.append('logo', savedLogoRaw);
      }

      if (coverFile) {
        formData.append('bannerFile', coverFile);
      } else if (savedCoverRaw) {
        formData.append('banner', savedCoverRaw);
      }

      const coachCredentialsData = JSON.stringify({
        experienceYears: coachingExperienceYears,
        certifications: coachingCertifications,
        specializations: coachingSpecializations,
        playingAchievements,
      });
      formData.append('amenities', coachCredentialsData);

      const saveRes = await OrganizationService.saveProfileMultipart(formData).catch(async () => {
        const jsonPayload: OrganizationProfile = {
          organizationUuid: orgId,
          name,
          type,
          bio,
          description,
          establishedYear: establishedYear === '' ? undefined : Number(establishedYear),
          registrationNumber,
          admissionStatus,
          logo: savedLogoRaw || (!logoUrl.startsWith('blob:') ? logoUrl : undefined),
          banner: savedCoverRaw || (!coverUrl.startsWith('blob:') ? coverUrl : undefined),
          address,
          city,
          district,
          state,
          country,
          postalCode,
          contactPhone: contactPhone ? `+91${contactPhone}` : '',
          contactEmail,
          website,
          googleMapsUrl: googleMapsUrl.trim(),
          socialInstagram: instagram,
          sportsOffered: selectedSports.join(','),
          amenities: coachCredentialsData,
          ...(isCourt ? {} : { isPublic: 1 }),
        };
        return await OrganizationService.saveProfile(jsonPayload);
      });

      const savedData = saveRes?.data || saveRes;
      let newLogoRaw = savedLogoRaw;
      let newCoverRaw = savedCoverRaw;

      if (savedData?.logo) {
        setLogoUrl(OrganizationService.getLogoUrl(savedData.logo));
        setSavedLogoRaw(savedData.logo);
        newLogoRaw = savedData.logo;
        setLogoFile(null);
      }
      if (savedData?.banner) {
        setCoverUrl(OrganizationService.getBannerUrl(savedData.banner));
        setSavedCoverRaw(savedData.banner);
        newCoverRaw = savedData.banner;
        setCoverFile(null);
      }

      if (activeOrg) {
        updateOrganization(activeOrg.id, {
          name,
          type,
          logo: savedData?.logo ? OrganizationService.getLogoUrl(savedData.logo) : logoUrl,
        });
      }

      setInitialSnapshot(
        JSON.stringify({
          name: name.trim(),
          type,
          bio: bio.trim(),
          description: description.trim(),
          establishedYear,
          registrationNumber: registrationNumber.trim(),
          admissionStatus,
          address: address.trim(),
          city: city.trim(),
          district: district.trim(),
          state,
          country,
          postalCode: postalCode.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          website: website.trim(),
          googleMapsUrl: googleMapsUrl.trim(),
          instagram: instagram.trim(),
          selectedSports,
          savedLogoRaw: newLogoRaw,
          savedCoverRaw: newCoverRaw,
        })
      );

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('athlon-org-updated', { detail: { orgId } }));
        localStorage.setItem('athlon_org_updated_time', Date.now().toString());
      }

      if (isCourt) {
        await refreshVenueReadiness();
        setSuccessMsg(
          venueReadiness?.isPublished
            ? 'Venue profile saved & synced live across ATHLON!'
            : 'Venue profile draft saved. Complete all checklist items to publish live.'
        );
      } else {
        setSuccessMsg('Organization profile saved & synced live across ATHLON!');
      }
      setTimeout(() => setSuccessMsg(''), 4000);

      if (onSaved) {
        onSaved(savedData);
      }
      return true;
    } catch (err: any) {
      console.error('Failed to save organization profile:', err);
      setErrorMsg(err.message || 'Failed to save changes. Please try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handlePublishVenueClick = async () => {
    if (!isCourt || !orgId) return;
    setErrorMsg('');
    setSuccessMsg('');

    // Save any unsaved profile edits first
    if (hasUnpublishedChanges) {
      const savedOk = await handleSaveProfile();
      if (!savedOk) return;
    }

    setPublishingVenue(true);
    try {
      const latest = await refreshVenueReadiness();
      if (!latest?.canPublish) {
        setShowPublishModal(true);
        return;
      }

      const res = await venueApi.publishVenue(orgId);
      if (res?.success && res.data) {
        setVenueReadiness(res.data);
        setShowPublishModal(false);
        setSuccessMsg('Venue published! Your venue is now live and visible for bookings.');
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        if (res?.data) setVenueReadiness(res.data);
        setShowPublishModal(true);
      }
    } catch (err: any) {
      await refreshVenueReadiness();
      setShowPublishModal(true);
    } finally {
      setPublishingVenue(false);
    }
  };

  const handleUnpublishVenue = async () => {
    if (!isCourt || !orgId) return;
    setPublishingVenue(true);
    setErrorMsg('');
    try {
      const res = await venueApi.unpublishVenue(orgId);
      if (res?.success && res.data) {
        setVenueReadiness(res.data);
        setSuccessMsg('Venue moved back to Draft. It is hidden from public bookings.');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to unpublish venue.');
    } finally {
      setPublishingVenue(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-foreground/50 font-medium text-xs tracking-wider uppercase">Loading Profile Configuration...</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 w-full max-w-full overflow-x-hidden ${isModal ? '' : 'pb-28 sm:pb-8'}`}>
      {/* ── Banner & Identity Pod Preview ── */}
      <div className="relative rounded-xl sm:rounded-2xl overflow-hidden bg-card border border-border/80 shadow-xs w-full max-w-full transition-colors">
        {/* Cover Photo Backdrop */}
        <div className="relative w-full h-28 sm:h-40 group overflow-hidden bg-surface">
          <img
            src={coverError ? 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1600&q=80' : coverUrl}
            alt=""
            onError={() => setCoverError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
          />
          {/* Smooth adaptive gradient veil */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-black/25" />

          {/* Cover Action Button */}
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/65 hover:bg-black/80 text-white text-[11px] font-semibold backdrop-blur-md border border-white/20 transition-all cursor-pointer active:scale-95"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Change Cover</span>
          </button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            onChange={handleCoverUpload}
            className="hidden"
          />

          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-black/65 text-white border border-white/20 backdrop-blur-md">
              {type}
            </span>
          </div>
        </div>

        {/* Identity & Avatar */}
        <div className="relative px-3.5 sm:px-6 pb-4 sm:pb-5 pt-0 w-full max-w-full">
          <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4 -mt-8 sm:-mt-10 relative z-10 w-full">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-3.5 text-center sm:text-left min-w-0 max-w-full">
              <div className="relative group/avatar shrink-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl border-2 sm:border-4 border-card bg-card overflow-hidden shadow-md flex items-center justify-center">
                  {logoUrl && !logoError ? (
                    <img
                      src={logoUrl}
                      alt=""
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-cover rounded-lg sm:rounded-xl"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-primary/10 text-primary font-bold text-xl rounded-lg sm:rounded-xl">
                      {name ? name.substring(0, 2).toUpperCase() : 'AT'}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-1 rounded-xl bg-black/70 opacity-0 group-hover/avatar:opacity-100 flex flex-col items-center justify-center text-[10px] font-semibold text-white transition-opacity backdrop-blur-xs cursor-pointer"
                  title="Upload Logo"
                >
                  <Camera className="w-4 h-4 mb-0.5" />
                  Edit Logo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>

              <div className="min-w-0 max-w-full sm:pb-0.5">
                <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
                  <h3 className="text-sm sm:text-xl font-bold text-foreground tracking-tight truncate">
                    {name || 'Organization Name'}
                  </h3>
                  {isCourt && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${venueReadiness?.isPublished
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                        }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${venueReadiness?.isPublished ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                      />
                      {venueReadiness?.isPublished ? 'Live Published' : 'Draft · Not Public'}
                    </span>
                  )}
                  <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-border/80 text-[11px] font-semibold text-text-muted">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Profile {profileHealth.score}%
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-text-muted line-clamp-1 max-w-lg mt-0.5">
                  {bio || orgCopy.bannerFallbackBio}
                </p>
              </div>
            </div>

            {/* Save / Status Button (Hidden for Organizer) */}
            {!isOrganizer && (
              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border/80 text-foreground hover:border-primary/40 text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>Preview</span>
                </button>
                {isCourt ? (
                  <>
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      disabled={saving}
                      className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-xs whitespace-nowrap transition-all active:scale-95 border cursor-pointer ${saving
                        ? 'opacity-70 cursor-wait bg-surface border-border text-foreground'
                        : hasUnpublishedChanges
                          ? 'bg-surface border-primary/40 text-foreground hover:bg-primary/5'
                          : 'bg-surface border-border text-foreground/70 hover:text-foreground'
                        }`}
                    >
                      {saving ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                      ) : (
                        <Save className="w-3.5 h-3.5 text-primary shrink-0" />
                      )}
                      <span>{saving ? 'Saving...' : 'Save'}</span>
                    </button>
                    {venueReadiness?.isPublished ? (
                      <button
                        type="button"
                        onClick={handleUnpublishVenue}
                        disabled={publishingVenue}
                        className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-xs whitespace-nowrap bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500/15 transition-all active:scale-95 cursor-pointer"
                        title="Click to unpublish and move back to Draft"
                      >
                        {publishingVenue ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>Live</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handlePublishVenueClick}
                        disabled={publishingVenue || saving}
                        className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl font-semibold text-xs whitespace-nowrap bg-primary text-primary-foreground hover:opacity-90 shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                      >
                        {publishingVenue ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Rocket className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{publishingVenue ? 'Checking...' : 'Publish'}</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={saving}
                    className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl font-semibold text-xs transition-all active:scale-95 ${saving
                      ? 'opacity-70 cursor-wait bg-primary text-primary-foreground'
                      : hasUnpublishedChanges
                        ? 'bg-primary text-primary-foreground hover:opacity-90 shadow-xs cursor-pointer'
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 cursor-default'
                      }`}
                  >
                    {saving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : hasUnpublishedChanges ? (
                      <Save className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>{saving ? 'Publishing...' : hasUnpublishedChanges ? 'Publish Changes' : 'Published'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Completeness Bar (Mobile Only) */}
        <div
          className="flex sm:hidden border-t px-3.5 py-2.5 items-center justify-between gap-3 text-xs w-full max-w-full"
          style={{
            backgroundColor: 'var(--athlon-primary-soft)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="flex items-center gap-2 shrink-0">
            <Flame className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="font-semibold text-foreground text-[11px]">Completeness:</span>
            <span className="text-primary font-bold text-[11px]">{profileHealth.score}%</span>
          </div>
          <div
            className="w-24 h-2 rounded-full overflow-hidden shrink-0 border"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${profileHealth.score}%`,
                backgroundColor: 'var(--athlon-primary)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-primary/10 border border-primary/30 text-primary text-xs font-semibold animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-primary" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-error/10 border border-error/30 text-error text-xs font-semibold animate-in fade-in">
          <Info className="w-4 h-4 flex-shrink-0 text-error" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* ── Segmented Navigation Tabs ── */}
      <div className="flex sm:inline-flex p-1 rounded-xl bg-card border border-border/80 gap-1 shadow-xs overflow-x-auto hide-scrollbar w-full sm:w-auto max-w-full">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex-1 sm:flex-initial min-w-[70px] sm:min-w-0 shrink-0 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-4 rounded-lg text-[10.5px] sm:text-xs transition-all whitespace-nowrap cursor-pointer ${activeTab === 'general'
            ? 'bg-primary text-primary-foreground sm:bg-primary/12 sm:text-primary font-semibold'
            : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
        >
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span>Identity</span>
        </button>

        {isCoach && (
          <button
            type="button"
            onClick={() => setActiveTab('credentials')}
            className={`flex-1 sm:flex-initial min-w-[85px] sm:min-w-0 shrink-0 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-4 rounded-lg text-[10.5px] sm:text-xs transition-all whitespace-nowrap cursor-pointer ${activeTab === 'credentials'
              ? 'bg-primary text-primary-foreground sm:bg-primary/12 sm:text-primary font-semibold'
              : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
              }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span>Credentials</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab('location')}
          className={`flex-1 sm:flex-initial min-w-[70px] sm:min-w-0 shrink-0 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-4 rounded-lg text-[10.5px] sm:text-xs transition-all whitespace-nowrap cursor-pointer ${activeTab === 'location'
            ? 'bg-primary text-primary-foreground sm:bg-primary/12 sm:text-primary font-semibold'
            : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>Location</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sports')}
          className={`flex-1 sm:flex-initial min-w-[70px] sm:min-w-0 shrink-0 flex items-center justify-center gap-1.5 py-1.5 sm:py-2 px-2.5 sm:px-4 rounded-lg text-[10.5px] sm:text-xs transition-all whitespace-nowrap cursor-pointer ${activeTab === 'sports'
            ? 'bg-primary text-primary-foreground sm:bg-primary/12 sm:text-primary font-semibold'
            : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
        >
          <Dumbbell className="w-3.5 h-3.5 shrink-0" />
          <span>{isSingleSport ? 'Sport' : 'Sports'}</span>
        </button>
      </div>

      {/* ── Tab Contents ── */}
      <div className="space-y-6">
        {/* TAB 1: General */}
        {activeTab === 'general' && (
          <div className="bg-card p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-border/80 space-y-3.5 sm:space-y-5 shadow-xs animate-in fade-in">
            <div className="border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" /> {orgCopy.identityTitle}
              </h3>
              <p className="text-xs text-foreground/70 mt-0.5">
                {orgCopy.identitySubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  {orgCopy.nameLabel}
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={orgCopy.namePlaceholder}
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  Organization Type (Restricted)
                </label>
                <div className="flex items-center justify-between px-3.5 py-2 bg-surface border border-border rounded-xl text-foreground/50 text-xs sm:text-sm cursor-not-allowed">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-foreground uppercase tracking-wide text-xs">{type}</span>
                    <span className="text-foreground/50 text-xs truncate hidden sm:inline">
                      • {type === 'ACADEMY' ? 'Sports Academy' : type === 'CLUB' ? 'Sports Club' : type === 'ASSOCIATION' ? 'Sports Association' : type === 'ORGANIZER' ? 'Tournament Organizer' : type === 'COACH' ? 'Certified Coach' : 'Sports Venue'}
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface-hover text-foreground/70 border border-border">
                    <Lock className="w-3 h-3 text-foreground/50" />
                    LOCKED
                  </span>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  Tagline / Bio
                </label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={orgCopy.bioPlaceholder}
                  className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  Established Year
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                  <input
                    type="number"
                    value={establishedYear}
                    onChange={(e) => setEstablishedYear(e.target.value ? parseInt(e.target.value) : '')}
                    placeholder="2020"
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  {orgCopy.regIdLabel}
                </label>
                <div className="relative">
                  <FileCheck className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder={orgCopy.regIdPlaceholder}
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              {!isOrganizer && (
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    {orgCopy.statusLabel}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {orgCopy.statusOptions.map((item) => {
                      const isSelected = admissionStatus === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => setAdmissionStatus(item.value)}
                          className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${isSelected
                            ? `${item.color} shadow-sm ring-1 ring-primary/40`
                            : 'bg-surface border-border text-foreground/70 hover:text-foreground'
                            }`}
                        >
                          <div className="text-xs font-bold flex items-center justify-between">
                            <span>{item.label}</span>
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </div>
                          <p className="text-[10px] text-foreground/50 mt-0.5">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  {orgCopy.aboutLabel}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={orgCopy.aboutPlaceholder}
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB: Coach Credentials & Experience (COACH only) */}
        {activeTab === 'credentials' && (
          <div className="bg-card p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-border/80 space-y-3.5 sm:space-y-5 shadow-xs animate-in fade-in">
            <div className="border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Award className="w-4 h-4 text-primary" /> Professional Coach Credentials & Experience
              </h3>
              <p className="text-xs text-foreground/70 mt-0.5">
                Highlight your coaching tenure, official federated certifications, specialization drills, and playing career milestones.
              </p>
            </div>

            <div className="space-y-5">
              {/* Years of Experience */}
              <div className="max-w-xs">
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  Coaching Experience (Years) *
                </label>
                <div className="relative">
                  <Sparkles className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={coachingExperienceYears}
                    onChange={(e) => setCoachingExperienceYears(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 8"
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition font-mono font-bold"
                  />
                </div>
              </div>

              {/* Certifications & Licenses */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider">
                  Certifications & Coaching Licenses ({coachingCertifications.length})
                </label>

                {/* Active Badges */}
                <div className="flex flex-wrap gap-2">
                  {coachingCertifications.map((cert) => (
                    <span
                      key={cert}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-primary/15 text-primary border border-primary/30"
                    >
                      <span>🏅 {cert}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCert(cert)}
                        className="hover:text-red-400 p-0.5"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add Custom Cert */}
                <div className="flex gap-2 max-w-md pt-1">
                  <input
                    type="text"
                    value={newCertInput}
                    onChange={(e) => setNewCertInput(e.target.value)}
                    placeholder="Add certification (e.g. BWF Level 2, NIS Diploma, AIFF-D)..."
                    className="flex-1 px-3.5 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-primary transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCert(newCertInput)}
                    className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold rounded-xl transition"
                  >
                    Add
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] font-bold text-foreground/40 uppercase">Suggestions:</span>
                  {['BWF Level 1', 'BWF Level 2', 'NIS Certified', 'AIFF License', 'USPTA Professional', 'CSCS Fitness'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleAddCert(preset)}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface border border-border hover:border-primary/50 text-foreground/70 hover:text-primary transition"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Specializations & Focus Areas */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider">
                  Coaching Specializations & Focus Areas ({coachingSpecializations.length})
                </label>

                {/* Active Badges */}
                <div className="flex flex-wrap gap-2">
                  {coachingSpecializations.map((spec) => (
                    <span
                      key={spec}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-secondary/15 text-foreground border border-border"
                    >
                      <span>🎯 {spec}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSpec(spec)}
                        className="hover:text-red-400 p-0.5"
                        title="Remove"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add Custom Spec */}
                <div className="flex gap-2 max-w-md pt-1">
                  <input
                    type="text"
                    value={newSpecInput}
                    onChange={(e) => setNewSpecInput(e.target.value)}
                    placeholder="Add specialization (e.g. Footwork & Agility, Smash Power)..."
                    className="flex-1 px-3.5 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-primary transition"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSpec(newSpecInput)}
                    className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold rounded-xl transition"
                  >
                    Add
                  </button>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] font-bold text-foreground/40 uppercase">Suggestions:</span>
                  {['Singles Tactics', 'Doubles Movement', 'Footwork & Agility', 'High Performance', 'Beginners Fundamentals', 'Match Mental Toughness'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleAddSpec(preset)}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface border border-border hover:border-primary/50 text-foreground/70 hover:text-primary transition"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Playing Achievements */}
              <div>
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  Playing Career Background & Notable Achievements
                </label>
                <textarea
                  rows={3}
                  value={playingAchievements}
                  onChange={(e) => setPlayingAchievements(e.target.value)}
                  placeholder="e.g. Former State Ranked #2, All-India Inter-University Silver Medalist, National Junior Championship Quarter-Finalist..."
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition resize-none leading-relaxed"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Location */}
        {activeTab === 'location' && (
          <div className="bg-card p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-border/80 space-y-3.5 sm:space-y-5 shadow-xs animate-in fade-in">
            <div className="border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" /> {isOrganizer ? 'Headquarters Location & Direct Contacts' : isAssociation ? 'Secretariat Location & Direct Contacts' : isCoach ? 'Training Base & Direct Contacts' : 'Campus Location & Direct Contacts'}
              </h3>
              <p className="text-xs text-foreground/70 mt-0.5">
                {isOrganizer
                  ? 'Official headquarters address coordinates and organizer / participant communication channels.'
                  : isAssociation
                    ? 'Official secretariat address coordinates and association communication channels.'
                    : 'Accurate address coordinates and parent communication channels.'}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                  {isOrganizer ? 'Headquarters / Venue Address *' : isAssociation ? 'Secretariat / Office Address *' : 'Street Address / Campus Landmark *'}
                </label>
                <div className="relative">
                  <MapPinned className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    State <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={state}
                      onChange={(e) => {
                        const newState = e.target.value;
                        setState(newState);
                        const fallback = FALLBACK_STATE_DISTRICTS[newState] || [];
                        if (fallback.length > 0) {
                          setDistrict(fallback[0]);
                        } else {
                          setDistrict('');
                        }
                      }}
                      className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer"
                    >
                      <option value="" disabled className="bg-card text-foreground">Select State</option>
                      {statesList.map((st) => (
                        <option key={st} value={st} className="bg-card text-foreground">
                          {st}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/50 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    District <span className="text-red-400">*</span>
                  </label>
                  <div className="relative">
                    {districtsList.length > 0 ? (
                      <select
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        disabled={loadingDistricts}
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary appearance-none cursor-pointer disabled:opacity-50"
                      >
                        <option value="" disabled className="bg-card text-foreground">
                          {loadingDistricts ? 'Loading...' : 'Select District'}
                        </option>
                        {districtsList.map((dst) => (
                          <option key={dst} value={dst} className="bg-card text-foreground">
                            {dst}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                      />
                    )}
                    {districtsList.length > 0 && (
                      <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/50 pointer-events-none" />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    PIN Code
                  </label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="India"
                    className="w-full px-3 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                  />
                </div>
              </div>

              {/* Google Maps Location / Direct Pin */}
              <div className="space-y-2 pt-2 border-t border-border">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider">
                    Google Maps Location
                  </label>
                  <button
                    type="button"
                    disabled={locatingPin}
                    onClick={() => {
                      if (typeof navigator === 'undefined' || !navigator.geolocation) {
                        setErrorMsg('Geolocation is not supported by your browser. Paste a Google Maps link instead.');
                        return;
                      }
                      setLocatingPin(true);
                      setErrorMsg('');
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          const lat = pos.coords.latitude.toFixed(6);
                          const lng = pos.coords.longitude.toFixed(6);
                          setGoogleMapsUrl(`https://www.google.com/maps?q=${lat},${lng}`);
                          setLocatingPin(false);
                        },
                        (err) => {
                          setErrorMsg(
                            err.code === 1
                              ? 'Location permission denied. Allow location access or paste a Google Maps link.'
                              : 'Could not detect your GPS location. Please paste a Google Maps link.'
                          );
                          setLocatingPin(false);
                        },
                        { enableHighAccuracy: true, timeout: 10000 }
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary/15 border border-primary/25 text-[10.5px] font-black text-primary transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
                  >
                    {locatingPin ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Pinning...</span>
                      </>
                    ) : (
                      <>
                        <Compass className="w-3 h-3" />
                        <span>Pin Current Location</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="relative">
                  <MapPin className="absolute left-3.5 top-2.5 w-4 h-4 text-primary" />
                  <input
                    type="url"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    placeholder="Paste Google Maps link or tap Pin Current Location"
                    className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                  />
                </div>

                {googleMapsUrl.trim() && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface/80 border border-border/80 text-[11px]">
                    <span className="text-foreground/75 font-medium truncate">
                      Location linked
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={googleMapsUrl.startsWith('http') ? googleMapsUrl : `https://${googleMapsUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-primary hover:underline"
                      >
                        Open Map ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => setGoogleMapsUrl('')}
                        className="text-foreground/50 hover:text-destructive cursor-pointer"
                        aria-label="Clear map location"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Contacts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-border">
                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    Official Phone / WhatsApp *
                  </label>
                  <div className="flex items-center bg-background border border-border rounded-xl focus-within:border-primary transition overflow-hidden">
                    <div className="flex items-center gap-1.5 pl-3 pr-2.5 py-2 border-r border-border text-xs sm:text-sm font-bold text-foreground/80 shrink-0 select-none">
                      <Phone className="w-3.5 h-3.5 text-foreground/50" />
                      <span>+91</span>
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit mobile number"
                      className="flex-1 min-w-0 px-3 py-2 bg-transparent text-foreground text-xs sm:text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    Inquiries Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    Official Website
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                    <input
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-foreground/70 uppercase tracking-wider mb-1.5">
                    Instagram Handle
                  </label>
                  <div className="relative">
                    <Share2 className="absolute left-3.5 top-3 w-4 h-4 text-foreground/50" />
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-foreground text-xs sm:text-sm focus:outline-none focus:border-primary transition"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Sports */}
        {activeTab === 'sports' && (
          <div className="bg-card p-3.5 sm:p-6 rounded-xl sm:rounded-2xl border border-border/80 space-y-3.5 sm:space-y-5 shadow-xs animate-in fade-in">
            <div className="border-b border-border pb-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-primary" /> {orgCopy.sportsHeading} ({selectedSports.length})
                </h3>
                {isSingleSport && (
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25">
                    Single Sport
                  </span>
                )}
              </div>
              <p className="text-xs text-foreground/70 mt-0.5">
                {isClub
                  ? 'Select the primary sport discipline for your club.'
                  : isCommunity
                    ? 'Select the primary sport for your community.'
                    : isCoach
                      ? 'Select your primary coaching sport.'
                      : 'Select all sport codes trained or hosted at your facilities.'}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {displayedSports.map((item) => {
                const isSelected = selectedSports.includes(item.name);
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => handleSportToggle(item.name)}
                    className={`flex items-center gap-2 p-3 rounded-2xl text-xs font-semibold transition-all border text-left ${isSelected
                      ? 'bg-primary/20 text-primary border-primary/50 shadow-sm'
                      : 'bg-surface text-foreground/70 border-border hover:text-foreground'
                      }`}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span className="truncate flex-1">{item.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Custom Sport Adder */}
            <form onSubmit={handleAddCustomSport} className="flex gap-2 max-w-md pt-1">
              <input
                type="text"
                value={customSportInput}
                onChange={(e) => setCustomSportInput(e.target.value)}
                placeholder={isSingleSport ? "Add custom primary sport..." : "Add custom sport..."}
                className="flex-1 px-3.5 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:border-primary transition"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-bold rounded-xl transition"
              >
                {isSingleSport ? 'Set Sport' : 'Add'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* ── Footer Controls ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-surface border border-border transition"
          >
            Cancel
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2 flex-wrap">
          {!isOrganizer && (
            <button
              type="button"
              onClick={() => setShowPreviewModal(true)}
              className="px-4 py-2.5 rounded-xl bg-card hover:bg-muted/40 text-foreground text-xs font-bold border border-border transition flex items-center gap-1.5 active:scale-95 shadow-sm"
            >
              <Eye className="w-3.5 h-3.5 text-primary" />
              <span>Preview</span>
            </button>
          )}
          {isCourt ? (
            <>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={saving}
                className="px-4 py-2 rounded-xl font-bold text-xs whitespace-nowrap bg-card hover:bg-muted/40 text-foreground border border-border transition-all shadow-sm flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <Save className="w-3.5 h-3.5 text-primary shrink-0" />
                )}
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
              {venueReadiness?.isPublished ? (
                <button
                  type="button"
                  onClick={handleUnpublishVenue}
                  disabled={publishingVenue}
                  className="px-4 py-2 rounded-xl font-bold text-xs whitespace-nowrap bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  {publishingVenue ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  )}
                  <span>Live</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePublishVenueClick}
                  disabled={publishingVenue || saving}
                  className="px-5 py-2 rounded-xl font-bold text-xs whitespace-nowrap bg-primary hover:bg-primary-hover text-primary-foreground shadow-md shadow-primary/25 transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  {publishingVenue ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Rocket className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{publishingVenue ? 'Checking...' : 'Publish'}</span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={saving}
              className={`px-6 py-2.5 rounded-xl font-bold text-xs transition-all shadow-md flex items-center gap-2 active:scale-95 ${saving
                ? 'bg-primary text-primary-foreground opacity-70 cursor-wait'
                : hasUnpublishedChanges
                  ? 'bg-primary hover:bg-primary-hover text-primary-foreground shadow-primary/25 cursor-pointer'
                  : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 cursor-default'
                }`}
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : hasUnpublishedChanges ? (
                <Save className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              )}
              <span>
                {saving
                  ? isOrganizer ? 'Saving...' : 'Publishing...'
                  : hasUnpublishedChanges
                    ? isOrganizer ? 'Save Changes' : 'Publish Changes Now'
                    : isOrganizer ? 'Saved' : 'Published'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* ── Venue Publish Checklist Modal ── */}
      {showPublishModal && isCourt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-md bg-card border border-border rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-surface/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <AlertTriangle className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-foreground">Complete Setup to Publish</h3>
                  <p className="text-[11px] text-foreground/60">All 3 steps are required before going live</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="p-1.5 rounded-xl text-foreground/50 hover:text-foreground hover:bg-surface-hover transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {/* Step 1: Profile Details */}
              <div
                className={`p-3.5 rounded-2xl border ${venueReadiness?.profileComplete
                  ? 'bg-emerald-500/5 border-emerald-500/25'
                  : 'bg-surface border-border'
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    {venueReadiness?.profileComplete ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Building2 className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-foreground">1. Complete Profile Details</p>
                      {venueReadiness?.profileComplete ? (
                        <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                          Name, address, contact &amp; sport saved
                        </p>
                      ) : (
                        <p className="text-[11px] text-foreground/65 mt-0.5">
                          Missing: {(venueReadiness?.missingProfileFields || []).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  {!venueReadiness?.profileComplete && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowPublishModal(false);
                        setActiveTab('location');
                      }}
                      className="text-[11px] font-bold text-primary hover:underline shrink-0 cursor-pointer"
                    >
                      Fill Now →
                    </button>
                  )}
                </div>
              </div>

              {/* Step 2: Facilities Added */}
              <div
                className={`p-3.5 rounded-2xl border ${venueReadiness?.hasFacilities
                  ? 'bg-emerald-500/5 border-emerald-500/25'
                  : 'bg-surface border-border'
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    {venueReadiness?.hasFacilities ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Layers className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-foreground">2. Add Facilities / Courts</p>
                      <p className="text-[11px] text-foreground/65 mt-0.5">
                        {venueReadiness?.hasFacilities
                          ? `${venueReadiness.facilitiesCount} active facility configured`
                          : 'Add at least 1 bookable court or turf'}
                      </p>
                    </div>
                  </div>
                  {!venueReadiness?.hasFacilities && (
                    <Link
                      href={`/org/${orgId}/venue/facilities`}
                      onClick={() => setShowPublishModal(false)}
                      className="text-[11px] font-bold text-primary hover:underline shrink-0"
                    >
                      Add Court →
                    </Link>
                  )}
                </div>
              </div>

              {/* Step 3: Slot Times & Operating Hours */}
              <div
                className={`p-3.5 rounded-2xl border ${venueReadiness?.hasSlotTimes
                  ? 'bg-emerald-500/5 border-emerald-500/25'
                  : 'bg-surface border-border'
                  }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    {venueReadiness?.hasSlotTimes ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-foreground">3. Configure Slot Times &amp; Hours</p>
                      <p className="text-[11px] text-foreground/65 mt-0.5">
                        {venueReadiness?.hasSlotTimes
                          ? `${venueReadiness.openDaysCount || 1} open day schedule configured`
                          : 'Set operating hours & slot timings for bookings'}
                      </p>
                    </div>
                  </div>
                  {!venueReadiness?.hasSlotTimes && (
                    <Link
                      href={`/org/${orgId}/venue/profile`}
                      onClick={() => setShowPublishModal(false)}
                      className="text-[11px] font-bold text-primary hover:underline shrink-0"
                    >
                      Set Hours →
                    </Link>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-border bg-surface/40 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-4 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:bg-surface cursor-pointer"
              >
                Close
              </button>
              {venueReadiness?.canPublish && (
                <button
                  type="button"
                  onClick={handlePublishVenueClick}
                  disabled={publishingVenue}
                  className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {publishingVenue ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
                  <span>Publish Venue Now</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Full Screen Preview Modal ── */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="relative w-full max-w-2xl bg-card border border-border rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between p-4 border-b border-border bg-card/80">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Eye className="w-4 h-4 text-primary" />
                Live Listing Preview
              </h3>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1.5 rounded-xl text-foreground/50 hover:text-foreground hover:bg-surface-hover transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="relative h-48 rounded-2xl overflow-hidden border border-border shadow-xl">
                <img src={coverUrl} alt="Cover" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
                <div className="absolute top-3 right-3">
                  <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-primary text-primary-foreground shadow-lg">
                    {type}
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-surface border-2 border-primary/60 overflow-hidden flex items-center justify-center shadow-xl">
                    {logoUrl ? (
                      <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Building2 className="w-7 h-7 text-primary" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-foreground">{name || 'Organization Name'}</h4>
                    <p className="text-xs text-text-secondary flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      {city ? `${city}, ${state || country}` : 'Location Not Set'}
                    </p>
                  </div>
                </div>
              </div>

              {bio && <p className="text-xs sm:text-sm text-text-secondary italic">&ldquo;{bio}&rdquo;</p>}

              <div className="space-y-2">
                <h5 className="text-[11px] font-extrabold text-text-muted uppercase tracking-wider">
                  Sports ({selectedSports.length})
                </h5>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSports.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-semibold"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {description && (
                <div className="space-y-1 border-t border-border pt-3">
                  <h5 className="text-[11px] font-extrabold text-text-muted uppercase tracking-wider">About Us</h5>
                  <p className="text-xs text-text-secondary leading-relaxed">{description}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
