'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Play,
  Search,
  Trophy,
  Users,
  Calendar,
  MapPin,
  Phone,
  Ticket,
  Activity,
  Download,
  Loader2,
  Sparkles,
  Settings,
  Share2,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  ShieldCheck,
  Radio,
  Sliders,
  IndianRupee,
  Layers,
  ChevronRight,
  RefreshCw,
  Eye,
  Plus,
  BarChart3,
  Swords,
  Tv,
  Lock,
  Unlock,
  Trash2,
  AlertCircle,
  ChevronDown,
  FileImage,
  FileText,
  UserPlus,
  Tag,
  User,
  ZoomIn,
  X,
  Edit2,
  List,
  GalleryHorizontal,
} from 'lucide-react';
import Link from 'next/link';
import {
  TournamentService,
  RegistrationService,
  DrawService,
  MatchService,
  StreamConfigService,
  Tournament,
  Registration,
  RegistrationPlayer,
  Match,
  CourtConfig,
} from '@/lib/api/tournaments';
import { UserService } from '@/lib/api/user';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { ManualBracketBuilder } from '@/components/tournaments/ManualBracketBuilder';
import { LeagueDrawBuilder } from '@/components/tournaments/LeagueDrawBuilder';
import { PooledKnockoutBuilder } from '@/components/tournaments/PooledKnockoutBuilder';
import { PlayoffMatchmakerModal } from '@/components/tournaments/PlayoffMatchmakerModal';
import { StandingsTable, PoolStanding } from '@/components/tournaments/StandingsTable';
import { BracketViewer } from '@/components/tournaments/BracketViewer';
import { LiveStreamSettings } from '@/components/tournaments/LiveStreamSettings';
import { MatchSetupSettings } from '@/components/tournaments/MatchSetupSettings';
import { TeamEventControlRoom } from '@/components/tournaments/teamevent/TeamEventControlRoom';
import { TournamentWinnersPodium } from '@/components/tournaments/TournamentWinnersPodium';
import { ManualParticipantModal } from '@/components/tournaments/ManualParticipantModal';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';
import * as htmlToImage from 'html-to-image';

interface TournamentDashboardPageProps {
  params: Promise<{ orgId: string; tournamentId: string }>;
}

export default function TournamentDashboardPage({ params }: TournamentDashboardPageProps) {
  const router = useRouter();
  const routeParams = useParams();
  const [unwrappedParams, setUnwrappedParams] = useState<{ orgId: string; tournamentId: string } | null>(null);

  useEffect(() => {
    params.then(setUnwrappedParams);
  }, [params]);

  const orgId = unwrappedParams?.orgId || (routeParams?.orgId as string) || '';
  const tournamentId = unwrappedParams?.tournamentId || (routeParams?.tournamentId as string) || '';

  const { userId } = useAuthStore();
  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const currentOrg = organizations.find((o) => o.id === orgId) || getActiveOrganization();
  const isOrganizerOrg = !currentOrg?.type || currentOrg?.type === 'ORGANIZER';

  const {
    loadEntitlements,
    hasFeature,
    getLimit,
    openFeaturePaywall,
    openQuotaPaywall,
  } = useOrganizerEntitlementsStore();

  const maxParticipantsLimit = isOrganizerOrg ? getLimit(orgId, 'MAX_PARTICIPANTS', 32) : 9999;
  const hasPaymentVerification = !isOrganizerOrg || hasFeature(orgId, 'PAYMENT_VERIFICATION');
  const hasAutoScheduling = !isOrganizerOrg || hasFeature(orgId, 'BASIC_AUTO_SCHEDULING');

  useEffect(() => {
    if (orgId && isOrganizerOrg) {
      loadEntitlements(orgId);
    }
  }, [orgId, isOrganizerOrg, loadEntitlements]);

  const [activeTab, setActiveTab] = useState('overview');
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [standings, setStandings] = useState<PoolStanding[]>([]);
  const [courts, setCourts] = useState<CourtConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingDraw, setIsGeneratingDraw] = useState(false);
  const [showDrawModal, setShowDrawModal] = useState(false);
  const [selectedDrawSize, setSelectedDrawSize] = useState<number>(32);
  const [isManualBuilderActive, setIsManualBuilderActive] = useState(false);
  const [isLeagueBuilderActive, setIsLeagueBuilderActive] = useState(false);
  const [isPooledBuilderActive, setIsPooledBuilderActive] = useState(false);
  const [showPlayoffModal, setShowPlayoffModal] = useState(false);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('ALL');
  const [isGeneratingPlayoffs, setIsGeneratingPlayoffs] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [assigningCourt, setAssigningCourt] = useState<number | null>(null);
  const [selectedTeamEventMatch, setSelectedTeamEventMatch] = useState<Match | null>(null);
  const [registrationSearch, setRegistrationSearch] = useState('');
  const [teamSearch, setTeamSearch] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<'ALL' | 'APPROVED' | 'PENDING' | 'REJECTED'>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | 'PAID' | 'PENDING'>('ALL');
  const [registrationCategoryFilter, setRegistrationCategoryFilter] = useState<string>('ALL');
  const [teamCategoryFilter, setTeamCategoryFilter] = useState<string>('ALL');
  const [matchesMobileFilter, setMatchesMobileFilter] = useState<'ALL' | 'LIVE' | 'SCHEDULED' | 'COMPLETED'>('ALL');
  const [selectedLiveRound, setSelectedLiveRound] = useState<string>('ALL');
  const [liveMatchViewMode, setLiveMatchViewMode] = useState<'slide' | 'list'>('slide');
  const [copied, setCopied] = useState(false);
  const [playerPhotos, setPlayerPhotos] = useState<Record<string, string>>({});
  const [previewPhotoModal, setPreviewPhotoModal] = useState<{
    url: string;
    playerName: string;
    teamName: string;
    phone?: string;
    regUuid: string;
    status: string;
  } | null>(null);

  const [isManualParticipantModalOpen, setIsManualParticipantModalOpen] = useState(false);
  const [manualParticipantMode, setManualParticipantMode] = useState<'INDIVIDUAL' | 'TEAM'>('INDIVIDUAL');
  const [editingRegistration, setEditingRegistration] = useState<Registration | null>(null);

  // ── In-page modal dialog (replaces browser alert / confirm) ────────────────
  type ModalKind = 'alert-error' | 'alert-info' | 'confirm-danger' | 'confirm-info';
  const [modalDialog, setModalDialog] = useState<{
    open: boolean;
    kind: ModalKind;
    title: string;
    message: string;
    confirmLabel?: string;
    resolver?: (ok: boolean) => void;
  } | null>(null);

  const showAlert = (title: string, message: string, kind: 'alert-error' | 'alert-info' = 'alert-error') =>
    new Promise<void>((resolve) =>
      setModalDialog({ open: true, kind, title, message, confirmLabel: 'OK', resolver: () => resolve() })
    );

  const showConfirm = (title: string, message: string, confirmLabel = 'Confirm', kind: 'confirm-danger' | 'confirm-info' = 'confirm-danger') =>
    new Promise<boolean>((resolve) =>
      setModalDialog({ open: true, kind, title, message, confirmLabel, resolver: resolve })
    );

  const closeModal = (ok: boolean) => {
    modalDialog?.resolver?.(ok);
    setModalDialog(null);
  };

  const fetchMatches = async () => {
    if (tournament?.tournamentUuid) {
      try {
        const mRes = await MatchService.getByTournament(tournament.tournamentUuid);
        if (mRes) setMatches(mRes);
      } catch (err) {
        console.error('Failed to fetch matches', err);
      }
    }
  };

  const [showDownloadMenu, setShowDownloadMenu] = useState(false);

  const captureFullElement = async (el: HTMLElement): Promise<string> => {
    const savedStates: {
      el: HTMLElement;
      overflow: string;
      overflowX: string;
      overflowY: string;
      maxWidth: string;
      width: string;
    }[] = [];

    const allDescendants = [el, ...Array.from(el.querySelectorAll<HTMLElement>('*'))];
    allDescendants.forEach((item) => {
      const style = window.getComputedStyle(item);
      const isScrollable =
        style.overflowX === 'auto' ||
        style.overflowX === 'scroll' ||
        style.overflow === 'auto' ||
        style.overflow === 'scroll' ||
        item.scrollWidth > item.clientWidth;

      if (isScrollable) {
        savedStates.push({
          el: item,
          overflow: item.style.overflow,
          overflowX: item.style.overflowX,
          overflowY: item.style.overflowY,
          maxWidth: item.style.maxWidth,
          width: item.style.width,
        });

        item.style.overflow = 'visible';
        item.style.overflowX = 'visible';
        item.style.overflowY = 'visible';
        item.style.maxWidth = 'none';
        if (item.scrollWidth > 0) {
          item.style.width = `${Math.max(item.scrollWidth, item.offsetWidth)}px`;
        }
      }
    });

    const fullWidth = Math.max(el.scrollWidth, el.offsetWidth, 1100);
    const fullHeight = Math.max(el.scrollHeight, el.offsetHeight);

    try {
      const dataUrl = await htmlToImage.toPng(el, {
        backgroundColor: '#0a0a0a',
        pixelRatio: 2,
        width: fullWidth,
        height: fullHeight,
        canvasWidth: fullWidth * 2,
        canvasHeight: fullHeight * 2,
        style: {
          padding: '24px',
          width: `${fullWidth}px`,
          height: 'auto',
          maxWidth: 'none',
          transform: 'none',
          boxSizing: 'border-box',
        },
      });
      return dataUrl;
    } finally {
      savedStates.forEach(({ el: item, overflow, overflowX, overflowY, maxWidth, width }) => {
        item.style.overflow = overflow;
        item.style.overflowX = overflowX;
        item.style.overflowY = overflowY;
        item.style.maxWidth = maxWidth;
        item.style.width = width;
      });
    }
  };

  const handleDownloadPng = async () => {
    const bracketElement = document.getElementById('bracket-capture-area');
    if (!bracketElement) return;

    try {
      setIsDownloading(true);
      const dataUrl = await captureFullElement(bracketElement);
      const link = document.createElement('a');
      link.download = `${tournament?.name || 'athlon-tournament'}-fixture.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to download fixture PNG', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadPdf = async () => {
    const bracketElement = document.getElementById('bracket-capture-area');
    if (!bracketElement) return;

    try {
      setIsDownloading(true);
      const dataUrl = await captureFullElement(bracketElement);

      const { jsPDF } = await import('jspdf');
      const imgEl = new window.Image();
      imgEl.src = dataUrl;
      await new Promise<void>((res) => {
        imgEl.onload = () => res();
      });

      const imgWidthPx = imgEl.width / 2;
      const imgHeightPx = imgEl.height / 2;
      const pxToMm = 0.264583;
      const imgWidthMm = imgWidthPx * pxToMm;
      const imgHeightMm = imgHeightPx * pxToMm;

      const isLandscape = imgWidthMm > imgHeightMm;
      const pageWidth = isLandscape ? 297 : 210;
      const pageHeight = isLandscape ? 210 : 297;
      const margin = 10;
      const usableWidth = pageWidth - margin * 2;
      const scale = usableWidth / imgWidthMm;
      const finalW = usableWidth;
      const finalH = imgHeightMm * scale;

      const pdf = new jsPDF({
        orientation: isLandscape ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      if (finalH <= pageHeight - margin * 2) {
        const yOffset = (pageHeight - finalH) / 2;
        pdf.addImage(dataUrl, 'PNG', margin, yOffset, finalW, finalH);
      } else {
        const canvas = document.createElement('canvas');
        canvas.width = imgEl.width;
        canvas.height = imgEl.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(imgEl, 0, 0);

        const usableHeightMm = pageHeight - margin * 2;
        const usableHeightPx = (usableHeightMm / pxToMm / scale) * 2;
        const sliceWidthPx = imgEl.width;
        let sliceTop = 0;
        let pageIndex = 0;

        while (sliceTop < imgEl.height) {
          const sliceH = Math.min(usableHeightPx, imgEl.height - sliceTop);
          const sliceCanvas = document.createElement('canvas');
          sliceCanvas.width = sliceWidthPx;
          sliceCanvas.height = sliceH;
          const sliceCtx = sliceCanvas.getContext('2d')!;
          sliceCtx.drawImage(canvas, 0, sliceTop, sliceWidthPx, sliceH, 0, 0, sliceWidthPx, sliceH);

          const sliceDataUrl = sliceCanvas.toDataURL('image/png');
          const sliceHeightMm = (sliceH / 2) * pxToMm * scale;

          if (pageIndex > 0) pdf.addPage();
          pdf.addImage(sliceDataUrl, 'PNG', margin, margin, finalW, sliceHeightMm);

          sliceTop += sliceH;
          pageIndex++;
        }
      }

      pdf.save(`${tournament?.name || 'athlon-tournament'}-fixture.pdf`);
    } catch (err) {
      console.error('Failed to download fixture PDF', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const resolveRegistrationCategory = (reg: any) => {
    if (reg.category && typeof reg.category === 'string' && reg.category.trim()) {
      return reg.category.trim();
    }
    if (reg.categoryName && typeof reg.categoryName === 'string' && reg.categoryName.trim()) {
      return reg.categoryName.trim();
    }
    if (reg.categoryId != null) {
      const catNum = Number(reg.categoryId);
      if (tournament?.category) {
        const catList = tournament.category.split(',').map((c) => c.trim()).filter(Boolean);
        if (catNum >= 1 && catNum <= catList.length) {
          return catList[catNum - 1];
        }
      }
    }
    if (reg.teamName) {
      const match = reg.teamName.match(/\(([^)]+)\)$/);
      if (match && match[1]) {
        return match[1].trim();
      }
    }
    if (tournament?.category && !tournament.category.includes(',')) {
      return tournament.category.trim();
    }
    return null;
  };

  const resolveCleanTeamName = (reg: any) => {
    if (!reg.teamName) return 'Unnamed Team';
    return reg.teamName.replace(/\s*\([^)]+\)$/, '').trim() || reg.teamName;
  };

  useEffect(() => {
    const loadData = async () => {
      if (!tournamentId) return;
      try {
        setIsLoading(true);
        const tRes = await TournamentService.getById(tournamentId);
        const tData = tRes.data;
        if (tData) {
          setTournament(tData);
          if (tData.tournamentId) {
            try {
              const rRes = await RegistrationService.getByTournament(tData.tournamentId);
              setRegistrations(rRes.data || []);
            } catch (e) {
              console.error('Failed to load registrations', e);
            }
          }
          if (tData.tournamentUuid) {
            try {
              const mRes = await MatchService.getByTournament(tData.tournamentUuid);
              setMatches(mRes || []);
            } catch (e) {
              console.error('Failed to load matches', e);
            }

            try {
              const fetchedCourts = await StreamConfigService.getByTournament(tData.tournamentUuid);
              setCourts(fetchedCourts || []);
            } catch (e) {
              console.error('Failed to load courts', e);
            }

            if (tData.tournamentType === 'LEAGUE' || tData.tournamentType === 'TEAM_EVENT' || tData.tournamentType === 'TEAM_LEAGUE') {
              try {
                const sRes = await DrawService.getStandings(tData.tournamentUuid);
                setStandings(sRes.data || sRes || []);
              } catch (e) {
                console.error('Failed to load standings', e);
              }
            }
          }
        }
      } catch (error) {
        console.error('Failed to load tournament data', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [tournamentId]);

  useEffect(() => {
    if (tournament?.tournamentUuid) {
      if (activeTab === 'draws' || activeTab === 'matches') {
        const interval = setInterval(() => {
          MatchService.getByTournament(tournament.tournamentUuid!)
            .then((mRes) => {
              if (mRes) setMatches(mRes);
            })
            .catch(() => { });
        }, 4000);
        return () => clearInterval(interval);
      } else if (activeTab === 'standings' && (tournament.tournamentType === 'LEAGUE' || tournament.tournamentType === 'TEAM_EVENT' || tournament.tournamentType === 'TEAM_LEAGUE')) {
        DrawService.getStandings(tournament.tournamentUuid)
          .then((sRes) => {
            if (sRes) setStandings(sRes.data || sRes || []);
          })
          .catch(() => { });

        const interval = setInterval(() => {
          DrawService.getStandings(tournament.tournamentUuid!)
            .then((sRes) => {
              if (sRes) setStandings(sRes.data || sRes || []);
            })
            .catch(() => { });
        }, 4000);
        return () => clearInterval(interval);
      }
    }
  }, [tournament?.tournamentUuid, activeTab]);

  useEffect(() => {
    const fetchMissingPlayerPhotos = async () => {
      const phonesToFetch: string[] = [];
      registrations.forEach((reg) => {
        reg.players?.forEach((p) => {
          if (p.phoneNumber && !playerPhotos[p.phoneNumber] && !p.photo && !p.photoUrl) {
            phonesToFetch.push(p.phoneNumber);
          }
        });
      });

      if (phonesToFetch.length === 0) return;

      const newPhotos: Record<string, string> = {};
      await Promise.all(
        phonesToFetch.map(async (phone) => {
          try {
            const res = await UserService.getUserByPhone(phone);
            if (res?.data?.photo) {
              newPhotos[phone] = UserService.getPhotoUrl(res.data.photo);
            }
          } catch {
            // ignore lookup errors
          }
        })
      );

      if (Object.keys(newPhotos).length > 0) {
        setPlayerPhotos((prev) => ({ ...prev, ...newPhotos }));
      }
    };

    if (registrations.length > 0) {
      fetchMissingPlayerPhotos();
    }
  }, [registrations]);

  const resolvePlayerPhoto = (p: RegistrationPlayer): string => {
    const direct =
      p.photo ||
      p.photoUrl ||
      p.avatar ||
      p.profilePic ||
      p.userPhoto ||
      (p as any).image ||
      (p as any).profileImage;

    if (direct) {
      if (direct.startsWith('http') || direct.startsWith('data:') || direct.startsWith('/')) {
        return direct;
      }
      return UserService.getPhotoUrl(direct);
    }

    if (p.phoneNumber && playerPhotos[p.phoneNumber]) {
      return playerPhotos[p.phoneNumber];
    }

    // High quality athlete avatar representation
    return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(p.playerName)}&backgroundColor=0ea5e9,10b981,8b5cf6,f59e0b`;
  };

  const handleApprove = async (regUuid: string) => {
    const currentApprovedCount = registrations.filter((r) => r.status === 'APPROVED').length;
    if (isOrganizerOrg && currentApprovedCount >= maxParticipantsLimit) {
      openQuotaPaywall(orgId, 'MAX_PARTICIPANTS', currentApprovedCount, 'Max Participants Per Category');
      return;
    }
    try {
      await RegistrationService.updateStatus(regUuid, 'APPROVED', Number(userId));
      setRegistrations((prev) =>
        prev.map((r) => (r.registrationUuid === regUuid || r.uuid === regUuid ? { ...r, status: 'APPROVED' } : r))
      );
    } catch (error) {
      console.error('Failed to approve registration', error);
    }
  };

  const handleReject = async (regUuid: string) => {
    try {
      await RegistrationService.updateStatus(regUuid, 'REJECTED', Number(userId));
      setRegistrations((prev) =>
        prev.map((r) => (r.registrationUuid === regUuid || r.uuid === regUuid ? { ...r, status: 'REJECTED' } : r))
      );
    } catch (error) {
      console.error('Failed to reject registration', error);
    }
  };

  const handlePaymentUpdate = async (regUuid: string, status: string) => {
    if (isOrganizerOrg && !hasPaymentVerification) {
      openFeaturePaywall(orgId, 'PAYMENT_VERIFICATION', 'Online Entry Fee & Payment Verification');
      return;
    }
    try {
      await RegistrationService.updatePaymentStatus(regUuid, status, Number(userId));
      setRegistrations((prev) =>
        prev.map((r) =>
          r.registrationUuid === regUuid || r.uuid === regUuid ? { ...r, paymentStatus: status } : r
        )
      );
    } catch (error) {
      console.error('Failed to update payment status', error);
    }
  };

  const handleDeleteRegistration = async (reg: Registration) => {
    const regUuid = reg.registrationUuid || reg.uuid;
    const teamName = resolveCleanTeamName(reg);

    const confirmed = await showConfirm(
      'Remove Participant',
      `Are you sure you want to remove "${teamName}"? This action cannot be undone.`,
      'Remove',
      'confirm-danger'
    );
    if (!confirmed) return;

    try {
      await RegistrationService.deleteRegistration(regUuid, Number(userId));
      setRegistrations((prev) =>
        prev.filter((r) => r.registrationUuid !== regUuid && r.uuid !== regUuid)
      );
    } catch (err: any) {
      console.error('Failed to delete registration', err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Cannot remove participant. They may already be assigned to active match fixtures.';
      await showAlert('Cannot Remove Participant', msg, 'alert-error');
    }
  };

  const handleGenerateDraw = async () => {
    if (isOrganizerOrg && !hasAutoScheduling) {
      setShowDrawModal(false);
      openFeaturePaywall(orgId, 'BASIC_AUTO_SCHEDULING', 'Automated Draw Generation & Scheduling');
      return;
    }
    try {
      setIsGeneratingDraw(true);
      if (!tournament?.tournamentUuid) throw new Error('Missing tournament UUID');

      if (tournament.tournamentType === 'KNOCKOUT' || !tournament.tournamentType) {
        const approved = approvedRegistrations;
        const totalTeams = approved.length;
        const drawSize = Math.max(4, Math.pow(2, Math.ceil(Math.log2(totalTeams || 4))));
        const totalPairings = drawSize / 2;
        const totalByes = Math.max(0, drawSize - totalTeams);

        // Shuffle teams
        const shuffled = [...approved].sort(() => Math.random() - 0.5);
        let teamIdx = 0;

        // Choose totalByes distinct matches to receive exactly 1 BYE
        const matchIndices = Array.from({ length: totalPairings }, (_, i) => i).sort(() => Math.random() - 0.5);
        const byeMatchIndices = new Set(matchIndices.slice(0, totalByes));

        const pairings = Array.from({ length: totalPairings }, (_, i) => {
          if (byeMatchIndices.has(i)) {
            const team = shuffled[teamIdx++];
            return {
              slotIndex: i + 1,
              teamAUuid: team ? team.registrationUuid || team.uuid : null,
              teamBUuid: null,
              isTeamABye: false,
              isTeamBBye: true,
            };
          } else {
            const teamA = shuffled[teamIdx++];
            const teamB = shuffled[teamIdx++];
            return {
              slotIndex: i + 1,
              teamAUuid: teamA ? teamA.registrationUuid || teamA.uuid : null,
              teamBUuid: teamB ? teamB.registrationUuid || teamB.uuid : null,
              isTeamABye: false,
              isTeamBBye: false,
            };
          }
        });

        await DrawService.generateManualDraw(tournament.tournamentUuid, {
          drawType: 'KNOCKOUT',
          drawSize: drawSize,
          totalByes: totalByes,
          pairings: pairings,
        });
      } else {
        await DrawService.generateDraw(tournament.tournamentUuid, tournament?.tournamentType || 'KNOCKOUT');
      }

      const mRes = await MatchService.getByTournament(tournament.tournamentUuid);
      setMatches(mRes || []);
      setActiveTab('draws');
    } catch (error) {
      console.error('Failed to generate draw', error);
      await showAlert('Draw Generation Failed', 'Failed to generate draw. Please check your setup and try again.');
    } finally {
      setIsGeneratingDraw(false);
      setShowDrawModal(false);
    }
  };

  const handleDeleteDraw = async () => {
    if (!tournament?.tournamentUuid) return;
    const ok = await showConfirm(
      'Delete Draw',
      'Are you sure you want to delete this draw? This action cannot be undone.',
      'Yes, Delete'
    );
    if (!ok) return;
    try {
      await DrawService.deleteDraw(tournament.tournamentUuid);
      setMatches([]);
    } catch (error) {
      console.error('Failed to delete draw', error);
      await showAlert('Delete Failed', 'Failed to delete draw. Please try again.');
    }
  };

  const handleGeneratePlayoffs = async () => {
    if (!tournament?.tournamentUuid) return;
    try {
      setIsGeneratingPlayoffs(true);
      await DrawService.generateLeaguePlayoffs(tournament.tournamentUuid);
      const mRes = await MatchService.getByTournament(tournament.tournamentUuid);
      setMatches(mRes || []);
    } catch (error: any) {
      console.error('Failed to generate playoffs', error);
      const errorMsg = error?.data || error?.message || error?.response?.data || 'Failed to generate playoffs. Please try again.';
      await showAlert('Playoffs Generation Failed', typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg));
    } finally {
      setIsGeneratingPlayoffs(false);
    }
  };

  const handleManualDraw = () => {
    setShowDrawModal(false);
    setIsManualBuilderActive(true);
  };

  const handleLeagueDraw = () => {
    setShowDrawModal(false);
    setIsLeagueBuilderActive(true);
  };

  const handleShare = () => {
    const publicUrl = `${window.location.origin}/tournaments/${tournament?.tournamentUuid || tournamentId}`;
    if (navigator.share) {
      navigator.share({ title: tournament?.name, url: publicUrl }).catch(() => { });
    } else {
      navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const handleToggleRegistration = async () => {
    if (!tournament?.tournamentUuid) return;
    const isClosed = tournament.status === 'REGISTRATION_CLOSED';
    const newStatus = isClosed ? 'ACTIVE' : 'REGISTRATION_CLOSED';

    const ok = await showConfirm(
      isClosed ? 'Reopen Registration' : 'Close Registration',
      isClosed
        ? 'Reopen registrations for this tournament? Users will be able to register again.'
        : 'Close registrations for this tournament? Users will no longer be able to register on the home and public pages.',
      isClosed ? 'Yes, Reopen' : 'Yes, Close',
      isClosed ? 'confirm-info' : 'confirm-danger'
    );
    if (!ok) return;

    try {
      setIsUpdatingStatus(true);
      await TournamentService.updateStatus(tournament.tournamentUuid, newStatus);
      setTournament((prev) => (prev ? { ...prev, status: newStatus } : prev));
    } catch (err) {
      console.error('Failed to update tournament registration status', err);
      await showAlert('Update Failed', 'Failed to update registration status. Please try again.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Metrics computation
  const validRegistrations = useMemo(
    () => registrations.filter((r) => r.status?.toUpperCase() !== 'REJECTED'),
    [registrations]
  );
  const approvedRegistrations = useMemo(
    () => registrations.filter((r) => r.status === 'APPROVED'),
    [registrations]
  );
  const approvedAndPaidTeams = useMemo(
    () => registrations.filter((r) => r.status === 'APPROVED' && r.paymentStatus === 'PAID'),
    [registrations]
  );
  const pendingRegistrations = useMemo(
    () => registrations.filter((r) => r.status === 'PENDING'),
    [registrations]
  );
  const paidRegistrations = useMemo(
    () => registrations.filter((r) => r.paymentStatus === 'PAID'),
    [registrations]
  );
  const totalRevenue = useMemo(() => {
    const fee = tournament?.registrationFees || 0;
    return paidRegistrations.length * fee;
  }, [tournament, paidRegistrations]);

  const liveMatches = useMemo(() => matches.filter((m) => m.status === 'LIVE'), [matches]);
  const completedMatches = useMemo(() => matches.filter((m) => m.status === 'COMPLETED'), [matches]);

  // Derive accurate round labels & order for Live Match Center (backend roundName/roundNumber OR bracket nextMatchUuid tree)
  const liveMatchRoundInfoMap = useMemo(() => {
    const infoMap = new Map<string, { key: string; label: string; order: number }>();
    const byUuid = new Map<string, Match>();
    const childrenMap = new Map<string, Match[]>();

    matches.forEach((m) => {
      byUuid.set(m.uuid, m);
    });
    matches.forEach((m) => {
      if (m.nextMatchUuid && byUuid.has(m.nextMatchUuid)) {
        if (!childrenMap.has(m.nextMatchUuid)) childrenMap.set(m.nextMatchUuid, []);
        childrenMap.get(m.nextMatchUuid)!.push(m);
      }
    });

    const depthFromRoot = new Map<string, number>();
    const treeMaxDepth = new Map<string, number>();

    const roots = matches.filter((m) => !m.nextMatchUuid || !byUuid.has(m.nextMatchUuid));
    roots.forEach((root) => {
      const visited: Array<{ uuid: string; depth: number }> = [];
      const queue: Array<{ uuid: string; depth: number }> = [{ uuid: root.uuid, depth: 0 }];
      const seen = new Set<string>([root.uuid]);
      let maxD = 0;

      while (queue.length > 0) {
        const curr = queue.shift()!;
        visited.push(curr);
        if (curr.depth > maxD) maxD = curr.depth;
        const kids = childrenMap.get(curr.uuid) || [];
        kids.forEach((k) => {
          if (!seen.has(k.uuid)) {
            seen.add(k.uuid);
            queue.push({ uuid: k.uuid, depth: curr.depth + 1 });
          }
        });
      }

      visited.forEach(({ uuid, depth }) => {
        depthFromRoot.set(uuid, depth);
        treeMaxDepth.set(uuid, maxD);
      });
    });

    const getNameOrder = (label: string, roundNum?: number | null): number => {
      if (typeof roundNum === 'number' && !isNaN(roundNum) && roundNum > 0) return roundNum;
      const l = label.toLowerCase();
      if (l.includes('round of 64')) return 1;
      if (l.includes('round of 32')) return 2;
      if (l.includes('round of 16') || l.includes('pre-quarter')) return 3;
      const rMatch = l.match(/round\s*(\d+)/);
      if (rMatch) return parseInt(rMatch[1], 10);
      if (l.includes('pool') || l.includes('group') || l.includes('league')) return 10;
      if (l.includes('quarter')) return 90;
      if (l.includes('semi')) return 95;
      if (l.includes('3rd') || l.includes('third') || l.includes('bronze')) return 98;
      if (l.includes('final')) return 100;
      return 50;
    };

    matches.forEach((m) => {
      if (m.roundName && m.roundName.trim()) {
        const label = m.roundName.trim();
        infoMap.set(m.uuid, { key: label.toLowerCase(), label, order: getNameOrder(label, m.roundNumber) });
        return;
      }
      if (typeof m.roundNumber === 'number' && !isNaN(m.roundNumber) && m.roundNumber > 0) {
        const label = `Round ${m.roundNumber}`;
        infoMap.set(m.uuid, { key: label.toLowerCase(), label, order: m.roundNumber });
        return;
      }
      const d = depthFromRoot.get(m.uuid);
      const maxD = treeMaxDepth.get(m.uuid) ?? 0;
      if (d !== undefined && maxD >= 1) {
        const roundIdx = maxD - d + 1;
        let label = `Round ${roundIdx}`;
        if (d === 0) label = 'Final';
        else if (d === 1) label = 'Semifinals';
        else if (d === 2) label = 'Quarterfinals';
        infoMap.set(m.uuid, { key: label.toLowerCase(), label, order: roundIdx });
        return;
      }
      if (m.poolName && m.poolName.trim()) {
        const label = `${m.poolName.trim()} Stage`;
        infoMap.set(m.uuid, { key: label.toLowerCase(), label, order: 0 });
        return;
      }
      infoMap.set(m.uuid, { key: 'round 1', label: 'Round 1', order: 1 });
    });

    return infoMap;
  }, [matches]);

  const liveAvailableRounds = useMemo(() => {
    const scheduled = matches.filter((m) => m.teamARegistrationUuid != null || m.teamBRegistrationUuid != null);
    const map = new Map<string, { key: string; label: string; order: number; count: number }>();
    scheduled.forEach((m) => {
      const info = liveMatchRoundInfoMap.get(m.uuid) || { key: 'round 1', label: 'Round 1', order: 1 };
      if (!map.has(info.key)) {
        map.set(info.key, { ...info, count: 0 });
      }
      map.get(info.key)!.count += 1;
    });
    return Array.from(map.values()).sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.label.localeCompare(b.label);
    });
  }, [matches, liveMatchRoundInfoMap]);

  const filteredRegistrations = useMemo(() => {
    return registrations.filter((reg) => {
      if (
        registrationSearch &&
        !reg.teamName?.toLowerCase().includes(registrationSearch.toLowerCase()) &&
        !reg.players?.some((p) => p.playerName.toLowerCase().includes(registrationSearch.toLowerCase()))
      ) {
        return false;
      }
      if (approvalFilter !== 'ALL' && reg.status !== approvalFilter) return false;
      if (paymentFilter !== 'ALL' && reg.paymentStatus !== paymentFilter) return false;
      if (registrationCategoryFilter !== 'ALL') {
        const cat = resolveRegistrationCategory(reg);
        if (cat !== registrationCategoryFilter) return false;
      }
      return true;
    });
  }, [registrations, registrationSearch, approvalFilter, paymentFilter, registrationCategoryFilter, tournament?.category]);

  const filteredTeams = useMemo(() => {
    return approvedAndPaidTeams.filter((reg) => {
      if (
        teamSearch &&
        !reg.teamName?.toLowerCase().includes(teamSearch.toLowerCase()) &&
        !reg.players?.some((p) => p.playerName.toLowerCase().includes(teamSearch.toLowerCase()))
      ) {
        return false;
      }
      if (teamCategoryFilter !== 'ALL') {
        const cat = resolveRegistrationCategory(reg);
        if (cat !== teamCategoryFilter) return false;
      }
      return true;
    });
  }, [approvedAndPaidTeams, teamSearch, teamCategoryFilter, tournament?.category]);

  const academyTargetConfig = useMemo(() => {
    if (!tournament?.description) return null;
    const match = tournament.description.match(/\[ACADEMY_INTERNAL_CONFIG:(.*?)\]/);
    if (!match) return null;
    try {
      return JSON.parse(match[1]);
    } catch {
      return null;
    }
  }, [tournament?.description]);

  const availableCategories = useMemo(() => {
    if (!tournament?.category) return ['Open Category'];
    return tournament.category.split(',').map((c) => c.trim()).filter(Boolean);
  }, [tournament?.category]);

  const manualModalCategories = useMemo(() => {
    if (!tournament?.category) return [{ id: 1, categoryId: 1, name: 'Open Category', categoryName: 'Open Category' }];
    return tournament.category
      .split(',')
      .map((c, idx) => ({ id: idx + 1, categoryId: idx + 1, name: c.trim(), categoryName: c.trim() }))
      .filter((c) => Boolean(c.name));
  }, [tournament?.category]);

  if (isLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-background text-foreground">
        <Loader2 className="w-10 h-10 text-primary animate-spin mb-4" />
        <p className="text-xs font-black tracking-widest uppercase text-foreground/50">Loading Tournament Control Center</p>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background text-foreground p-6 text-center">
        <Trophy className="w-12 h-12 text-foreground/30 mb-3" />
        <h2 className="text-xl font-bold mb-2">Tournament Not Found</h2>
        <p className="text-xs text-foreground/50 mb-6">The tournament record could not be loaded.</p>
        <Link
          href={`/org/${orgId}/tournaments`}
          className="px-5 py-2.5 bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider rounded-xl"
        >
          Back to Tournaments
        </Link>
      </div>
    );
  }

  const isTeamEvent = tournament.tournamentType === 'TEAM_EVENT';

  const navTabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'registrations', label: 'Registrations', icon: Users, badge: validRegistrations.length },
    { id: 'teams', label: 'Teams', icon: ShieldCheck, badge: approvedAndPaidTeams.length },
    { id: 'draws', label: 'Draws & Brackets', icon: Swords, badge: matches.length > 0 ? matches.length : undefined },
    ...(tournament?.tournamentType === 'LEAGUE' || tournament?.tournamentType === 'TEAM_EVENT' || tournament?.tournamentType === 'TEAM_LEAGUE' ? [{ id: 'standings', label: 'Standings', icon: Trophy }] : []),
    { id: 'livestream', label: 'Live Stream', icon: Radio },
    { id: 'match setup', label: 'Match Setup', icon: Sliders },
    { id: 'matches', label: 'Matches', icon: Play, badge: liveMatches.length > 0 ? 'LIVE' : undefined },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 selection:bg-primary selection:text-black">
      {/* ── TOP HERO BANNER ────────────────────────────────────────────── */}
      <div className="relative border-b overflow-hidden safe-header" style={{ borderColor: 'var(--athlon-border)' }}>
        {/* Ambient Gradient Glows */}
        <div className="absolute top-0 right-10 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2" />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl pointer-events-none translate-y-1/2" />

        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-1 sm:pt-6 pb-0 relative z-10">
          {/* Top Navigation & Action Row - Desktop Only (Mobile has Share below with badges) */}
          <div className="hidden sm:flex items-center justify-between gap-2 mb-4">
            <Link
              href={`/org/${orgId}/tournaments`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-foreground/70 hover:text-primary transition-all py-1.5 px-3 rounded-lg border border-border/70 bg-surface/70 hover:bg-surface backdrop-blur-md shrink-0 shadow-2xs active:scale-95"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Tournaments</span>
            </Link>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleShare}
                title="Share Public Link"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/70 bg-surface/70 hover:bg-surface backdrop-blur-md text-xs font-semibold text-foreground/80 hover:text-foreground transition-all shadow-2xs active:scale-95"
              >
                <Share2 className="w-3.5 h-3.5 text-primary" />
                <span>{copied ? 'Link Copied!' : 'Share Public Link'}</span>
              </button>

              <Link
                href={`/tournaments/${tournament.tournamentUuid || tournamentId}`}
                target="_blank"
                title="View Public Page"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary/30 bg-primary/10 hover:bg-primary/20 backdrop-blur-md text-xs font-semibold text-primary transition-all shadow-2xs active:scale-95"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>View Public Page</span>
              </Link>
            </div>
          </div>

          {/* Tournament Title & Status Header */}
          {(() => {
            const sDate = tournament.startDate ? new Date(tournament.startDate) : null;
            const eDate = tournament.endDate ? new Date(tournament.endDate) : null;
            const isSameDay =
              sDate &&
              eDate &&
              sDate.getFullYear() === eDate.getFullYear() &&
              sDate.getMonth() === eDate.getMonth() &&
              sDate.getDate() === eDate.getDate();
            const formattedDateRange = sDate
              ? isSameDay || !eDate
                ? sDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
                : `${sDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${eDate.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
              : 'Date TBA';

            const fullVenue = [tournament.location, tournament.city, tournament.district, tournament.state]
              .filter(Boolean)
              .join(', ');

            const formatLabel = isTeamEvent
              ? 'Team League'
              : tournament.tournamentType === 'LEAGUE'
              ? 'League'
              : 'Knockout';

            return (
              <div className="pt-1 pb-4 sm:pb-5 space-y-3">
                {/* Top Eyebrow Row: Sport · Format · Status + Mobile Share */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[10.5px] font-black uppercase tracking-widest">
                    <span className="text-primary inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {tournament.sport || 'Sports'}
                    </span>
                    <span className="text-foreground/25">·</span>
                    <span className="text-foreground/60">{formatLabel}</span>

                    {tournament.visibility === 'PRIVATE' && (
                      <>
                        <span className="text-foreground/25">·</span>
                        <span className="text-amber-600 dark:text-amber-400">Internal</span>
                      </>
                    )}

                    {liveMatches.length > 0 && (
                      <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500/12 text-red-600 dark:text-red-400 text-[9.5px] font-black tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                        {liveMatches.length} Live
                      </span>
                    )}
                  </div>

                  {/* Sleek Mobile Share Button */}
                  <button
                    onClick={handleShare}
                    title="Share Public Link"
                    className="sm:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider text-foreground/80 active:scale-95 transition-all shrink-0"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <Share2 className="w-3 h-3 text-primary" />
                    <span>{copied ? 'Copied' : 'Share'}</span>
                  </button>
                </div>

                {/* Title + Desktop Actions */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
                  <div className="space-y-2 min-w-0">
                    <h1 className="text-lg sm:text-2xl font-black text-foreground tracking-tight leading-snug">
                      {tournament.name}
                    </h1>

                    {/* Clean Inline Metadata Strip (No Heavy Boxes) */}
                    <div className="flex items-center flex-wrap gap-x-3.5 gap-y-1.5 text-xs font-semibold text-foreground/70">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{formattedDateRange}</span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 text-foreground font-bold">
                        <Ticket className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>{tournament.registrationFees ? `₹${tournament.registrationFees}` : 'Free Entry'}</span>
                      </span>

                      {tournament.status === 'COMPLETED' || tournament.status === 'FINISHED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/12 text-primary text-[9.5px] font-black uppercase tracking-wider">
                          <Trophy className="w-2.5 h-2.5" /> Completed
                        </span>
                      ) : tournament.status === 'REGISTRATION_CLOSED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[9.5px] font-black uppercase tracking-wider">
                          <Lock className="w-2.5 h-2.5" /> Reg. Closed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[9.5px] font-black uppercase tracking-wider">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Reg. Open
                        </span>
                      )}

                      {fullVenue && (
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="leading-snug">{fullVenue}</span>
                        </span>
                      )}

                      {academyTargetConfig?.centreName && (
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{academyTargetConfig.centreName}</span>
                        </span>
                      )}

                      {academyTargetConfig?.targetBatchNames && academyTargetConfig.targetBatchNames.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400">
                          <Users className="w-3.5 h-3.5 shrink-0" />
                          <span>{academyTargetConfig.targetBatchNames.join(', ')}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Crisp Modern Action Buttons Row (Unified Mobile + Desktop) */}
                  <div className="flex items-center gap-2.5 w-full lg:w-auto pt-1 lg:pt-0 shrink-0">
                    <button
                      onClick={handleToggleRegistration}
                      disabled={isUpdatingStatus}
                      className="flex-1 lg:flex-initial h-10 flex items-center justify-center gap-2 px-4 rounded-xl border font-bold text-xs tracking-wide text-foreground hover:border-primary/40 transition-all active:scale-[0.98] whitespace-nowrap cursor-pointer shadow-xs"
                      style={{
                        backgroundColor: 'var(--athlon-card)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      {tournament.status === 'REGISTRATION_CLOSED' ? (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>Reopen Reg.</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                          <span>Close Reg.</span>
                        </>
                      )}
                    </button>

                    {tournament.status === 'REGISTRATION_CLOSED' && matches.length === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('draws');
                          setShowDrawModal(true);
                        }}
                        disabled={isGeneratingDraw}
                        className="flex-1 lg:flex-initial h-10 flex items-center justify-center gap-2 px-4 rounded-xl bg-primary text-primary-foreground font-extrabold text-xs tracking-wide shadow-sm shadow-primary/25 hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                      >
                        <Swords className="w-3.5 h-3.5 stroke-[2.25] shrink-0" />
                        <span>Generate Draw</span>
                      </button>
                    )}

                    {matches.length > 0 && (
                      <button
                        onClick={() => setActiveTab('match setup')}
                        className="flex-1 lg:flex-initial h-10 flex items-center justify-center gap-2 px-4 rounded-xl bg-primary text-primary-foreground font-extrabold text-xs tracking-wide shadow-sm shadow-primary/25 hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5 shrink-0" />
                        <span>Match Setup</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Navigation Tabs Bar - Refined tabs */}
          <div
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto py-1.5 sm:py-1 border-t scrollbar-none"
            style={{ borderColor: 'var(--athlon-border-subtle)' }}
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-1.5 sm:py-3 text-[11px] sm:text-sm font-bold uppercase tracking-wider transition-all shrink-0 rounded-lg sm:rounded-none sm:border-b-2 sm:-mb-px ${isSelected
                    ? 'bg-primary/15 text-primary border border-primary/30 sm:bg-transparent sm:border-primary sm:border-b-2 sm:rounded-none'
                    : 'text-foreground/60 border border-transparent hover:text-foreground sm:bg-transparent sm:border-transparent sm:hover:border-white/20'
                    }`}
                >
                  <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`text-[9px] sm:text-[10px] font-bold px-1.5 py-0.2 rounded-full ${tab.badge === 'LIVE'
                        ? 'bg-red-500 text-white animate-pulse'
                        : isSelected
                          ? 'bg-primary/20 text-primary'
                          : 'bg-foreground/10 text-foreground/60'
                        }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── MAIN TAB CONTENT ─────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-8">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Tournament Podium when finished */}
            <TournamentWinnersPodium
              matches={matches}
              registrations={registrations}
              tournamentName={tournament.name}
              tournamentStatus={tournament.status}
            />

            {/* 4-Bento Metric Cards - REFINED COMPACT & BALANCED MOBILE VIEW */}
            <div className="block lg:hidden">
              <div className="grid grid-cols-2 gap-2">
                {/* 1. Registrations Card */}
                <div
                  onClick={() => setActiveTab('registrations')}
                  className="p-3 rounded-xl border shadow-2xs flex flex-col justify-between gap-2 active:scale-[0.98] transition-all cursor-pointer relative overflow-hidden bg-card/60 border-border/70 backdrop-blur-xs"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-6 h-6 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                      <Users className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                      Registrations
                    </span>
                  </div>

                  <div>
                    <div className="text-lg sm:text-xl font-bold text-foreground font-mono leading-none">
                      {validRegistrations.length}
                    </div>
                    <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                      <span className="text-[8.5px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-emerald-500" />
                        {approvedRegistrations.length} Approved
                      </span>
                      <span className="text-[8.5px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20 flex items-center gap-1">
                        <span className="w-1 h-1 rounded-full bg-amber-500" />
                        {pendingRegistrations.length} Pending
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Revenue Collected Card */}
                <div
                  className="p-3 rounded-xl border shadow-2xs flex flex-col justify-between gap-2 relative overflow-hidden bg-card/60 border-border/70 backdrop-blur-xs"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-6 h-6 rounded-md bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 dark:text-emerald-400">
                      <IndianRupee className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                      Revenue
                    </span>
                  </div>

                  <div>
                    <div className="text-lg sm:text-xl font-bold text-emerald-500 dark:text-emerald-400 font-mono leading-none">
                      ₹{totalRevenue}
                    </div>
                    <div className="mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[8.5px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        {paidRegistrations.length}/{validRegistrations.length} Paid
                      </span>
                    </div>
                  </div>
                </div>

                {/* 3. Matches Fixture Card */}
                <div
                  onClick={() => setActiveTab('matches')}
                  className="p-3 rounded-xl border shadow-2xs flex flex-col justify-between gap-2 active:scale-[0.98] transition-all cursor-pointer relative overflow-hidden bg-card/60 border-border/70 backdrop-blur-xs"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-6 h-6 rounded-md bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 dark:text-blue-400">
                      <Trophy className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                      Fixtures
                    </span>
                  </div>

                  <div>
                    <div className="text-lg sm:text-xl font-bold text-foreground font-mono leading-none flex items-center gap-1.5">
                      <span>{matches.length}</span>
                      {liveMatches.length > 0 && (
                        <span className="flex items-center gap-1 text-[8px] font-bold px-1.5 py-0.2 rounded-full bg-red-500 text-white animate-pulse">
                          <span className="w-1 h-1 rounded-full bg-white animate-ping" />
                          {liveMatches.length} LIVE
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[8.5px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-500 dark:text-blue-400 border border-blue-500/20">
                        <span className="w-1 h-1 rounded-full bg-blue-500" />
                        {completedMatches.length} Completed
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4. Court & Live Stream Card */}
                <div
                  onClick={() => setActiveTab('livestream')}
                  className="p-3 rounded-xl border shadow-2xs flex flex-col justify-between gap-2 active:scale-[0.98] transition-all cursor-pointer relative overflow-hidden bg-card/60 border-border/70 backdrop-blur-xs"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="w-6 h-6 rounded-md bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 dark:text-purple-400">
                      <Tv className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">
                      Streams
                    </span>
                  </div>

                  <div>
                    <div className="text-lg sm:text-xl font-bold text-foreground font-mono leading-none">
                      {courts.length} <span className="text-[11px] font-semibold text-muted-foreground font-sans">Courts</span>
                    </div>
                    <div className="mt-1.5">
                      <span className="inline-flex items-center gap-1 text-[8.5px] font-semibold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-500 dark:text-purple-400 border border-purple-500/20">
                        <span className="w-1 h-1 rounded-full bg-purple-500" />
                        {courts.filter((c) => c.streamKey).length} Ready
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 4-Bento Metric Cards - DESKTOP VIEW */}
            <div className="hidden lg:grid grid-cols-4 gap-4">
              {/* Registrations */}
              <div
                onClick={() => setActiveTab('registrations')}
                className="p-5 rounded-2xl border shadow-md flex flex-col justify-between gap-3 cursor-pointer hover:border-primary/50 transition-all group"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-foreground/50">
                    Registrations
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-foreground">{validRegistrations.length}</div>
                  <div className="text-[11px] font-medium text-foreground/50 mt-1 flex items-center gap-2">
                    <span className="text-emerald-400 font-bold">{approvedRegistrations.length} Approved</span>
                    <span>·</span>
                    <span className="text-amber-400 font-bold">{pendingRegistrations.length} Pending</span>
                  </div>
                </div>
              </div>

              {/* Revenue */}
              <div
                className="p-5 rounded-2xl border shadow-md flex flex-col justify-between gap-3"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-foreground/50">
                    Revenue Collected
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <IndianRupee className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-400">₹{totalRevenue}</div>
                  <div className="text-[11px] font-medium text-foreground/50 mt-1">
                    {paidRegistrations.length} of {validRegistrations.length} teams paid
                  </div>
                </div>
              </div>

              {/* Total Matches */}
              <div
                onClick={() => setActiveTab('matches')}
                className="p-5 rounded-2xl border shadow-md flex flex-col justify-between gap-3 cursor-pointer hover:border-primary/50 transition-all group"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-foreground/50">
                    Matches Fixture
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                    <Trophy className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-foreground">{matches.length}</div>
                  <div className="text-[11px] font-medium text-foreground/50 mt-1 flex items-center gap-2">
                    <span className="text-emerald-400 font-bold">{completedMatches.length} Completed</span>
                    {liveMatches.length > 0 && (
                      <>
                        <span>·</span>
                        <span className="text-red-400 font-bold animate-pulse">{liveMatches.length} Live</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Courts & Live Stream */}
              <div
                onClick={() => setActiveTab('livestream')}
                className="p-5 rounded-2xl border shadow-md flex flex-col justify-between gap-3 cursor-pointer hover:border-primary/50 transition-all group"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-foreground/50">
                    Court & Live Stream
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                    <Tv className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-foreground">
                    {courts.length} <span className="text-sm font-bold text-foreground/50">Courts</span>
                  </div>
                  <div className="text-[11px] font-medium text-foreground/50 mt-1">
                    {courts.filter((c) => c.streamKey).length} Stream Channels Ready
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions & Overview Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Tournament Summary Card */}
              {/* Competition Summary Card - STYLISH MODERN DESIGN */}
              <div
                className="lg:col-span-2 p-4 sm:p-5 rounded-2xl border shadow-sm space-y-3.5 relative overflow-hidden"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                {/* Header with Live Badge */}
                <div className="flex items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs font-black uppercase tracking-wider text-foreground truncate">
                        Summary
                      </h2>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 shrink-0">
                    {tournament.sport || 'Sports'} • {tournament.tournamentType || 'Tournament'}
                  </span>
                </div>

                {/* 4-Item Bento Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* 1. Dates & Schedule */}
                  <div
                    className="p-3 rounded-xl border flex items-start gap-3 transition-all hover:border-primary/40 group"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/50 block">
                        Dates & Schedule
                      </span>
                      <p className="text-xs font-black text-foreground mt-0.5 font-mono truncate">
                        {new Date(tournament.startDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                        {new Date(tournament.startDate).toDateString() !== new Date(tournament.endDate).toDateString() && (
                          <span> - {new Date(tournament.endDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        )}
                      </p>
                      {tournament.registrationClosingDate && (
                        <div className="inline-flex items-center gap-1 text-[9.5px] font-bold text-red-500 dark:text-red-400 bg-red-500/10 px-2 py-0.5 rounded-md mt-1.5 border border-red-500/20">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span className="truncate">Closes: {new Date(tournament.registrationClosingDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 2. Venue Location */}
                  <div
                    className="p-3 rounded-xl border flex items-start gap-3 transition-all hover:border-amber-500/40 group"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0 group-hover:scale-105 transition-transform">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/50 block">
                        Venue Location
                      </span>
                      <p className="text-xs font-black text-foreground mt-0.5">
                        {tournament.location || 'Location TBA'}
                      </p>
                      {(tournament.city || tournament.district || tournament.state) && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {tournament.city && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-primary/10 text-primary border border-primary/20">
                              City: {tournament.city}
                            </span>
                          )}
                          {tournament.district && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-foreground/5 text-foreground/70 border border-foreground/10">
                              District: {tournament.district}
                            </span>
                          )}
                          {tournament.state && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              State: {tournament.state}
                            </span>
                          )}
                        </div>
                      )}
                      {tournament.mapLink && (
                        <a
                          href={tournament.mapLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[9.5px] font-black text-primary bg-primary/10 hover:bg-primary/20 px-2 py-0.5 rounded-md mt-2 transition-colors border border-primary/20"
                        >
                          <span>Open Google Maps</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* 3. Format & Category */}
                  <div
                    className="p-3 rounded-xl border flex items-start gap-3 transition-all hover:border-purple-500/40 group"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 dark:text-purple-400 shrink-0 group-hover:scale-105 transition-transform">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/50 block">
                        Format & Category
                      </span>
                      <p className="text-xs font-black text-foreground mt-0.5 truncate">
                        {tournament.matchFormat || tournament.tournamentType}
                      </p>
                      <div className="inline-flex items-center gap-1 text-[9.5px] font-bold text-foreground/70 bg-foreground/5 px-2 py-0.5 rounded-md mt-1.5 border border-foreground/10">
                        <Tag className="w-2.5 h-2.5 text-purple-400" />
                        <span className="truncate">Category: {tournament.category || 'Open'}</span>
                      </div>
                    </div>
                  </div>

                  {/* 4. Organizer Contact */}
                  <div
                    className="p-3 rounded-xl border flex items-start gap-3 transition-all hover:border-emerald-500/40 group"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 dark:text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[9.5px] font-black uppercase tracking-wider text-foreground/50 block">
                        Organizer Contact
                      </span>
                      <p className="text-xs font-black text-foreground mt-0.5 font-mono truncate">
                        {tournament.contactPhone || 'No contact provided'}
                      </p>
                      {tournament.contactPhone && (
                        <a
                          href={`tel:${tournament.contactPhone}`}
                          className="inline-flex items-center gap-1 text-[9.5px] font-black text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-0.5 rounded-md mt-1.5 transition-colors border border-emerald-500/20"
                        >
                          <Phone className="w-2.5 h-2.5" />
                          <span>Call Organizer</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* Optional Rules & Description */}
                {tournament.description && (
                  <div className="pt-2 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                    <div className="flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                      <FileText className="w-3 h-3 text-primary" />
                      <span>Tournament Rules & Description</span>
                    </div>
                    <p className="text-xs text-foreground/75 leading-relaxed whitespace-pre-wrap pl-4 border-l-2 border-primary/30">
                      {tournament.description}
                    </p>
                  </div>
                )}
              </div>

              {/* Fast Operations Checklist */}
              <div
                className="p-6 rounded-2xl border shadow-md space-y-4 flex flex-col justify-between"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="space-y-3">
                  <h2 className="text-xs font-black uppercase tracking-widest text-foreground/50 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-primary" />
                    Control Actions
                  </h2>

                  <div className="space-y-2">
                    <Link
                      href={`/home/tournaments/${tournament.tournamentUuid || tournamentId}/register`}
                      className="w-full flex items-center justify-between p-3 rounded-xl border text-left hover:border-primary/50 transition-all text-xs font-bold group"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        <UserPlus className="w-4 h-4 text-primary" />
                        <span>{isTeamEvent ? 'Register a New Team' : 'Register a Player / Team'}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-foreground/40 group-hover:translate-x-0.5 transition-transform" />
                    </Link>

                    <button
                      onClick={() => setActiveTab('registrations')}
                      className="w-full flex items-center justify-between p-3 rounded-xl border text-left hover:border-primary/50 transition-all text-xs font-bold"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-primary" />
                        <span>Review Registrations ({pendingRegistrations.length} Pending)</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-foreground/40" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('draws');
                        if (matches.length === 0) setShowDrawModal(true);
                      }}
                      className="w-full flex items-center justify-between p-3 rounded-xl border text-left hover:border-primary/50 transition-all text-xs font-bold"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        <Swords className="w-4 h-4 text-primary" />
                        <span>{matches.length === 0 ? 'Generate Bracket Draw' : 'View Fixture Brackets'}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-foreground/40" />
                    </button>

                    <button
                      onClick={() => setActiveTab('match setup')}
                      className="w-full flex items-center justify-between p-3 rounded-xl border text-left hover:border-primary/50 transition-all text-xs font-bold"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        <Sliders className="w-4 h-4 text-primary" />
                        <span>Configure Match & Scoring Rules</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-foreground/40" />
                    </button>

                    <button
                      onClick={() => setActiveTab('livestream')}
                      className="w-full flex items-center justify-between p-3 rounded-xl border text-left hover:border-primary/50 transition-all text-xs font-bold"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <div className="flex items-center gap-2.5">
                        <Radio className="w-4 h-4 text-primary" />
                        <span>Setup OBS / Stream RTMP Keys</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-foreground/40" />
                    </button>
                  </div>
                </div>

                <div
                  className="p-4 rounded-xl border mt-4 text-xs space-y-2"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                >
                  <span className="font-extrabold text-foreground block">Need Public Tournament URL?</span>
                  <p className="text-[11px] text-foreground/60 leading-relaxed">
                    Share the registration link with your players so they can register their teams directly.
                  </p>
                  <button
                    onClick={handleShare}
                    className="w-full py-2 bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider rounded-lg hover:opacity-90 transition-opacity"
                  >
                    {copied ? 'Link Copied!' : 'Copy Shareable Link'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REGISTRATIONS TAB */}
        {activeTab === 'registrations' && (
          <div className="space-y-5">
            {/* Header - Refined typography & compact actions on mobile */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-xl font-bold sm:font-black text-foreground tracking-tight">Team & Player Registrations</h3>
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] sm:text-xs font-bold">
                    {validRegistrations.length} Total
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-foreground/50 font-medium mt-0.5">
                  Review player entries, approve players, and confirm fee payments.
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
                {/* Single unified Manual Participant Add Button */}
                <button
                  type="button"
                  onClick={() => {
                    setEditingRegistration(null);
                    setManualParticipantMode('INDIVIDUAL');
                    setIsManualParticipantModalOpen(true);
                  }}
                  className="h-8 sm:h-auto flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl bg-primary text-primary-foreground font-bold sm:font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-sm shadow-primary/20 hover:scale-105 active:scale-95 transition-all"
                  title="Manually add a player or team participant"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Participant</span>
                </button>

                {tournament.registrationMode !== 'ORGANIZER_MANAGED' && (
                  <Link
                    href={`/home/tournaments/${tournament.tournamentUuid || tournamentId}/register`}
                    className="hidden sm:flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-foreground/80 font-bold text-xs uppercase tracking-wider hover:text-foreground hover:bg-white/5 transition-all shadow-2xs"
                    style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                    title="Public registration portal"
                  >
                    <UserPlus className="w-4 h-4 text-foreground/60" />
                    <span>Public Link</span>
                  </Link>
                )}

                <button
                  onClick={handleShare}
                  className="h-8 sm:h-auto flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl border text-[11px] sm:text-xs font-semibold text-foreground/80 hover:text-foreground hover:bg-white/5 transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                  title="Share Registration Link"
                >
                  <Share2 className="w-3.5 h-3.5 text-primary" />
                  <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
                </button>
              </div>
            </div>

            {/* Manual Participant Modal */}
            {isManualParticipantModalOpen && (
              <ManualParticipantModal
                isOpen={isManualParticipantModalOpen}
                onClose={() => {
                  setIsManualParticipantModalOpen(false);
                  setEditingRegistration(null);
                }}
                onSuccess={(newReg) => {
                  if (tournament.tournamentId) {
                    RegistrationService.getByTournament(tournament.tournamentId).then((r) =>
                      setRegistrations(r.data || [])
                    );
                  }
                }}
                tournamentId={tournament.tournamentId}
                tournamentUuid={tournament.tournamentUuid || tournamentId}
                sportType={(tournament as any).sportType || tournament.sport || 'BADMINTON'}
                matchFormat={tournament.matchFormat || ''}
                categories={manualModalCategories}
                defaultCategoryId={
                  registrationCategoryFilter !== 'ALL'
                    ? manualModalCategories.find((c) => (c.categoryName || c.name) === registrationCategoryFilter)?.categoryId
                    : undefined
                }
                editingRegistration={editingRegistration}
                currentUserId={Number(userId)}
                initialMode={manualParticipantMode}
              />
            )}

            {/* Filter & Search Controls - Compact & refined on mobile */}
            <div
              className="p-3 sm:p-4 rounded-xl sm:rounded-2xl border space-y-2.5 sm:space-y-3.5 shadow-2xs sm:shadow-md bg-card/60 backdrop-blur-xs"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              {/* Search Bar */}
              <div className="relative w-full">
                <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by team name or player name..."
                  value={registrationSearch}
                  onChange={(e) => setRegistrationSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 rounded-lg sm:rounded-xl border text-xs font-medium focus:outline-none focus:border-primary transition-all placeholder:text-foreground/30"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border-subtle)',
                    color: 'var(--athlon-text)',
                  }}
                />
                {registrationSearch && (
                  <button
                    onClick={() => setRegistrationSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground p-1 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Category Filter Row (when multiple categories exist) */}
              {availableCategories.length > 1 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/45 block">
                    Tournament Category
                  </span>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                    <button
                      key="ALL"
                      onClick={() => setRegistrationCategoryFilter('ALL')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all border ${
                        registrationCategoryFilter === 'ALL'
                          ? 'bg-primary text-primary-foreground border-primary shadow-sm font-black'
                          : 'text-foreground/60 hover:text-foreground hover:bg-white/[0.04]'
                      }`}
                      style={registrationCategoryFilter !== 'ALL' ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' } : {}}
                    >
                      <span>All Categories</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          registrationCategoryFilter === 'ALL' ? 'bg-black/20 text-primary-foreground' : 'bg-white/5 text-foreground/40'
                        }`}
                      >
                        {registrations.length}
                      </span>
                    </button>
                    {availableCategories.map((cat) => {
                      const isSelected = registrationCategoryFilter === cat;
                      const count = registrations.filter((r) => resolveRegistrationCategory(r) === cat).length;
                      return (
                        <button
                          key={cat}
                          onClick={() => setRegistrationCategoryFilter(cat)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all border ${
                            isSelected
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm font-black'
                              : 'text-foreground/60 hover:text-foreground hover:bg-white/[0.04]'
                          }`}
                          style={!isSelected ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' } : {}}
                        >
                          <span>{cat}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                              isSelected ? 'bg-black/20 text-primary-foreground' : 'bg-white/5 text-foreground/40'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Status Filter Row */}
              <div className={`space-y-2 ${availableCategories.length > 1 ? 'pt-1 border-t border-white/[0.06]' : ''}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/45">
                    Approval Status
                  </span>
                  {(approvalFilter !== 'ALL' || paymentFilter !== 'ALL' || registrationCategoryFilter !== 'ALL' || registrationSearch) && (
                    <button
                      onClick={() => {
                        setApprovalFilter('ALL');
                        setPaymentFilter('ALL');
                        setRegistrationCategoryFilter('ALL');
                        setRegistrationSearch('');
                      }}
                      className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  {[
                    { id: 'ALL', label: 'All Status', count: registrations.length },
                    { id: 'APPROVED', label: 'Approved', count: approvedRegistrations.length },
                    { id: 'PENDING', label: 'Pending', count: pendingRegistrations.length },
                    { id: 'REJECTED', label: 'Rejected', count: registrations.filter((r) => r.status === 'REJECTED').length },
                  ].map((f) => {
                    const isSelected = approvalFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setApprovalFilter(f.id as any)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold sm:font-bold whitespace-nowrap shrink-0 transition-all border ${isSelected
                          ? 'bg-primary text-primary-foreground border-primary shadow-2xs font-bold sm:font-black'
                          : 'text-foreground/60 hover:text-foreground hover:bg-white/[0.04]'
                          }`}
                        style={!isSelected ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' } : {}}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-bold ${isSelected ? 'bg-black/20 text-primary-foreground' : 'bg-white/5 text-foreground/40'
                            }`}
                        >
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Filter Row */}
              <div className="space-y-1.5 pt-1 border-t border-white/[0.06]">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/45 block">
                  Payment Status
                </span>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  {[
                    { id: 'ALL', label: 'All Payments', count: registrations.length },
                    { id: 'PAID', label: 'Paid', count: paidRegistrations.length },
                    { id: 'PENDING', label: 'Unpaid', count: registrations.length - paidRegistrations.length },
                  ].map((f) => {
                    const isSelected = paymentFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setPaymentFilter(f.id as any)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold sm:font-bold whitespace-nowrap shrink-0 transition-all border ${isSelected
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-2xs font-bold sm:font-black'
                          : 'text-foreground/60 hover:text-foreground hover:bg-white/[0.04]'
                          }`}
                        style={!isSelected ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' } : {}}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-bold ${isSelected ? 'bg-black/20 text-white' : 'bg-white/5 text-foreground/40'
                            }`}
                        >
                          {f.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Registrations List Grid */}
            {filteredRegistrations.length === 0 ? (
              <div
                className="py-16 text-center rounded-2xl border border-dashed flex flex-col items-center justify-center p-6"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-3">
                  <Users className="w-7 h-7" />
                </div>
                <h4 className="text-base font-black text-foreground mb-1">No Registrations Found</h4>
                <p className="text-xs text-foreground/50 max-w-sm mb-4 leading-relaxed">
                  {registrationSearch || approvalFilter !== 'ALL' || paymentFilter !== 'ALL'
                    ? 'No player entries match the current search or filters.'
                    : 'Share the tournament link with players so they can register for your competition.'}
                </p>
                {registrationSearch || approvalFilter !== 'ALL' || paymentFilter !== 'ALL' ? (
                  <button
                    onClick={() => {
                      setApprovalFilter('ALL');
                      setPaymentFilter('ALL');
                      setRegistrationSearch('');
                    }}
                    className="px-4 py-2 bg-white/10 hover:bg-white/15 text-foreground text-xs font-bold rounded-xl transition-colors"
                  >
                    Clear All Filters
                  </button>
                ) : (
                  <div className="flex items-center gap-3 flex-wrap justify-center">
                    <Link
                      href={`/home/tournaments/${tournament.tournamentUuid || tournamentId}/register`}
                      className="px-5 py-2.5 bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider rounded-xl shadow-md hover:scale-105 transition-all flex items-center gap-1.5"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{isTeamEvent ? 'Register First Team' : 'Add First Registration'}</span>
                    </Link>
                    <button
                      onClick={handleShare}
                      className="px-4 py-2.5 bg-white/10 hover:bg-white/15 text-foreground text-xs font-bold uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>{copied ? 'Link Copied!' : 'Share Registration Link'}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {filteredRegistrations.map((reg, rIdx) => {
                  const regUuid = reg.registrationUuid || reg.uuid;
                  const isApproved = reg.status === 'APPROVED';
                  const isRejected = reg.status === 'REJECTED';
                  const isPaid = reg.paymentStatus === 'PAID';

                  return (
                    <div
                      key={regUuid || rIdx}
                      className="rounded-xl sm:rounded-2xl border p-3 sm:p-4 flex flex-col justify-between shadow-2xs sm:shadow-sm transition-all hover:border-primary/40 relative overflow-hidden gap-2.5 sm:gap-3 bg-card/70 backdrop-blur-xs"
                      style={{ borderColor: 'var(--athlon-border)' }}
                    >
                      {/* Top Accent Line - Hidden on mobile */}
                      <div
                        className={`hidden sm:block absolute top-0 left-0 right-0 h-1 ${isApproved ? 'bg-emerald-500' : isRejected ? 'bg-red-500' : 'bg-primary'
                          }`}
                      />

                      {/* Header */}
                      <div className="space-y-1.5 sm:space-y-2">
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-bold sm:font-black text-foreground truncate">{resolveCleanTeamName(reg)}</h4>
                            {resolveRegistrationCategory(reg) ? (
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-wider truncate">
                                  <Tag className="w-2.5 h-2.5 text-primary shrink-0" />
                                  {resolveRegistrationCategory(reg)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[9.5px] font-bold text-foreground/50 uppercase tracking-wider block truncate mt-0.5">
                                General Entry
                              </span>
                            )}
                          </div>

                          {/* Status Badges in flex row */}
                          <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                            {reg.registrationSource === 'ORGANIZER_MANUAL' ? (
                              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-500 dark:text-purple-400 border border-purple-500/30">
                                Manual
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-500 dark:text-blue-400 border border-blue-500/30">
                                Online
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border ${isApproved
                                ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border-emerald-500/30'
                                : isRejected
                                  ? 'bg-red-500/15 text-red-500 dark:text-red-400 border-red-500/30'
                                  : 'bg-primary/15 text-primary border-primary/30'
                                }`}
                            >
                              {reg.status}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border ${isPaid
                                ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border-emerald-500/30'
                                : 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border-amber-500/30'
                                }`}
                            >
                              {isPaid ? 'PAID' : 'UNPAID'}
                            </span>
                          </div>
                        </div>

                        {/* Players Roster (Compact Rows) */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[9px] font-extrabold uppercase text-foreground/40 px-0.5">
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3 text-primary" />
                              Player ({reg.players?.length || 0})
                            </span>
                            <span className="text-foreground/40 lowercase">tap photo to view</span>
                          </div>

                          {reg.players && reg.players.length > 0 ? (
                            <div className="space-y-1.5">
                              {reg.players.map((p, pIdx) => {
                                const formattedPhotoUrl = resolvePlayerPhoto(p);
                                const hasRealPhoto =
                                  !!(p.photo || p.photoUrl || p.avatar || p.profilePic || p.userPhoto || (p.phoneNumber && playerPhotos[p.phoneNumber]));

                                return (
                                  <div
                                    key={pIdx}
                                    className="flex items-center justify-between py-1.5 px-2.5 rounded-xl border text-xs gap-2.5 transition-all hover:border-primary/40 group"
                                    style={{
                                      backgroundColor: 'var(--athlon-surface)',
                                      borderColor: 'var(--athlon-border-subtle)',
                                    }}
                                  >
                                    {/* Left: Player Avatar / Photo */}
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <div
                                        onClick={() => {
                                          setPreviewPhotoModal({
                                            url: formattedPhotoUrl,
                                            playerName: p.playerName,
                                            teamName: reg.teamName,
                                            phone: p.phoneNumber,
                                            regUuid,
                                            status: reg.status,
                                          });
                                        }}
                                        className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-primary/30 relative flex items-center justify-center transition-all cursor-pointer shadow-sm group-hover:scale-105 hover:ring-2 hover:ring-primary/40 bg-black/20"
                                        title="Tap to verify athlete photo"
                                      >
                                        <img
                                          src={formattedPhotoUrl}
                                          alt={p.playerName}
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.playerName)}`;
                                          }}
                                        />
                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                          <ZoomIn className="w-3 h-3 text-white" />
                                        </div>
                                      </div>

                                      {/* Player details */}
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1">
                                          <span className="font-bold text-xs text-foreground truncate">{p.playerName}</span>
                                          {hasRealPhoto && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Photo verified" />
                                          )}
                                        </div>
                                        {p.phoneNumber && (
                                          <span className="text-[10px] font-mono text-foreground/50 block truncate">{p.phoneNumber}</span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Right: Quick Verify Eye Button */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewPhotoModal({
                                          url: formattedPhotoUrl,
                                          playerName: p.playerName,
                                          teamName: reg.teamName,
                                          phone: p.phoneNumber,
                                          regUuid,
                                          status: reg.status,
                                        })
                                      }
                                      className="p-1 rounded-md bg-primary/10 hover:bg-primary/20 text-primary transition-colors shrink-0"
                                      title="Verify photo"
                                    >
                                      <Eye className="w-3 h-3" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-foreground/40 italic">Single entry / No players listed</p>
                          )}
                        </div>
                      </div>

                      {/* Action Footer - Single Horizontal Compact Row */}
                      <div className="pt-2 border-t flex items-center gap-1.5" style={{ borderColor: 'var(--athlon-border)' }}>
                        {/* 1. Payment Action */}
                        {!isPaid ? (
                          <button
                            onClick={() => handlePaymentUpdate(regUuid, 'PAID')}
                            className="flex-1 h-7.5 sm:h-auto py-1 sm:py-1.5 px-2 rounded-lg sm:rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 font-bold sm:font-black text-[10px] sm:text-[10.5px] uppercase tracking-wider transition-all flex items-center justify-center gap-1 active:scale-95 whitespace-nowrap shadow-2xs"
                            title="Mark as Paid"
                          >
                            <IndianRupee className="w-3 h-3 shrink-0" />
                            <span>Mark Paid</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handlePaymentUpdate(regUuid, 'PENDING')}
                            className="flex-1 h-7.5 sm:h-auto py-1 sm:py-1.5 px-2 rounded-lg sm:rounded-xl border text-foreground/60 font-semibold sm:font-bold text-[10px] sm:text-[10.5px] hover:text-foreground transition-all flex items-center justify-center gap-1 active:scale-95 whitespace-nowrap shadow-2xs"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                            title="Mark as Unpaid"
                          >
                            <IndianRupee className="w-3 h-3 shrink-0" />
                            <span>Unpaid</span>
                          </button>
                        )}

                        {/* 2. Approve Action */}
                        {!isApproved && (
                          <button
                            onClick={() => handleApprove(regUuid)}
                            className="h-7.5 sm:h-auto py-1 sm:py-1.5 px-2.5 rounded-lg sm:rounded-xl bg-emerald-500 text-white font-bold sm:font-black text-[10px] sm:text-[10.5px] uppercase tracking-wider hover:bg-emerald-600 shadow-2xs shadow-emerald-500/20 transition-all flex items-center justify-center gap-1 active:scale-95 whitespace-nowrap"
                            title="Approve Registration"
                          >
                            <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                            <span>Approve</span>
                          </button>
                        )}

                        {/* 3. Reject Action */}
                        {!isRejected && (
                          <button
                            onClick={() => handleReject(regUuid)}
                            className="h-7.5 sm:h-auto py-1 sm:py-1.5 px-2.5 rounded-lg sm:rounded-xl bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/25 font-bold sm:font-black text-[10px] sm:text-[10.5px] uppercase tracking-wider hover:bg-rose-500/20 transition-all flex items-center justify-center gap-1 active:scale-95 whitespace-nowrap shadow-2xs"
                            title="Reject Registration"
                          >
                            <XCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                            <span>Reject</span>
                          </button>
                        )}

                        {/* 4. Edit Manual Action - Hidden on mobile */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRegistration(reg);
                            setManualParticipantMode(reg.players && reg.players.length > 1 ? 'TEAM' : 'INDIVIDUAL');
                            setIsManualParticipantModalOpen(true);
                          }}
                          className="hidden sm:flex h-auto w-auto p-1.5 rounded-xl border text-foreground/60 hover:text-primary hover:border-primary/40 transition-all shrink-0 items-center justify-center shadow-2xs"
                          style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                          title="Edit Participant"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* 5. Delete Action */}
                        <button
                          type="button"
                          onClick={() => handleDeleteRegistration(reg)}
                          className="h-7.5 w-7.5 sm:h-auto sm:w-auto p-1.5 rounded-lg sm:rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 transition-all shrink-0 flex items-center justify-center shadow-2xs"
                          title="Remove Participant"
                        >
                          <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TEAMS TAB (Approved & Paid Teams) */}
        {activeTab === 'teams' && (
          <div className="space-y-6">
            {/* Header & Controls - Refined typography & search */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-xl font-bold sm:font-black text-foreground tracking-tight">Confirmed Teams</h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30">
                    {approvedAndPaidTeams.length} Verified
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-foreground/50 font-medium mt-0.5">
                  Official players of approved and paid teams ready for draws and match fixtures.
                </p>
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search team or athlete..."
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  className="w-full pl-8.5 pr-8 py-2 rounded-lg sm:rounded-xl text-xs bg-surface border focus:outline-none focus:border-primary/50 text-foreground transition-all"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }}
                />
                {teamSearch && (
                  <button
                    onClick={() => setTeamSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground text-xs"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills for Teams */}
            {availableCategories.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  key="ALL"
                  onClick={() => setTeamCategoryFilter('ALL')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all border ${
                    teamCategoryFilter === 'ALL'
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm font-black'
                      : 'text-foreground/60 hover:text-foreground hover:bg-white/[0.04]'
                  }`}
                  style={teamCategoryFilter !== 'ALL' ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' } : {}}
                >
                  <span>All Categories</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      teamCategoryFilter === 'ALL' ? 'bg-black/20 text-white' : 'bg-white/5 text-foreground/40'
                    }`}
                  >
                    {approvedAndPaidTeams.length}
                  </span>
                </button>
                {availableCategories.map((cat) => {
                  const isSelected = teamCategoryFilter === cat;
                  const count = approvedAndPaidTeams.filter((r) => resolveRegistrationCategory(r) === cat).length;
                  return (
                    <button
                      key={cat}
                      onClick={() => setTeamCategoryFilter(cat)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all border ${
                        isSelected
                          ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm font-black'
                          : 'text-foreground/60 hover:text-foreground hover:bg-white/[0.04]'
                      }`}
                      style={!isSelected ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' } : {}}
                    >
                      <span>{cat}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          isSelected ? 'bg-black/20 text-white' : 'bg-white/5 text-foreground/40'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Empty State */}
            {approvedAndPaidTeams.length === 0 ? (
              <div
                className="py-16 px-4 rounded-3xl border text-center max-w-lg mx-auto space-y-4"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto">
                  <ShieldCheck className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-foreground">No Confirmed Teams Yet</h4>
                  <p className="text-xs text-foreground/50 max-w-sm mx-auto">
                    Teams will appear here once their registration is <span className="text-emerald-400 font-bold">APPROVED</span> and marked as <span className="text-emerald-400 font-bold">PAID</span>.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('registrations')}
                  className="px-4 py-2 rounded-xl bg-primary text-black font-black text-xs uppercase tracking-wider shadow-sm hover:opacity-90 active:scale-95 transition-all inline-flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Manage Registrations</span>
                </button>
              </div>
            ) : filteredTeams.length === 0 ? (
              <div
                className="py-12 px-4 rounded-2xl border text-center"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <p className="text-xs text-foreground/50">No confirmed teams matching "{teamSearch}"</p>
              </div>
            ) : (
              /* Teams Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredTeams.map((reg, tIdx) => {
                  const regUuid = reg.registrationUuid || reg.uuid;

                  return (
                    <div
                      key={regUuid || tIdx}
                      className="rounded-xl sm:rounded-2xl border p-3 sm:p-4 flex flex-col justify-between shadow-2xs sm:shadow-sm transition-all hover:border-emerald-500/40 relative overflow-hidden gap-2.5 sm:gap-3 bg-card/70 backdrop-blur-xs"
                      style={{ borderColor: 'var(--athlon-border)' }}
                    >
                      {/* Top Accent Line - Hidden on mobile */}
                      <div className="hidden sm:block absolute top-0 left-0 right-0 h-1 bg-emerald-500" />

                      {/* Card Header */}
                      <div className="space-y-1.5 sm:space-y-2">
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="hidden sm:flex w-5 h-5 rounded-md bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 text-[10px] font-bold sm:font-black items-center justify-center font-mono">
                                #{tIdx + 1}
                              </span>
                              <h4 className="text-sm font-bold sm:font-black text-foreground truncate">{resolveCleanTeamName(reg)}</h4>
                            </div>
                            {resolveRegistrationCategory(reg) ? (
                              <div className="flex items-center gap-1.5 mt-1 sm:ml-6.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-wider truncate">
                                  <Tag className="w-2.5 h-2.5 text-primary shrink-0" />
                                  {resolveRegistrationCategory(reg)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[9.5px] font-bold text-foreground/50 uppercase tracking-wider block truncate mt-0.5 sm:ml-6.5">
                                General Entry
                              </span>
                            )}
                          </div>

                          {/* Confirmed Verified Badges */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Verified</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30">
                              PAID
                            </span>
                          </div>
                        </div>

                        {/* Athletes / Players Roster */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center justify-between text-[9px] font-extrabold uppercase text-foreground/40 px-0.5">
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3 text-emerald-500" />
                              Player ({reg.players?.length || 0})
                            </span>
                            <span className="text-foreground/40 lowercase">tap photo to view</span>
                          </div>

                          {reg.players && reg.players.length > 0 ? (
                            <div className="space-y-1.5">
                              {reg.players.map((p, pIdx) => {
                                const formattedPhotoUrl = resolvePlayerPhoto(p);
                                const hasRealPhoto =
                                  !!(p.photo || p.photoUrl || p.avatar || p.profilePic || p.userPhoto || (p.phoneNumber && playerPhotos[p.phoneNumber]));

                                return (
                                  <div
                                    key={pIdx}
                                    className="flex items-center justify-between py-1.5 px-2.5 rounded-xl border text-xs gap-2.5 transition-all hover:border-emerald-500/30 group"
                                    style={{
                                      backgroundColor: 'var(--athlon-surface)',
                                      borderColor: 'var(--athlon-border-subtle)',
                                    }}
                                  >
                                    {/* Left: Athlete Avatar / Photo */}
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                      <div
                                        onClick={() => {
                                          setPreviewPhotoModal({
                                            url: formattedPhotoUrl,
                                            playerName: p.playerName,
                                            teamName: reg.teamName,
                                            phone: p.phoneNumber,
                                            regUuid,
                                            status: reg.status,
                                          });
                                        }}
                                        className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-emerald-500/30 relative flex items-center justify-center transition-all cursor-pointer shadow-sm group-hover:scale-105 hover:ring-2 hover:ring-emerald-500/40 bg-black/20"
                                        title="Tap to view athlete photo"
                                      >
                                        <img
                                          src={formattedPhotoUrl}
                                          alt={p.playerName}
                                          className="w-full h-full object-cover"
                                          onError={(e) => {
                                            (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(p.playerName)}`;
                                          }}
                                        />
                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                          <ZoomIn className="w-3 h-3 text-white" />
                                        </div>
                                      </div>

                                      {/* Athlete Details */}
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1">
                                          <span className="font-bold text-xs text-foreground truncate">{p.playerName}</span>
                                          {hasRealPhoto && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Photo verified" />
                                          )}
                                        </div>
                                        {p.phoneNumber && (
                                          <span className="text-[10px] font-mono text-foreground/50 block truncate">{p.phoneNumber}</span>
                                        )}
                                      </div>
                                    </div>

                                    {/* View Photo Eye Button */}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewPhotoModal({
                                          url: formattedPhotoUrl,
                                          playerName: p.playerName,
                                          teamName: reg.teamName,
                                          phone: p.phoneNumber,
                                          regUuid,
                                          status: reg.status,
                                        })
                                      }
                                      className="p-1 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 transition-colors shrink-0"
                                      title="View photo"
                                    >
                                      <Eye className="w-3 h-3" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-foreground/40 italic">Single entry / No players listed</p>
                          )}
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="pt-2 border-t flex items-center justify-between text-[10px] text-foreground/50 font-medium" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span>Entry Status: <strong className="text-emerald-500">Confirmed</strong></span>
                        <span className="font-mono">
                          {reg.createdAt ? new Date(reg.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'Verified'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* DRAWS TAB */}
        {activeTab === 'draws' && (
          <div className="space-y-6">
            {isManualBuilderActive ? (
              <ManualBracketBuilder
                tournamentUuid={tournament.tournamentUuid!}
                registrations={approvedRegistrations}
                initialDrawSize={selectedDrawSize}
                playerPhotos={playerPhotos}
                onComplete={() => {
                  setIsManualBuilderActive(false);
                  MatchService.getByTournament(tournament.tournamentUuid!).then((m) => setMatches(m || []));
                }}
                onCancel={() => setIsManualBuilderActive(false)}
              />
            ) : isLeagueBuilderActive ? (
              <LeagueDrawBuilder
                tournamentUuid={tournament.tournamentUuid!}
                registrations={approvedRegistrations}
                onComplete={() => {
                  setIsLeagueBuilderActive(false);
                  MatchService.getByTournament(tournament.tournamentUuid!).then((m) => setMatches(m || []));
                }}
                onCancel={() => setIsLeagueBuilderActive(false)}
              />
            ) : isPooledBuilderActive ? (
              <PooledKnockoutBuilder
                tournamentUuid={tournament.tournamentUuid!}
                registrations={approvedRegistrations}
                categoryName={selectedCategoryTab !== 'ALL' ? selectedCategoryTab : undefined}
                tournament={tournament}
                onComplete={() => {
                  setIsPooledBuilderActive(false);
                  MatchService.getByTournament(tournament.tournamentUuid!).then((m) => setMatches(m || []));
                }}
                onCancel={() => setIsPooledBuilderActive(false)}
              />
            ) : (
              <>
                {/* Redesigned Tournament Fixture Command Card */}
                <div
                  className="rounded-2xl sm:rounded-3xl border p-4 sm:p-5 shadow-xs relative overflow-visible z-20 space-y-3.5 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                      <Swords className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm sm:text-lg font-black text-foreground tracking-tight leading-tight">
                          Tournament Fixture
                        </h3>
                        {matches.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25 font-mono">
                            {matches.length} {matches.length === 1 ? 'Match' : 'Matches'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-foreground/60 font-medium mt-0.5 leading-snug">
                        {matches.length > 0
                          ? 'View, export, or manage your live tournament brackets.'
                          : 'Generate brackets for approved players and teams.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
                    {matches.length === 0 ? (
                      tournament.status === 'REGISTRATION_CLOSED' ? (
                        <button
                          type="button"
                          onClick={() => {
                            const approvedCount = approvedRegistrations.length;
                            const recommended = Math.max(4, Math.pow(2, Math.ceil(Math.log2(approvedCount || 2))));
                            setSelectedDrawSize(recommended);
                            setShowDrawModal(true);
                          }}
                          disabled={isGeneratingDraw}
                          className="w-full sm:w-auto h-10 px-4 sm:px-5 rounded-xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider shadow-sm shadow-primary/20 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Swords className="w-4 h-4 shrink-0" />
                          <span>{isGeneratingDraw ? 'Generating...' : 'Generate Draw'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setModalDialog({
                              open: true,
                              kind: 'confirm-info',
                              title: 'Close Registration to Generate Draw',
                              message: 'Registration must be closed before generating the tournament draw. Would you like to close registration now?',
                              confirmLabel: 'Close Registration',
                              resolver: (confirmed) => {
                                if (confirmed) handleToggleRegistration();
                              },
                            });
                          }}
                          className="w-full sm:w-auto h-10 px-4 rounded-xl border font-bold text-xs uppercase tracking-wider text-foreground/70 hover:text-foreground hover:border-rose-500/40 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          title="Close registration first to generate draw"
                        >
                          <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>Generate Draw (Locked)</span>
                        </button>
                      )
                    ) : (
                      <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
                        {matches.some((m) => m.poolId != null) && !matches.some((m) => m.poolId == null) && (
                          <button
                            type="button"
                            onClick={() => setShowPlayoffModal(true)}
                            className="w-full sm:w-auto h-9 px-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-black text-[11px] uppercase tracking-wider hover:opacity-90 shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                            <span>Generate Championship Stage</span>
                          </button>
                        )}

                        {(tournament.tournamentType === 'LEAGUE' || tournament.tournamentType === 'TEAM_EVENT') &&
                          !matches.some((m) => m.poolId == null) && (
                            <button
                              type="button"
                              onClick={handleGeneratePlayoffs}
                              disabled={isGeneratingPlayoffs}
                              className="w-full sm:w-auto h-9 px-3.5 rounded-xl bg-secondary text-secondary-foreground font-bold text-xs hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              {isGeneratingPlayoffs ? 'Generating Playoffs...' : 'Generate Playoffs'}
                            </button>
                          )}

                        <div className="relative flex-1 sm:flex-initial">
                          <button
                            type="button"
                            onClick={() => setShowDownloadMenu((prev) => !prev)}
                            disabled={isDownloading}
                            className="w-full h-9 flex items-center justify-center gap-1.5 px-3.5 rounded-xl border text-xs font-extrabold text-foreground hover:bg-foreground/5 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                            title="Download full tournament fixture"
                          >
                            {isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                            ) : (
                              <Download className="w-3.5 h-3.5 text-primary shrink-0" />
                            )}
                            <span>Download</span>
                            <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
                          </button>

                          {showDownloadMenu && (
                            <div
                              className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-44 rounded-2xl border p-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150 backdrop-blur-md"
                              style={{
                                backgroundColor: 'var(--athlon-card)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setShowDownloadMenu(false);
                                  handleDownloadPng();
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold text-foreground hover:bg-foreground/5 hover:text-primary transition-all group cursor-pointer"
                              >
                                <div className="w-6 h-6 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary group-hover:scale-105 transition-transform">
                                  <FileImage className="w-3.5 h-3.5" />
                                </div>
                                <div className="flex flex-col">
                                  <span>Download PNG</span>
                                  <span className="text-[10px] text-foreground/50 font-medium">Image format</span>
                                </div>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setShowDownloadMenu(false);
                                  handleDownloadPdf();
                                }}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-bold text-foreground hover:bg-foreground/5 hover:text-rose-500 transition-all group cursor-pointer"
                              >
                                <div className="w-6 h-6 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 group-hover:scale-105 transition-transform">
                                  <FileText className="w-3.5 h-3.5" />
                                </div>
                                <div className="flex flex-col">
                                  <span>Download PDF</span>
                                  <span className="text-[10px] text-foreground/50 font-medium">Print document</span>
                                </div>
                              </button>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleDeleteDraw}
                          className="flex-1 sm:flex-initial h-9 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 font-extrabold text-xs active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Delete Draw</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {matches.length > 0 ? (
                  <div
                    id="bracket-capture-area"
                    className="space-y-6"
                  >
                    <BracketViewer
                      matches={matches}
                      registrations={registrations}
                      playerPhotos={playerPhotos}
                      tournamentType={tournament.tournamentType}
                      tournamentName={tournament.name || 'tournament'}
                      onMatchClick={(match) => {
                        if (tournament.tournamentType === 'TEAM_EVENT') {
                          setSelectedTeamEventMatch(match);
                        } else if (match.status === 'COMPLETED' || match.status === 'LIVE') {
                          router.push(`/live-score/${match.uuid}`);
                        } else {
                          setActiveTab('match setup');
                        }
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className="py-10 sm:py-20 text-center rounded-xl sm:rounded-2xl border border-dashed flex flex-col items-center justify-center p-4 sm:p-6 bg-card/60 backdrop-blur-xs shadow-2xs"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-2.5 sm:mb-3.5 shadow-2xs">
                      <Swords className="w-5 h-5 sm:w-7 sm:h-7" />
                    </div>
                    <h4 className="text-sm sm:text-base font-bold sm:font-black text-foreground mb-1">No Draw Generated Yet</h4>
                    <p className="text-[11px] sm:text-xs text-foreground/50 max-w-sm mb-4 sm:mb-6">
                      {tournament.status === 'REGISTRATION_CLOSED'
                        ? 'Registration is closed. You can now launch automatic seeding or use the manual bracket builder.'
                        : 'Registration is currently open. Once you close registration, draw generation will be unlocked.'}
                    </p>

                    {tournament.status === 'REGISTRATION_CLOSED' ? (
                      <button
                        onClick={() => {
                          const approvedCount = approvedRegistrations.length;
                          const recommended = Math.max(4, Math.pow(2, Math.ceil(Math.log2(approvedCount || 2))));
                          setSelectedDrawSize(recommended);
                          setShowDrawModal(true);
                        }}
                        className="h-8.5 sm:h-auto px-4 sm:px-6 py-1.5 sm:py-3 rounded-lg sm:rounded-xl bg-primary text-primary-foreground font-bold sm:font-black text-[11px] sm:text-xs uppercase tracking-wider shadow-sm shadow-primary/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5"
                      >
                        <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>Create Tournament Draw</span>
                      </button>
                    ) : (
                      <button
                        onClick={handleToggleRegistration}
                        disabled={isUpdatingStatus}
                        className="h-8.5 sm:h-auto px-4 sm:px-5 py-1.5 sm:py-2.5 rounded-lg sm:rounded-xl bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/25 font-bold sm:font-black text-[10.5px] sm:text-xs uppercase tracking-wider hover:bg-rose-500/20 active:scale-95 transition-all flex items-center gap-1.5 shadow-2xs"
                      >
                        <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span>Close Registration to Unlock</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Draw Choice Modal */}
                {showDrawModal && (() => {
                  const approvedCount = approvedRegistrations.length;
                  const recommended = Math.max(4, Math.pow(2, Math.ceil(Math.log2(approvedCount || 4))));
                  const activeDrawSize = recommended;
                  const modalByes = Math.max(0, activeDrawSize - approvedCount);
                  const modalR1Matches = Math.max(0, approvedCount - (activeDrawSize / 2));
                  const directR2Teams = modalByes;
                  const tournamentTypeUpper = (tournament?.tournamentType || 'KNOCKOUT').toUpperCase();
                  const isPoolLeague =
                    tournamentTypeUpper === 'LEAGUE' ||
                    tournamentTypeUpper === 'POOL_LEAGUE' ||
                    tournamentTypeUpper === 'POOLS';
                  const isKnockout = tournamentTypeUpper === 'KNOCKOUT';

                  return (
                    <div
                      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md p-0 sm:p-4 animate-in fade-in duration-150"
                      onClick={() => setShowDrawModal(false)}
                    >
                      <div
                        className="rounded-t-[28px] sm:rounded-[28px] border w-full max-w-lg shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 sm:zoom-in-95 duration-200 max-h-[90dvh] relative"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Top Energy Accent Rail */}
                        <div
                          className="absolute top-0 inset-x-0 h-[2.5px] pointer-events-none z-20"
                          style={{
                            background: 'linear-gradient(90deg, transparent 0%, var(--athlon-primary) 50%, transparent 100%)',
                          }}
                        />

                        {/* Mobile Drag Handle Pill */}
                        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
                          <div className="w-10 h-1 rounded-full bg-foreground/20" />
                        </div>

                        {/* Sticky Modal Header */}
                        <div
                          className="px-5 pt-2.5 sm:pt-5 pb-3.5 border-b flex items-center justify-between gap-3 shrink-0"
                          style={{ borderColor: 'var(--athlon-border)' }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0 shadow-xs">
                              <Swords className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight truncate">
                                Tournament Draw Setup
                              </h3>
                              <p className="text-[11px] text-foreground/60 font-medium truncate mt-0.5">
                                Choose how to generate your fixture bracket
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowDrawModal(false)}
                            aria-label="Close"
                            className="w-8 h-8 rounded-full border flex items-center justify-center text-foreground/60 hover:text-foreground hover:bg-foreground/10 active:scale-95 transition-all shrink-0 cursor-pointer"
                            style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-surface)' }}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="px-5 py-4 space-y-4 overflow-y-auto flex-1">
                          {/* Unified Bracket Overview Bento Card */}
                          <div
                            className="rounded-2xl border p-3.5 space-y-3 relative overflow-hidden"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border)',
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                                <Trophy className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-black text-sm sm:text-base text-foreground leading-none">
                                    {activeDrawSize} Draw Bracket
                                  </span>
                                  {approvedCount === activeDrawSize ? (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                                      Perfect · 0 Byes
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 font-mono">
                                      {modalByes} Byes Needed
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-foreground/60 font-medium mt-1">
                                  Auto-sized for <span className="font-bold text-foreground">{approvedCount}</span> approved {approvedCount === 1 ? 'team' : 'teams'}
                                </p>
                              </div>
                            </div>

                            {/* Compact 3-Column Telemetry Strip */}
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="py-2 px-1.5 rounded-xl bg-emerald-500/[0.08] dark:bg-emerald-500/[0.12] border border-emerald-500/20">
                                <span className="text-[8.5px] font-black uppercase tracking-wider text-foreground/55 block">
                                  Total Byes
                                </span>
                                <span className="text-sm font-black text-emerald-700 dark:text-emerald-400 font-mono block leading-tight mt-0.5">
                                  {modalByes}
                                </span>
                                <span className="text-[9px] text-foreground/55 block mt-0.5">Skip to R2</span>
                              </div>

                              <div className="py-2 px-1.5 rounded-xl bg-amber-500/[0.08] dark:bg-amber-500/[0.12] border border-amber-500/20">
                                <span className="text-[8.5px] font-black uppercase tracking-wider text-foreground/55 block">
                                  Round 1
                                </span>
                                <span className="text-sm font-black text-amber-700 dark:text-amber-400 font-mono block leading-tight mt-0.5">
                                  {modalR1Matches}
                                </span>
                                <span className="text-[9px] text-foreground/55 block mt-0.5">
                                  {modalR1Matches * 2} Teams
                                </span>
                              </div>

                              <div className="py-2 px-1.5 rounded-xl bg-blue-500/[0.08] dark:bg-blue-500/[0.12] border border-blue-500/20">
                                <span className="text-[8.5px] font-black uppercase tracking-wider text-foreground/55 block">
                                  Direct R2
                                </span>
                                <span className="text-sm font-black text-blue-700 dark:text-blue-400 font-mono block leading-tight mt-0.5">
                                  {directR2Teams}
                                </span>
                                <span className="text-[9px] text-foreground/55 block mt-0.5">Advance</span>
                              </div>
                            </div>
                          </div>

                          {/* Choose Draw Method */}
                          <div className="space-y-2.5">
                            <span className="text-[10.5px] font-black uppercase tracking-widest text-foreground/60 block px-0.5">
                              Select Draw Method
                            </span>

                            {/* Method 1 & 2: Knockout Draw Methods (Hidden for Pool League) */}
                            {!isPoolLeague && (
                              <>
                                {/* Method 1: Automatic Draw */}
                                <button
                                  type="button"
                                  onClick={handleGenerateDraw}
                                  className="w-full p-3.5 rounded-2xl border text-left hover:border-primary hover:bg-primary/[0.04] transition-all flex items-center gap-3 group active:scale-[0.985] cursor-pointer shadow-xs"
                                  style={{
                                    backgroundColor: 'var(--athlon-surface)',
                                    borderColor: 'var(--athlon-border)',
                                  }}
                                >
                                  <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0 group-hover:scale-105 transition-transform">
                                    <Sparkles className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-black text-xs sm:text-sm text-foreground">
                                        Automatic Draw
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                                        Fastest
                                      </span>
                                    </div>
                                    <span className="text-[11px] text-foreground/60 leading-snug block mt-0.5">
                                      Balanced seeding placing {modalByes} byes automatically for an {activeDrawSize}-draw bracket.
                                    </span>
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-foreground/35 group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>

                                {/* Method 2: Manual Fixture Builder */}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedDrawSize(activeDrawSize);
                                    handleManualDraw();
                                  }}
                                  className="w-full p-3.5 rounded-2xl border text-left hover:border-blue-500/60 hover:bg-blue-500/[0.04] transition-all flex items-center gap-3 group active:scale-[0.985] cursor-pointer shadow-xs"
                                  style={{
                                    backgroundColor: 'var(--athlon-surface)',
                                    borderColor: 'var(--athlon-border)',
                                  }}
                                >
                                  <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 group-hover:scale-105 transition-transform">
                                    <Sliders className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-black text-xs sm:text-sm text-foreground">
                                        Manual Fixture Builder
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-wider bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/25">
                                        Wheel Spinner
                                      </span>
                                    </div>
                                    <span className="text-[11px] text-foreground/60 leading-snug block mt-0.5">
                                      Custom-place teams &amp; byes into slots with a live randomizer wheel.
                                    </span>
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-foreground/35 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                              </>
                            )}

                            {/* Method 3: Multi-Pool Knockout (Shown for Pool League, hidden for Knockout) */}
                            {!isKnockout && (
                              <button
                                type="button"
                                onClick={() => {
                                  setShowDrawModal(false);
                                  setIsPooledBuilderActive(true);
                                }}
                                className="w-full p-3.5 rounded-2xl border text-left hover:border-amber-500/60 hover:bg-amber-500/[0.04] transition-all flex items-center gap-3 group active:scale-[0.985] cursor-pointer shadow-xs"
                                style={{
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 group-hover:scale-105 transition-transform">
                                  <Swords className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-black text-xs sm:text-sm text-foreground">
                                      Multi-Pool Knockout
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25">
                                      Playoffs
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-foreground/60 leading-snug block mt-0.5">
                                    Split teams into pools with mini-knockouts leading to Championship Playoffs.
                                  </span>
                                </div>
                                <ChevronRight className="w-4 h-4 text-foreground/35 group-hover:text-amber-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                            )}

                            {tournamentTypeUpper === 'TEAM_EVENT' && (
                              <button
                                type="button"
                                onClick={handleLeagueDraw}
                                className="w-full p-3.5 rounded-2xl border text-left hover:border-purple-500/60 hover:bg-purple-500/[0.04] transition-all flex items-center gap-3 group active:scale-[0.985] cursor-pointer shadow-xs"
                                style={{
                                  backgroundColor: 'var(--athlon-surface)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center text-purple-600 dark:text-purple-400 shrink-0 group-hover:scale-105 transition-transform">
                                  <Layers className="w-5 h-5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="font-black text-xs sm:text-sm text-foreground block">
                                    League Pool Setup
                                  </span>
                                  <span className="text-[11px] text-foreground/60 leading-snug block mt-0.5">
                                    Configure pools, round-robin stages, and team allocations.
                                  </span>
                                </div>
                                <ChevronRight className="w-4 h-4 text-foreground/35 group-hover:text-purple-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Sticky Footer Cancel Bar */}
                        <div
                          className="px-5 pt-3 pb-5 sm:pb-4 border-t shrink-0"
                          style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-card)' }}
                        >
                          <button
                            type="button"
                            onClick={() => setShowDrawModal(false)}
                            className="w-full py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider text-foreground/70 hover:text-foreground hover:bg-foreground/5 active:scale-[0.99] transition-all cursor-pointer"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Playoff Matchmaker Modal */}
                {showPlayoffModal && (() => {
                  const poolMatches = matches.filter(m => m.poolId != null);
                  const regMap = new Map(approvedRegistrations.map(r => [r.registrationId || r.id, r]));
                  const qualifiersList: any[] = [];
                  const poolsListMap = new Map<number, string>();

                  poolMatches.forEach(m => {
                    if (m.poolId && m.poolName) poolsListMap.set(m.poolId, m.poolName);
                  });

                  poolsListMap.forEach((pName, pId) => {
                    const pMatches = poolMatches.filter(m => m.poolId === pId);
                    const finalMatch = pMatches.find(m => !m.nextMatchUuid) || pMatches[pMatches.length - 1];
                    if (finalMatch && finalMatch.winnerRegistrationId) {
                      const winner = regMap.get(finalMatch.winnerRegistrationId);
                      if (winner) {
                        qualifiersList.push({
                          registrationId: winner.registrationId || winner.id,
                          registrationUuid: winner.registrationUuid || winner.uuid,
                          teamName: winner.teamName || winner.players?.[0]?.playerName || 'Team',
                          poolId: pId,
                          poolName: pName,
                          rank: 1
                        });
                      }
                      const runnerUpId = finalMatch.winnerRegistrationId === finalMatch.teamARegistrationId
                        ? finalMatch.teamBRegistrationId
                        : finalMatch.teamARegistrationId;
                      if (runnerUpId && regMap.has(runnerUpId)) {
                        const runnerUp = regMap.get(runnerUpId)!;
                        qualifiersList.push({
                          registrationId: runnerUp.registrationId || runnerUp.id,
                          registrationUuid: runnerUp.registrationUuid || runnerUp.uuid,
                          teamName: runnerUp.teamName || runnerUp.players?.[0]?.playerName || 'Team',
                          poolId: pId,
                          poolName: pName,
                          rank: 2
                        });
                      }
                    }
                  });

                  const poolsArr = Array.from(poolsListMap.entries()).map(([poolId, poolName]) => ({ poolId, poolName }));

                  return (
                    <PlayoffMatchmakerModal
                      tournamentUuid={tournament.tournamentUuid!}
                      categoryName={selectedCategoryTab !== 'ALL' ? selectedCategoryTab : undefined}
                      pools={poolsArr}
                      qualifiers={qualifiersList.length > 0 ? qualifiersList : approvedRegistrations.slice(0, 8).map((r, i) => ({
                        registrationId: r.registrationId || r.id,
                        registrationUuid: r.registrationUuid || r.uuid,
                        teamName: r.teamName || r.players?.[0]?.playerName || 'Team',
                        poolId: i % 2 + 1,
                        poolName: `Pool ${String.fromCharCode(65 + (i % 2))}`,
                        rank: (i % 2) + 1
                      }))}
                      onClose={() => setShowPlayoffModal(false)}
                      onSuccess={() => {
                        setShowPlayoffModal(false);
                        MatchService.getByTournament(tournament.tournamentUuid!).then((m) => setMatches(m || []));
                      }}
                    />
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* STANDINGS TAB */}
        {activeTab === 'standings' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-black text-foreground">League Standings & Points Table</h3>
                <p className="text-xs text-foreground/50 font-medium">
                  Real-time pool standings calculated from played match set scores.
                </p>
              </div>

              {!matches.some((m) => m.poolId == null) ? (
                <button
                  onClick={handleGeneratePlayoffs}
                  disabled={isGeneratingPlayoffs}
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider disabled:opacity-50 hover:scale-105 active:scale-95 transition-all shadow-md shadow-primary/20"
                >
                  {isGeneratingPlayoffs ? 'Generating Playoffs...' : 'Generate Playoffs'}
                </button>
              ) : (
                <button
                  onClick={() => setActiveTab('draws')}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-black text-xs uppercase tracking-wider hover:bg-emerald-500/25 transition-all flex items-center gap-1.5"
                >
                  <Trophy className="w-3.5 h-3.5" /> View Playoff Bracket
                </button>
              )}
            </div>

            {standings.length > 0 ? (
              <StandingsTable standings={standings} />
            ) : (
              <div
                className="py-20 text-center rounded-2xl border border-dashed flex flex-col items-center justify-center p-6"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <Trophy className="w-12 h-12 text-foreground/30 mb-3" />
                <h4 className="text-base font-bold text-foreground mb-1">No Standings Yet</h4>
                <p className="text-xs text-foreground/50 max-w-sm">
                  Play and score pool matches to automatically compute points, sets won, and qualification standings.
                </p>
              </div>
            )}
          </div>
        )}

        {/* MATCHES TAB */}
        {activeTab === 'matches' && (
          <div className="space-y-6">
            {/* DESKTOP HEADER (hidden on mobile) */}
            <div className="hidden lg:flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-foreground">Match Schedule & Live Status</h3>
                <p className="text-xs text-foreground/50 font-medium">
                  View assigned courts, assigned umpires, match schedules, and real-time live set points.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('match setup')}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity shadow-md shadow-primary/20"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Match Setup</span>
                </button>
                {/* Slide / List Segmented Pill Toggle (Desktop) */}
                <div
                  className="inline-flex items-center p-1 rounded-full border shadow-xs shrink-0"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setLiveMatchViewMode('list')}
                    title="List View"
                    className={`w-8 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      liveMatchViewMode === 'list'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveMatchViewMode('slide')}
                    title="Slide View"
                    className={`w-8 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      liveMatchViewMode === 'slide'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <GalleryHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={fetchMatches}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-bold text-foreground/75 hover:text-foreground transition-colors"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Matches</span>
                </button>
              </div>
            </div>

            {/* MOBILE HEADER & ACTION CONTROL (visible on mobile only) */}
            <div className="block lg:hidden space-y-3">
              {/* Top Row: Title + Count | Quick Icon Actions + Slide/List Toggle */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-xl bg-primary/12 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[13px] font-black text-foreground tracking-tight truncate">
                        Live Match Center
                      </h3>
                      <span className="px-1.5 py-0.5 rounded-full bg-primary/12 text-primary text-[9.5px] font-black font-mono tabular-nums leading-none shrink-0">
                        {matches.filter((m) => m.teamARegistrationUuid != null || m.teamBRegistrationUuid != null).length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('match setup')}
                    title="Match Setup"
                    className="w-8 h-8 rounded-full border flex items-center justify-center text-primary hover:border-primary/40 active:scale-95 transition-all shadow-2xs cursor-pointer"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={fetchMatches}
                    title="Refresh Matches"
                    className="w-8 h-8 rounded-full border flex items-center justify-center text-text-muted hover:text-foreground active:scale-95 transition-all shadow-2xs cursor-pointer"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>

                  {/* Slide / List Segmented Pill Toggle */}
                  <div
                    className="inline-flex items-center p-0.5 rounded-full border shadow-2xs shrink-0"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setLiveMatchViewMode('list')}
                      title="List View"
                      className={`w-7.5 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        liveMatchViewMode === 'list'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground/60 hover:text-foreground'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveMatchViewMode('slide')}
                      title="Slide View"
                      className={`w-7.5 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        liveMatchViewMode === 'slide'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground/60 hover:text-foreground'
                      }`}
                    >
                      <GalleryHorizontal className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Unified Compact Filter Deck (Rounds + Status Segmented Bar) */}
              {(() => {
                const allScheduled = matches.filter((m) => m.teamARegistrationUuid != null || m.teamBRegistrationUuid != null);
                const totalList =
                  selectedLiveRound === 'ALL'
                    ? allScheduled
                    : allScheduled.filter((m) => liveMatchRoundInfoMap.get(m.uuid)?.key === selectedLiveRound);
                const liveCount = totalList.filter((m) => m.status === 'LIVE' || m.status === 'IN_PROGRESS').length;
                const compCount = totalList.filter((m) => m.status === 'COMPLETED').length;
                const schedCount = totalList.length - liveCount - compCount;

                return (
                  <div
                    className="rounded-2xl border p-2.5 space-y-2 shadow-2xs"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    {/* Round Filter Pills */}
                    {liveAvailableRounds.length > 0 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-wider text-text-muted pl-0.5 pr-1 shrink-0">
                          <Trophy className="w-3 h-3 text-primary" />
                          <span>Round</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedLiveRound('ALL')}
                          className={`px-2.5 py-1 rounded-xl text-[10.5px] font-bold shrink-0 transition-all border cursor-pointer ${
                            selectedLiveRound === 'ALL'
                              ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                              : 'text-text-muted hover:text-foreground'
                          }`}
                          style={
                            selectedLiveRound !== 'ALL'
                              ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }
                              : undefined
                          }
                        >
                          All ({allScheduled.length})
                        </button>
                        {liveAvailableRounds.map((round) => (
                          <button
                            key={round.key}
                            type="button"
                            onClick={() => setSelectedLiveRound(round.key)}
                            className={`px-2.5 py-1 rounded-xl text-[10.5px] font-bold shrink-0 transition-all border cursor-pointer ${
                              selectedLiveRound === round.key
                                ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                                : 'text-text-muted hover:text-foreground'
                            }`}
                            style={
                              selectedLiveRound !== round.key
                                ? { backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border-subtle)' }
                                : undefined
                            }
                          >
                            {round.label} ({round.count})
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Segmented Status Tabs */}
                    <div
                      className="flex items-center gap-1 p-1 rounded-xl border overflow-x-auto no-scrollbar"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border-subtle)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setMatchesMobileFilter('ALL')}
                        className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                          matchesMobileFilter === 'ALL'
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'text-text-muted hover:text-foreground'
                        }`}
                      >
                        All ({totalList.length})
                      </button>
                      {liveCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setMatchesMobileFilter('LIVE')}
                          className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap inline-flex items-center justify-center gap-1 transition-all cursor-pointer ${
                            matchesMobileFilter === 'LIVE'
                              ? 'bg-red-500 text-white shadow-2xs'
                              : 'text-red-600 dark:text-red-400 hover:bg-red-500/10'
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                          Live ({liveCount})
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setMatchesMobileFilter('SCHEDULED')}
                        className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                          matchesMobileFilter === 'SCHEDULED'
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'text-text-muted hover:text-foreground'
                        }`}
                      >
                        Scheduled ({schedCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setMatchesMobileFilter('COMPLETED')}
                        className={`flex-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                          matchesMobileFilter === 'COMPLETED'
                            ? 'bg-primary text-primary-foreground shadow-2xs'
                            : 'text-text-muted hover:text-foreground'
                        }`}
                      >
                        Done ({compCount})
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {matches.filter((m) => m.teamARegistrationUuid != null || m.teamBRegistrationUuid != null).length === 0 ? (
              <div
                className="py-10 sm:py-20 text-center rounded-xl sm:rounded-2xl border border-dashed flex flex-col items-center justify-center p-4 sm:p-6 shadow-2xs"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <Play className="w-8 h-8 sm:w-12 sm:h-12 text-foreground/30 mb-2 sm:mb-3" />
                <h4 className="text-sm sm:text-base font-bold text-foreground mb-1">No Matches Scheduled</h4>
                <p className="text-[11px] sm:text-xs text-foreground/50 max-w-xs sm:max-w-sm mb-4 sm:mb-6">
                  Matches will appear here after you generate the tournament bracket draw.
                </p>
                <button
                  onClick={() => setActiveTab('draws')}
                  className="h-8 px-4 rounded-lg sm:rounded-xl bg-primary text-primary-foreground font-bold text-[11px] sm:text-xs uppercase tracking-wider shadow-2xs active:scale-95 transition-all"
                >
                  Go to Draws & Brackets
                </button>
              </div>
            ) : (
              <>
                {/* 1. DESKTOP VIEW (hidden lg:...) */}
                <div
                  className={
                    liveMatchViewMode === 'slide'
                      ? 'hidden lg:flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 no-scrollbar items-stretch'
                      : 'hidden lg:grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'
                  }
                >
                  {[...matches]
                    .filter((m) => m.teamARegistrationUuid != null || m.teamBRegistrationUuid != null)
                    .filter((m) => selectedLiveRound === 'ALL' || liveMatchRoundInfoMap.get(m.uuid)?.key === selectedLiveRound)
                    .sort((a, b) => {
                      const isACompleted = a.status === 'COMPLETED';
                      const isBCompleted = b.status === 'COMPLETED';
                      if (!isACompleted && isBCompleted) return -1;
                      if (isACompleted && !isBCompleted) return 1;
                      const isALive = a.status === 'LIVE' || a.status === 'IN_PROGRESS';
                      const isBLive = b.status === 'LIVE' || b.status === 'IN_PROGRESS';
                      if (isALive && !isBLive) return -1;
                      if (!isALive && isBLive) return 1;
                      const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : (a.matchDate ? new Date(a.matchDate).getTime() : Infinity);
                      const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : (b.matchDate ? new Date(b.matchDate).getTime() : Infinity);
                      if (timeA !== timeB && !isNaN(timeA) && !isNaN(timeB)) return timeA - timeB;
                      return (typeof a.id === 'number' ? a.id : 0) - (typeof b.id === 'number' ? b.id : 0);
                    })
                    .map((match, idx) => {
                      const teamA = registrations.find(
                        (r) => r.registrationUuid === match.teamARegistrationUuid || r.uuid === match.teamARegistrationUuid
                      );
                      const teamB = registrations.find(
                        (r) => r.registrationUuid === match.teamBRegistrationUuid || r.uuid === match.teamBRegistrationUuid
                      );
                      const isLive = match.status === 'LIVE';
                      const isCompleted = match.status === 'COMPLETED';
                      const assignedCourt = courts.find((c) => c.id === match.courtId);

                      return (
                        <div
                          key={match.uuid || idx}
                          className={`rounded-2xl border p-5 flex flex-col justify-between shadow-md transition-all hover:border-primary/50 relative overflow-hidden ${
                            liveMatchViewMode === 'slide' ? 'w-[360px] shrink-0 snap-start' : ''
                          }`}
                          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                        >
                          {/* Top Accent Strip */}
                          <div
                            className={`absolute top-0 left-0 right-0 h-1 ${isLive ? 'bg-red-500 animate-pulse' : isCompleted ? 'bg-emerald-500' : 'bg-primary'
                              }`}
                          />

                          {/* Match Top Info */}
                          <div className="mb-4">
                            <div className="flex items-center justify-between gap-2 mb-2 pt-1">
                              <span className="text-[10px] font-black uppercase tracking-widest text-primary px-2.5 py-0.5 rounded-md bg-primary/10 border border-primary/20">
                                Match #{idx + 1} {match.roundName ? `· ${match.roundName}` : ''}
                              </span>

                              <span
                                className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${isLive
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                                  : isCompleted
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : 'bg-white/10 text-foreground/60 border border-white/10'
                                  }`}
                              >
                                {match.status || 'SCHEDULED'}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs text-foreground/60 font-medium pt-1">
                              <div className="flex items-center gap-1.5 truncate">
                                <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="truncate">
                                  {match.scheduledTime
                                    ? new Date(match.scheduledTime).toLocaleTimeString('en-US', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                      hour12: true,
                                    })
                                    : 'Time TBA'}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 truncate">
                                <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                <span className="truncate">{assignedCourt ? assignedCourt.name : 'No Court'}</span>
                              </div>

                              <div className="flex items-center gap-1.5 truncate col-span-2 text-[11px] pt-1 mt-0.5 border-t border-white/5">
                                <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                                <span className="truncate">
                                  {match.umpirePhone ? (
                                    <span className="text-foreground/85 font-semibold">Umpire: <span className="font-mono text-emerald-400">{match.umpirePhone}</span></span>
                                  ) : (
                                    <span className="text-amber-400/80 italic font-medium">Umpire: Not Assigned</span>
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Teams Box */}
                          <div className="space-y-2 mb-5">
                            {/* Team A */}
                            <div
                              className="flex items-center justify-between p-3 rounded-xl border text-xs font-bold"
                              style={{
                                backgroundColor: 'var(--athlon-surface)',
                                borderColor: 'var(--athlon-border-subtle)',
                              }}
                            >
                              <span className={`truncate ${!teamA ? 'text-foreground/40 italic' : 'text-foreground'}`}>
                                {teamA ? teamA.teamName : 'TBD'}
                              </span>
                              {isCompleted && match.winnerRegistrationUuid === (teamA?.registrationUuid || teamA?.uuid) && (
                                <span className="text-[10px] font-black text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10">
                                  WINNER
                                </span>
                              )}
                            </div>

                            <div className="text-center text-[10px] font-black text-foreground/40 uppercase tracking-widest">
                              VS
                            </div>

                            {/* Team B */}
                            <div
                              className="flex items-center justify-between p-3 rounded-xl border text-xs font-bold"
                              style={{
                                backgroundColor: 'var(--athlon-surface)',
                                borderColor: 'var(--athlon-border-subtle)',
                              }}
                            >
                              <span className={`truncate ${!teamB ? 'text-foreground/40 italic' : 'text-foreground'}`}>
                                {teamB ? teamB.teamName : 'TBD'}
                              </span>
                              {isCompleted && match.winnerRegistrationUuid === (teamB?.registrationUuid || teamB?.uuid) && (
                                <span className="text-[10px] font-black text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10">
                                  WINNER
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Footer */}
                          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                            {tournament.tournamentType === 'TEAM_EVENT' ? (
                              <button
                                onClick={() => setSelectedTeamEventMatch(match)}
                                className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5 shadow-md shadow-primary/20"
                              >
                                <Play className="w-3.5 h-3.5 fill-current stroke-0" />
                                <span>Team Tie Control</span>
                              </button>
                            ) : isLive ? (
                              <button
                                onClick={() => router.push(`/live-score/${match.uuid}`)}
                                className="w-full py-2.5 rounded-xl bg-red-500/20 text-red-400 border border-red-500/30 font-bold text-xs uppercase tracking-wider hover:bg-red-500/30 transition-all flex items-center justify-center gap-1.5 animate-pulse"
                              >
                                <Radio className="w-3.5 h-3.5" />
                                <span>View Live Score</span>
                              </button>
                            ) : isCompleted ? (
                              <button
                                onClick={() => router.push(`/live-score/${match.uuid}`)}
                                className="w-full py-2.5 rounded-xl border border-white/10 bg-white/5 text-foreground hover:bg-white/10 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
                              >
                                <Eye className="w-3.5 h-3.5 text-primary" />
                                <span>View Scorecard</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => setActiveTab('match setup')}
                                className="w-full py-2.5 rounded-xl border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                                <span>{match.umpirePhone ? 'Manage in Match Setup' : 'Assign Umpire & Court'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>

                {/* 2. MOBILE VIEW (lg:hidden) - Slide Carousel / Vertical List */}
                <div
                  className={
                    liveMatchViewMode === 'slide'
                      ? 'flex lg:hidden gap-3.5 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 no-scrollbar items-stretch'
                      : 'block lg:hidden space-y-3.5'
                  }
                >
                  {[...matches]
                    .filter((m) => m.teamARegistrationUuid != null || m.teamBRegistrationUuid != null)
                    .filter((m) => selectedLiveRound === 'ALL' || liveMatchRoundInfoMap.get(m.uuid)?.key === selectedLiveRound)
                    .filter((m) => {
                      if (matchesMobileFilter === 'LIVE') return m.status === 'LIVE' || m.status === 'IN_PROGRESS';
                      if (matchesMobileFilter === 'COMPLETED') return m.status === 'COMPLETED';
                      if (matchesMobileFilter === 'SCHEDULED') return m.status !== 'COMPLETED' && m.status !== 'LIVE' && m.status !== 'IN_PROGRESS';
                      return true;
                    })
                    .sort((a, b) => {
                      const isACompleted = a.status === 'COMPLETED';
                      const isBCompleted = b.status === 'COMPLETED';
                      if (!isACompleted && isBCompleted) return -1;
                      if (isACompleted && !isBCompleted) return 1;
                      const isALive = a.status === 'LIVE' || a.status === 'IN_PROGRESS';
                      const isBLive = b.status === 'LIVE' || b.status === 'IN_PROGRESS';
                      if (isALive && !isBLive) return -1;
                      if (!isALive && isBLive) return 1;
                      const timeA = a.scheduledTime ? new Date(a.scheduledTime).getTime() : (a.matchDate ? new Date(a.matchDate).getTime() : Infinity);
                      const timeB = b.scheduledTime ? new Date(b.scheduledTime).getTime() : (b.matchDate ? new Date(b.matchDate).getTime() : Infinity);
                      if (timeA !== timeB && !isNaN(timeA) && !isNaN(timeB)) return timeA - timeB;
                      return (typeof a.id === 'number' ? a.id : 0) - (typeof b.id === 'number' ? b.id : 0);
                    })
                    .map((match, idx) => {
                      const teamA = registrations.find(
                        (r) => r.registrationUuid === match.teamARegistrationUuid || r.uuid === match.teamARegistrationUuid
                      );
                      const teamB = registrations.find(
                        (r) => r.registrationUuid === match.teamBRegistrationUuid || r.uuid === match.teamBRegistrationUuid
                      );
                      const isLive = match.status === 'LIVE' || match.status === 'IN_PROGRESS';
                      const isCompleted = match.status === 'COMPLETED';
                      const assignedCourt = courts.find((c) => c.id === match.courtId);
                      const isReady = !isCompleted && !isLive && !!match.courtId && !!match.umpirePhone;

                      const winnerA =
                        isCompleted &&
                        Boolean(
                          (teamA?.registrationUuid && match.winnerRegistrationUuid === teamA.registrationUuid) ||
                            (teamA?.uuid && match.winnerRegistrationUuid === teamA.uuid)
                        );
                      const winnerB =
                        isCompleted &&
                        Boolean(
                          (teamB?.registrationUuid && match.winnerRegistrationUuid === teamB.registrationUuid) ||
                            (teamB?.uuid && match.winnerRegistrationUuid === teamB.uuid)
                        );
                      const cleanTeamLabel = (raw?: string | null) =>
                        (raw || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
                      const formattedTime = match.scheduledTime
                        ? new Date(match.scheduledTime).toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true,
                          })
                        : 'Time TBA';

                      const renderTeamSide = (team: typeof teamA, isWinner: boolean) => {
                        if (!team) {
                          return (
                            <div className="flex items-center gap-2.5 py-0.5">
                              <div
                                className="w-8 h-8 rounded-full border flex items-center justify-center text-text-muted shrink-0"
                                style={{
                                  backgroundColor: 'var(--athlon-card)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                <Users className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-xs font-bold italic text-text-muted">TBD (Winner)</span>
                            </div>
                          );
                        }

                        const players = team.players && team.players.length > 0 ? team.players : null;
                        return (
                          <div className="space-y-1.5">
                            {players ? (
                              players.map((p, pIdx) => (
                                <div key={pIdx} className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <img
                                      src={resolvePlayerPhoto(p)}
                                      alt={p.playerName}
                                      className="w-8 h-8 rounded-full object-cover border shrink-0 shadow-2xs"
                                      style={{ borderColor: 'var(--athlon-border)' }}
                                    />
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="text-[13px] font-black text-foreground truncate leading-tight">
                                        {cleanTeamLabel(p.playerName)}
                                      </span>
                                      {isWinner && (
                                        <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                      )}
                                    </div>
                                  </div>
                                  {p.phoneNumber && (
                                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold font-mono text-text-muted shrink-0">
                                      <Phone className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                      <span>{p.phoneNumber}</span>
                                    </span>
                                  )}
                                </div>
                              ))
                            ) : (
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <div className="w-8 h-8 rounded-full bg-primary/15 text-primary border border-primary/25 flex items-center justify-center text-[10px] font-black shrink-0">
                                    {cleanTeamLabel(team.teamName).substring(0, 2).toUpperCase()}
                                  </div>
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-[13px] font-black text-foreground truncate leading-tight">
                                      {cleanTeamLabel(team.teamName)}
                                    </span>
                                    {isWinner && (
                                      <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      };

                      return (
                        <div
                          key={match.uuid || idx}
                          className={`rounded-3xl border overflow-hidden shadow-xs transition-all flex flex-col justify-between ${
                            liveMatchViewMode === 'slide' ? 'w-[86vw] max-w-[360px] shrink-0 snap-center' : ''
                          }`}
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {/* Top Section: Header + Meta + Matchup */}
                          <div className="p-4 space-y-3">
                            {/* Header Row: Match Number + Time/Court + Status Pill */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-primary px-2 py-0.5 rounded-md bg-primary/12 border border-primary/20">
                                    Match {idx + 1}
                                  </span>
                                  {(match.roundName || liveMatchRoundInfoMap.get(match.uuid)?.label) && (
                                    <span
                                      className="text-[9.5px] font-bold text-text-muted px-2 py-0.5 rounded-md border uppercase tracking-wide truncate"
                                      style={{
                                        backgroundColor: 'var(--athlon-surface)',
                                        borderColor: 'var(--athlon-border)',
                                      }}
                                    >
                                      {match.roundName || liveMatchRoundInfoMap.get(match.uuid)?.label}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2.5 text-[11px] font-semibold text-text-muted">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-sky-500 shrink-0" />
                                    <span>{formattedTime}</span>
                                  </span>
                                  <span className="opacity-35">·</span>
                                  <span className="inline-flex items-center gap-1 truncate">
                                    <MapPin className="w-3 h-3 text-amber-500 shrink-0" />
                                    <span className="truncate">{assignedCourt ? assignedCourt.name : 'Court TBA'}</span>
                                  </span>
                                </div>
                              </div>

                              {/* Status Chip */}
                              {isLive ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-red-500/12 text-red-600 dark:text-red-400 border border-red-500/25 shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                  Live
                                </span>
                              ) : isCompleted ? (
                                <span className="px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 shrink-0">
                                  Completed
                                </span>
                              ) : isReady ? (
                                <span className="px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-primary/12 text-primary border border-primary/25 shrink-0">
                                  Ready
                                </span>
                              ) : (
                                <span
                                  className="px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-wider border text-text-muted shrink-0"
                                  style={{
                                    backgroundColor: 'var(--athlon-surface)',
                                    borderColor: 'var(--athlon-border)',
                                  }}
                                >
                                  Scheduled
                                </span>
                              )}
                            </div>

                            {/* Teams Matchup Box */}
                            <div
                              className="rounded-2xl border p-3 space-y-2.5"
                              style={{
                                backgroundColor: 'var(--athlon-surface)',
                                borderColor: 'var(--athlon-border-subtle)',
                              }}
                            >
                              {renderTeamSide(teamA, winnerA)}

                              <div className="flex items-center gap-2">
                                <div className="h-px flex-1" style={{ backgroundColor: 'var(--athlon-border-subtle)' }} />
                                <span className="text-[9px] font-black italic text-primary uppercase tracking-widest px-1.5">
                                  VS
                                </span>
                                <div className="h-px flex-1" style={{ backgroundColor: 'var(--athlon-border-subtle)' }} />
                              </div>

                              {renderTeamSide(teamB, winnerB)}
                            </div>
                          </div>

                          {/* Footer Band: Umpire + Action CTA */}
                          <div
                            className="px-4 py-3 border-t flex items-center justify-between gap-2.5"
                            style={{
                              backgroundColor: 'var(--athlon-surface)',
                              borderColor: 'var(--athlon-border-subtle)',
                            }}
                          >
                            <div className="flex items-center gap-1.5 min-w-0 text-[11px]">
                              <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              {match.umpirePhone ? (
                                <span className="truncate font-semibold text-text-muted">
                                  Umpire:{' '}
                                  <span className="font-mono font-bold text-foreground">{match.umpirePhone}</span>
                                </span>
                              ) : (
                                <span className="truncate italic text-text-muted">No Umpire</span>
                              )}
                            </div>

                            {tournament.tournamentType === 'TEAM_EVENT' ? (
                              <button
                                onClick={() => setSelectedTeamEventMatch(match)}
                                className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-extrabold text-[11px] uppercase tracking-wider hover:opacity-95 active:scale-95 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                              >
                                <Play className="w-3 h-3 fill-current stroke-0" />
                                <span>Tie Control</span>
                              </button>
                            ) : isLive ? (
                              <button
                                onClick={() => router.push(`/live-score/${match.uuid}`)}
                                className="px-3.5 py-2 rounded-xl bg-red-500 text-white font-extrabold text-[11px] uppercase tracking-wider hover:bg-red-600 active:scale-95 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                              >
                                <Radio className="w-3.5 h-3.5" />
                                <span>Live Score</span>
                              </button>
                            ) : isCompleted ? (
                              <button
                                onClick={() => router.push(`/live-score/${match.uuid}`)}
                                className="px-3.5 py-2 rounded-xl border font-bold text-[11px] uppercase tracking-wider text-foreground hover:border-primary/40 active:scale-95 transition-all inline-flex items-center gap-1.5 shrink-0"
                                style={{
                                  backgroundColor: 'var(--athlon-card)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                <Eye className="w-3.5 h-3.5 text-primary" />
                                <span>Scorecard</span>
                              </button>
                            ) : (
                              <button
                                onClick={() => setActiveTab('match setup')}
                                className="px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-extrabold text-[11px] uppercase tracking-wider hover:opacity-95 active:scale-95 transition-all inline-flex items-center gap-1.5 shrink-0 shadow-xs"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                                <span>{match.umpirePhone ? 'Setup' : 'Assign'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </>
            )}
          </div>
        )}

        {/* LIVESTREAM TAB */}
        {activeTab === 'livestream' && (
          <div className="space-y-6">
            <LiveStreamSettings tournamentId={tournamentId} tournamentName={tournament.name} />
          </div>
        )}

        {/* MATCH SETUP TAB */}
        {activeTab === 'match setup' && (
          <div className="space-y-6">
            <MatchSetupSettings tournamentId={tournamentId} />
          </div>
        )}
      </div>

      {/* Team Event Modal */}
      {selectedTeamEventMatch && (
        <TeamEventControlRoom
          match={selectedTeamEventMatch}
          registrations={registrations}
          onClose={() => setSelectedTeamEventMatch(null)}
          onUpdate={fetchMatches}
        />
      )}

      {/* ── In-page modal dialog (alert / confirm) ──────────────── */}
      {modalDialog?.open && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => (modalDialog.kind.startsWith('alert') ? closeModal(false) : undefined)}
          />

          {/* Dialog */}
          <div
            className="relative w-full max-w-sm rounded-3xl border shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            {/* Top accent */}
            <div
              className={`h-1 w-full ${modalDialog.kind === 'alert-error' || modalDialog.kind === 'confirm-danger'
                ? 'bg-red-500'
                : 'bg-emerald-500'
                }`}
            />

            <div className="p-6 space-y-4">
              {/* Icon + Title */}
              <div className="flex items-start gap-4">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${modalDialog.kind === 'alert-error' || modalDialog.kind === 'confirm-danger'
                    ? 'bg-red-500/15 text-red-400'
                    : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                >
                  {modalDialog.kind === 'alert-error' || modalDialog.kind === 'confirm-danger' ? (
                    <AlertCircle className="w-5 h-5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                </div>
                <div className="space-y-1 pt-0.5">
                  <h3 className="text-sm font-black text-foreground tracking-tight">{modalDialog.title}</h3>
                  <p className="text-xs text-foreground/60 leading-relaxed">{modalDialog.message}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 pt-2">
                {/* Cancel — only shown for confirm dialogs */}
                {(modalDialog.kind === 'confirm-danger' || modalDialog.kind === 'confirm-info') && (
                  <button
                    onClick={() => closeModal(false)}
                    className="flex-1 py-2.5 rounded-xl border text-xs font-black uppercase tracking-wider text-foreground/70 hover:text-foreground transition-colors"
                    style={{ borderColor: 'var(--athlon-border)', backgroundColor: 'var(--athlon-surface)' }}
                  >
                    Cancel
                  </button>
                )}

                {/* Primary action */}
                <button
                  onClick={() => closeModal(true)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all hover:opacity-90 ${modalDialog.kind === 'alert-error' || modalDialog.kind === 'confirm-danger'
                    ? 'bg-red-500 text-white shadow-md shadow-red-500/30'
                    : 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                    }`}
                >
                  {modalDialog.confirmLabel || 'OK'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Athlete Photo Verification Modal ──────────────── */}
      {previewPhotoModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={() => setPreviewPhotoModal(null)}
          />

          <div
            className="relative w-full max-w-sm sm:max-w-md rounded-3xl border shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-black uppercase tracking-wider text-foreground truncate">
                    Athlete Photo Verification
                  </h3>
                  <p className="text-[10.5px] text-foreground/50 truncate">{previewPhotoModal.teamName}</p>
                </div>
              </div>

              <button
                onClick={() => setPreviewPhotoModal(null)}
                className="w-8 h-8 rounded-full bg-foreground/5 hover:bg-foreground/10 flex items-center justify-center text-foreground/70 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Athlete Photo Large Display */}
            <div className="p-5 flex flex-col items-center text-center space-y-4">
              <div className="w-52 h-52 sm:w-60 sm:h-60 rounded-2xl overflow-hidden border-2 border-primary/30 shadow-xl relative bg-black/20 flex items-center justify-center">
                <img
                  src={previewPhotoModal.url}
                  alt={previewPhotoModal.playerName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h4 className="text-lg font-black text-foreground">{previewPhotoModal.playerName}</h4>
                {previewPhotoModal.phone && (
                  <p className="text-xs font-mono text-foreground/50 mt-0.5">{previewPhotoModal.phone}</p>
                )}
              </div>

              {/* Verification Action Buttons */}
              {(() => {
                const modalReg = registrations.find(
                  (r) => (r.registrationUuid || r.uuid) === previewPhotoModal.regUuid
                );
                const isModalApproved = modalReg ? modalReg.status === 'APPROVED' : previewPhotoModal.status === 'APPROVED';
                const isModalRejected = modalReg ? modalReg.status === 'REJECTED' : previewPhotoModal.status === 'REJECTED';

                return (
                  <div className="w-full grid grid-cols-2 gap-2.5 pt-2">
                    <button
                      disabled={isModalRejected}
                      onClick={() => {
                        handleReject(previewPhotoModal.regUuid);
                        setPreviewPhotoModal(null);
                      }}
                      className={`py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${isModalRejected
                        ? 'bg-red-500/10 text-red-500/60 border border-red-500/20 cursor-default'
                        : 'bg-red-500/15 text-red-500 dark:text-red-400 border border-red-500/30 hover:bg-red-500/25 active:scale-95'
                        }`}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{isModalRejected ? 'Rejected' : 'Reject'}</span>
                    </button>

                    <button
                      disabled={isModalApproved}
                      onClick={() => {
                        handleApprove(previewPhotoModal.regUuid);
                        setPreviewPhotoModal(null);
                      }}
                      className={`py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${isModalApproved
                        ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 cursor-default'
                        : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 active:scale-95'
                        }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isModalApproved ? 'Approved' : 'Approve'}</span>
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
