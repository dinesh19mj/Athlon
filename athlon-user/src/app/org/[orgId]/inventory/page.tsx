'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import {
  ClubInventoryService,
  ClubInventoryItem,
  ClubInventoryLog,
  InventorySummary,
  CreateInventoryItemPayload,
  AdjustStockPayload
} from '@/lib/api/clubInventory';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { UserService } from '@/lib/api/user';
import AcademyInventoryView from '@/components/academy/AcademyInventoryView';
import OrganizerInventoryView from '@/components/organizer/OrganizerInventoryView';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  X,
  Loader2,
  Trash2,
  Edit3,
  Archive,
  ArrowUpRight,
  ArrowDownRight,
  History,
  MapPin,
  Tag,
  SlidersHorizontal,
  ChevronDown,
  Sparkles,
  DollarSign,
  Layers,
  BarChart3,
  Lock,
  Boxes,
  TrendingUp,
  Check,
  ChevronRight,
  ShieldAlert,
  IndianRupee,
  ShieldCheck,
} from 'lucide-react';
import { useOrgRole } from '@/hooks/use-org-role';

const CATEGORIES = [
  { id: 'SHUTTLES', label: 'Shuttles & Tubes', icon: '🏸', color: 'from-blue-500/20 to-blue-600/10 text-blue-400' },
  { id: 'BALLS', label: 'Balls', icon: '⚽', color: 'from-amber-500/20 to-amber-600/10 text-amber-400' },
  { id: 'RACQUETS', label: 'Racquets & Paddles', icon: '🎾', color: 'from-emerald-500/20 to-emerald-600/10 text-emerald-400' },
  { id: 'APPAREL', label: 'Bibs & Apparel', icon: '🎽', color: 'from-purple-500/20 to-purple-600/10 text-purple-400' },
  { id: 'MEDICAL', label: 'First Aid & Medical', icon: '⚕️', color: 'from-rose-500/20 to-rose-600/10 text-rose-400' },
  { id: 'TRAINING_GEAR', label: 'Training Cones & Ladders', icon: '🔺', color: 'from-yellow-500/20 to-yellow-600/10 text-yellow-400' },
  { id: 'NETS_POSTS', label: 'Nets & Court Hardware', icon: '🥅', color: 'from-indigo-500/20 to-indigo-600/10 text-indigo-400' },
  { id: 'OTHER', label: 'Other Supplies', icon: '📦', color: 'from-slate-500/20 to-slate-600/10 text-slate-400' }
];

const UNITS = ['Tubes', 'Pieces', 'Sets', 'Boxes', 'Pairs', 'Bottles', 'Units'];

export default function InventoryPage() {
  const params = useParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization, organizations } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const org = activeOrg || organizations?.find((o) => o.id === orgIdParam);

  const orgUuid = (org?.id || orgIdParam) as string;

  if (org?.type === 'ACADEMY') {
    return <AcademyInventoryView orgUuid={orgUuid} orgName={org.name || 'Academy'} />;
  }

  if (org?.type === 'ORGANIZER' || org?.type === 'ASSOCIATION') {
    return <OrganizerInventoryView orgUuid={orgUuid} orgName={org.name || 'Organizer'} />;
  }

  return <ClubInventoryView orgUuid={orgUuid} orgName={org?.name || 'Club'} org={org} />;
}

function ClubInventoryView({ orgUuid, orgName, org }: { orgUuid: string; orgName: string; org?: any }) {
  const { role, isAdmin, canManage } = useOrgRole(orgUuid);

  const [items, setItems] = useState<ClubInventoryItem[]>([]);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [logs, setLogs] = useState<ClubInventoryLog[]>([]);
  const [members, setMembers] = useState<OrganizationMemberResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [isLogDrawerOpen, setIsLogDrawerOpen] = useState(false);
  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState<ClubInventoryItem | null>(null);
  const [editingItem, setEditingItem] = useState<ClubInventoryItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State for Add / Edit Item
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('SHUTTLES');
  const [formQuantity, setFormQuantity] = useState('10');
  const [formMinThreshold, setFormMinThreshold] = useState('3');
  const [formUnit, setFormUnit] = useState('Tubes');
  const [formLocation, setFormLocation] = useState('');
  const [formUnitCost, setFormUnitCost] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Form State for Stock Adjustment
  const [adjustChangeType, setAdjustChangeType] = useState<'RESTOCK' | 'CONSUMED' | 'ADJUSTMENT' | 'DAMAGED'>('CONSUMED');
  const [adjustAmount, setAdjustAmount] = useState('1');
  const [adjustMemberUuid, setAdjustMemberUuid] = useState('');
  const [adjustNotes, setAdjustNotes] = useState('');
  const [isMemberDropdownOpen, setIsMemberDropdownOpen] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');

  useEffect(() => {
    if (orgUuid) {
      loadData();
      OrganizationService.getMembers(orgUuid).then((res) => {
        const memList = Array.isArray(res) ? res : ((res as any)?.data || []);
        setMembers(memList);
      }).catch(() => {});
    }
  }, [orgUuid, selectedCategory, selectedStatus]);

  const loadData = async () => {
    try {
      setLoading(true);
      const catParam = selectedCategory === 'ALL' ? undefined : selectedCategory;
      const statusParam = selectedStatus === 'ALL' ? undefined : selectedStatus;

      const [itemsRes, sumRes] = await Promise.allSettled([
        ClubInventoryService.getItems(orgUuid, catParam, statusParam),
        ClubInventoryService.getSummary(orgUuid)
      ]);

      if (itemsRes.status === 'fulfilled') {
        const list = Array.isArray(itemsRes.value) ? itemsRes.value : ((itemsRes.value as any)?.data || []);
        setItems(list);
      }

      if (sumRes.status === 'fulfilled') {
        const sum = (sumRes.value as any)?.data || sumRes.value;
        setSummary(sum);
      }
    } catch (err) {
      console.error('Failed to load inventory data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const openAddModal = (itemToEdit?: ClubInventoryItem) => {
    if (itemToEdit) {
      setEditingItem(itemToEdit);
      setFormName(itemToEdit.itemName);
      setFormCategory(itemToEdit.category);
      setFormQuantity(String(itemToEdit.quantity));
      setFormMinThreshold(String(itemToEdit.minThreshold));
      setFormUnit(itemToEdit.unit || 'Units');
      setFormLocation(itemToEdit.location || '');
      setFormUnitCost(itemToEdit.unitCost ? String(itemToEdit.unitCost) : '');
      setFormNotes(itemToEdit.notes || '');
    } else {
      setEditingItem(null);
      setFormName('');
      setFormCategory('SHUTTLES');
      setFormQuantity('10');
      setFormMinThreshold('3');
      setFormUnit('Tubes');
      setFormLocation('');
      setFormUnitCost('');
      setFormNotes('');
    }
    setIsAddModalOpen(true);
  };

  const openAdjustModal = (item: ClubInventoryItem, defaultType: 'CONSUMED' | 'RESTOCK' = 'CONSUMED') => {
    setSelectedItemForAdjust(item);
    setAdjustChangeType(defaultType);
    setAdjustAmount('1');
    setAdjustMemberUuid('');
    setAdjustNotes('');
    setIsMemberDropdownOpen(false);
    setMemberSearchQuery('');
    setIsAdjustModalOpen(true);
  };

  const openLogDrawer = async () => {
    try {
      setIsLogDrawerOpen(true);
      const res = await ClubInventoryService.getLogs(orgUuid);
      const logList = Array.isArray(res) ? res : ((res as any)?.data || []);
      setLogs(logList);
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    try {
      setSubmitting(true);
      if (editingItem) {
        await ClubInventoryService.updateItem({
          itemUuid: editingItem.itemUuid,
          itemName: formName.trim(),
          category: formCategory,
          quantity: parseInt(formQuantity || '0', 10),
          minThreshold: parseInt(formMinThreshold || '5', 10),
          unit: formUnit,
          location: formLocation.trim() || undefined,
          unitCost: formUnitCost ? parseFloat(formUnitCost) : undefined,
          notes: formNotes.trim() || undefined
        });
        setToastMessage('Item updated successfully!');
      } else {
        const payload: CreateInventoryItemPayload = {
          organizationUuid: orgUuid,
          itemName: formName.trim(),
          category: formCategory,
          quantity: parseInt(formQuantity || '0', 10),
          minThreshold: parseInt(formMinThreshold || '5', 10),
          unit: formUnit,
          location: formLocation.trim() || undefined,
          unitCost: formUnitCost ? parseFloat(formUnitCost) : undefined,
          notes: formNotes.trim() || undefined
        };
        await ClubInventoryService.createItem(payload);
        setToastMessage('Item added to inventory!');
      }

      setIsAddModalOpen(false);
      setTimeout(() => setToastMessage(null), 3000);
      loadData();
    } catch (err) {
      console.error('Failed to save item:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStockAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForAdjust || !adjustAmount || parseInt(adjustAmount, 10) <= 0) return;

    try {
      setSubmitting(true);
      const qtyNum = parseInt(adjustAmount, 10);
      const multiplier = (adjustChangeType === 'CONSUMED' || adjustChangeType === 'DAMAGED') ? -1 : 1;
      const change = qtyNum * multiplier;

      const payload: AdjustStockPayload = {
        itemUuid: selectedItemForAdjust.itemUuid,
        changeType: adjustChangeType,
        quantityChange: change,
        memberUuid: adjustMemberUuid && adjustMemberUuid.trim() !== '' ? adjustMemberUuid.trim() : undefined,
        notes: adjustNotes.trim() || undefined
      };

      await ClubInventoryService.adjustStock(payload);
      setIsAdjustModalOpen(false);
      setToastMessage(`Stock updated: ${change > 0 ? `+${change}` : change} ${selectedItemForAdjust.unit || 'units'}`);
      setTimeout(() => setToastMessage(null), 3000);
      loadData();
    } catch (err) {
      console.error('Failed to adjust stock:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickChange = async (item: ClubInventoryItem, diff: number) => {
    try {
      const payload: AdjustStockPayload = {
        itemUuid: item.itemUuid,
        changeType: diff > 0 ? 'RESTOCK' : 'CONSUMED',
        quantityChange: diff,
        notes: diff > 0 ? 'Quick restock (+1)' : 'Quick match consumption (-1)'
      };
      await ClubInventoryService.adjustStock(payload);
      setToastMessage(`${diff > 0 ? `+${diff}` : diff} ${item.unit || 'unit'} updated!`);
      setTimeout(() => setToastMessage(null), 2500);
      loadData();
    } catch (err) {
      console.error('Failed quick change:', err);
    }
  };

  const handleDelete = async (itemUuid: string) => {
    if (!confirm('Are you sure you want to delete this inventory item?')) return;

    try {
      await ClubInventoryService.deleteItem(itemUuid);
      setItems((prev) => prev.filter((i) => i.itemUuid !== itemUuid));
      setToastMessage('Item removed from inventory.');
      setTimeout(() => setToastMessage(null), 3000);
      loadData();
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.location || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchStatus = selectedStatus === 'ALL' || item.status === selectedStatus;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [items, searchTerm, selectedCategory, selectedStatus]);

  // Category item counts for badges
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((it) => {
      map[it.category] = (map[it.category] || 0) + 1;
    });
    return map;
  }, [items]);

  return (
    <div className="min-h-[calc(100vh-80px)] bg-background pb-32">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 md:left-auto md:right-6 md:translate-x-0 z-[110] flex items-center gap-2.5 bg-emerald-950/95 border border-emerald-500/40 text-emerald-300 px-5 py-3 rounded-full shadow-2xl backdrop-blur-md animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 📱 MOBILE VIEW (RE-DESIGNED EXCLUSIVELY FOR MOBILE SCREENS)               */}
      {/* ========================================================================= */}
      <div className="block md:hidden px-3.5 pt-2.5 pb-24 space-y-3.5 animate-in fade-in duration-300">

        {/* 1. Unified Hero Header & Interactive 4-Column Telemetry Card */}
        <div
          className="rounded-[22px] border shadow-xs overflow-hidden"
          style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
        >
          <div className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                <Package className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-black text-foreground tracking-tight leading-tight truncate">
                  Gear &amp; Vault
                </h1>
                <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                  {org?.name || orgName || 'Club Inventory'} • {items.length} {items.length === 1 ? 'item' : 'items'}
                  {summary && summary.estimatedTotalValue > 0
                    ? ` • ₹${summary.estimatedTotalValue.toLocaleString('en-IN')}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={openLogDrawer}
                className="h-9 px-2.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center gap-1.5 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 cursor-pointer"
                title="Audit Logs"
              >
                <History className="w-3.5 h-3.5 text-primary" />
                <span>Logs</span>
              </button>
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="w-9 h-9 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/75 hover:text-foreground transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
                title="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
              </button>
            </div>
          </div>

          {/* Interactive 4-Column Stock Telemetry Strip (Tap to Filter) */}
          <div className="grid grid-cols-4 divide-x divide-border/60 border-t border-border/70 bg-surface/55 text-center">
            <button
              type="button"
              onClick={() => setSelectedStatus('ALL')}
              className={`py-2.5 px-1.5 transition-colors cursor-pointer ${
                selectedStatus === 'ALL' ? 'bg-primary/10' : 'hover:bg-surface'
              }`}
            >
              <div className="text-sm font-mono font-black text-primary leading-tight">
                {summary?.totalQuantity ?? 0}
              </div>
              <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
                Units
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatus(selectedStatus === 'IN_STOCK' ? 'ALL' : 'IN_STOCK')}
              className={`py-2.5 px-1.5 transition-colors cursor-pointer ${
                selectedStatus === 'IN_STOCK' ? 'bg-emerald-500/15' : 'hover:bg-surface'
              }`}
            >
              <div className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400 leading-tight">
                {summary?.inStockCount || 0}
              </div>
              <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
                Ready
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatus(selectedStatus === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK')}
              className={`py-2.5 px-1.5 transition-colors cursor-pointer ${
                selectedStatus === 'LOW_STOCK' ? 'bg-amber-500/15' : 'hover:bg-surface'
              }`}
            >
              <div className="text-sm font-mono font-black text-amber-600 dark:text-amber-400 leading-tight">
                {summary?.lowStockCount || 0}
              </div>
              <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
                Low
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStatus(selectedStatus === 'OUT_OF_STOCK' ? 'ALL' : 'OUT_OF_STOCK')}
              className={`py-2.5 px-1.5 transition-colors cursor-pointer ${
                selectedStatus === 'OUT_OF_STOCK' ? 'bg-rose-500/15' : 'hover:bg-surface'
              }`}
            >
              <div className="text-sm font-mono font-black text-rose-600 dark:text-rose-400 leading-tight">
                {summary?.outOfStockCount || 0}
              </div>
              <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
                Out
              </div>
            </button>
          </div>
        </div>

        {/* 2. Search & Category Filter Pills */}
        <div className="space-y-2.5">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search shuttles, balls, racquets, racks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-2xl border pl-10 pr-9 py-2.5 text-xs font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary transition-all shadow-2xs"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
                selectedCategory === 'ALL'
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
              }`}
            >
              <span>All</span>
              <span className={`text-[10px] font-mono ${selectedCategory === 'ALL' ? 'opacity-85' : 'text-muted-foreground'}`}>
                {items.length}
              </span>
            </button>
            {CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] || 0;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(isSelected ? 'ALL' : cat.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label.split(' ')[0]}</span>
                  {count > 0 && (
                    <span className={`text-[10px] font-mono font-bold px-1.5 rounded-full ${
                      isSelected ? 'bg-black/15 text-primary-foreground' : 'bg-surface text-muted-foreground'
                    }`}>
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {(selectedStatus !== 'ALL' || selectedCategory !== 'ALL' || searchTerm) && (
            <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-muted-foreground">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span>Filtered:</span>
                {selectedStatus !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-full bg-surface border border-border/80 text-foreground text-[10px] font-bold uppercase">
                    {selectedStatus.replace(/_/g, ' ')}
                  </span>
                )}
                {selectedCategory !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-full bg-primary/12 text-primary text-[10px] font-bold">
                    {CATEGORIES.find(c => c.id === selectedCategory)?.label || selectedCategory}
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setSelectedCategory('ALL');
                  setSelectedStatus('ALL');
                  setSearchTerm('');
                }}
                className="text-primary font-bold text-[11px] shrink-0 cursor-pointer"
              >
                Reset
              </button>
            </div>
          )}
        </div>

        {/* 3. Mobile Inventory Cards Stream */}
        <div className="space-y-2.5">
          {loading ? (
            <div
              className="py-14 flex flex-col items-center justify-center gap-3 rounded-[22px] border"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-primary animate-spin" />
              </div>
              <p className="text-xs text-muted-foreground font-semibold">Loading club gear...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div
              className="py-9 px-5 text-center rounded-[22px] border shadow-xs flex flex-col items-center gap-3"
              style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
            >
              <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-black text-foreground">
                  {items.length === 0 ? 'No Gear Added Yet' : 'No Items Match Filter'}
                </h3>
                <p className="text-xs text-muted-foreground max-w-[260px] mx-auto mt-1 leading-relaxed">
                  {items.length === 0
                    ? 'Track shuttle tubes, court nets, racquets, and club supplies in one place.'
                    : 'Try clearing your search or switching category and status filters.'}
                </p>
              </div>
              {canManage && (
                <button
                  onClick={() => openAddModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-black shadow-sm shadow-primary/20 active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[3]" /> Add New Gear
                </button>
              )}
            </div>
          ) : (
            filteredItems.map((item) => {
              const catObj = CATEGORIES.find((c) => c.id === item.category);
              const isOutOfStock = item.status === 'OUT_OF_STOCK' || item.quantity <= 0;
              const isLowStock = item.status === 'LOW_STOCK' && !isOutOfStock;
              const safeMax = Math.max(item.minThreshold * 2, 10);
              const fillPct = Math.min(100, Math.max(isOutOfStock ? 0 : 8, (item.quantity / safeMax) * 100));

              return (
                <div
                  key={`mobile-${item.itemUuid}`}
                  className="p-3.5 rounded-[20px] border shadow-xs space-y-3 relative overflow-hidden"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* Top Bar: Icon, Name, Category & Status Badge */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 bg-gradient-to-br ${
                        catObj?.color || 'from-primary/20 to-primary/10 text-primary'
                      } border border-border/60`}>
                        {catObj?.icon || '📦'}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-black text-sm text-foreground truncate leading-tight">
                          {item.itemName}
                        </h3>
                        <div className="text-[11px] font-medium text-muted-foreground truncate flex items-center gap-1.5 mt-0.5">
                          <span>{catObj?.label || item.category}</span>
                          {item.location && (
                            <>
                              <span>•</span>
                              <span className="flex items-center gap-0.5 text-foreground/75 font-semibold truncate">
                                <MapPin className="w-2.5 h-2.5 text-primary shrink-0" />
                                {item.location}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 border ${
                      isOutOfStock
                        ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                        : isLowStock
                        ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25'
                        : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                    }`}>
                      {isOutOfStock ? 'Out' : isLowStock ? 'Low' : 'Ready'}
                    </span>
                  </div>

                  {/* Stock Gauge & Quantity Display */}
                  <div className="p-2.5 rounded-2xl bg-surface/70 border border-border/60 space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        Available Stock
                      </span>
                      <div className="flex items-baseline gap-1 font-mono">
                        <span className={`text-lg font-black ${
                          isOutOfStock
                            ? 'text-rose-600 dark:text-rose-400'
                            : isLowStock
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-primary'
                        }`}>
                          {item.quantity}
                        </span>
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {item.unit || 'Units'}
                        </span>
                      </div>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isOutOfStock ? 'bg-rose-500 w-0' : isLowStock ? 'bg-amber-500' : 'bg-primary'
                        }`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground font-semibold">
                      <span>Alert ≤ {item.minThreshold} {item.unit || 'units'}</span>
                      {item.unitCost ? <span>₹{item.unitCost.toLocaleString('en-IN')} / {item.unit || 'unit'}</span> : null}
                    </div>
                  </div>

                  {/* Mobile Quick Action Buttons & Steppers */}
                  {canManage ? (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1 bg-surface border border-border/80 p-1 rounded-xl">
                        <button
                          onClick={() => handleQuickChange(item, -1)}
                          disabled={item.quantity <= 0}
                          className="w-8 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-mono font-black text-xs flex items-center justify-center hover:bg-rose-500/20 active:scale-90 transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                          title="Consume 1 unit"
                        >
                          -1
                        </button>
                        <button
                          onClick={() => handleQuickChange(item, 1)}
                          className="w-8 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-mono font-black text-xs flex items-center justify-center hover:bg-emerald-500/20 active:scale-90 transition-all cursor-pointer"
                          title="Restock 1 unit"
                        >
                          +1
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openAdjustModal(item, 'CONSUMED')}
                          className="h-9 px-3 rounded-xl bg-primary/12 border border-primary/25 text-primary text-xs font-extrabold transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
                        >
                          <span>Log Usage</span>
                        </button>
                        <button
                          onClick={() => openAddModal(item)}
                          className="w-9 h-9 rounded-xl bg-surface border border-border/80 text-foreground/70 hover:text-foreground flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.itemUuid)}
                          className="w-9 h-9 rounded-xl bg-surface border border-border/80 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-0.5 text-right">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        Club Managed Stock
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Floating Quick Action Button on Mobile */}
        {canManage && (
          <Athlon3DFAB
            onClick={() => openAddModal()}
            label="Add Item"
            title="Add Inventory Item"
            ariaLabel="Add Inventory Item"
          />
        )}
      </div>

      {/* ========================================================================= */}
      {/* 🖥️ DESKTOP VIEW (LUXURY SPORTS-TECH COMMAND CONSOLE)                       */}
      {/* ========================================================================= */}
      <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 pt-8 pb-24 space-y-8 animate-in fade-in duration-300">
        {/* Executive Command Banner */}
        <div
          className="relative rounded-3xl border p-6 lg:p-8 overflow-hidden shadow-sm"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Subtle Ambient Glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              {/* Badge & Breadcrumb */}
              <div className="flex items-center gap-2.5 mb-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                </span>
                <span className="text-xs font-black uppercase tracking-wider text-primary">
                  Athlon Operations Suite
                </span>
                <span className="text-foreground/30">•</span>
                <span className="text-xs font-semibold text-foreground/50">
                  Equipment, Supplies &amp; Gear Vault
                </span>
              </div>

              <h1 className="text-2xl lg:text-3xl font-black text-foreground tracking-tight flex items-center gap-3">
                Club Gear &amp; Supplies Vault
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {items.length} Tracked {items.length === 1 ? 'Item' : 'Items'}
                </span>
              </h1>
              <p className="text-sm text-foreground/60 mt-1.5 max-w-2xl">
                Oversee club racquets, shuttlecock tubes, court hardware, first-aid medical reserves, and shared gear with real-time stock allocation and audit tracking.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={openLogDrawer}
                className="px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all hover:bg-black/[0.04] dark:hover:bg-white/10 active:scale-95 shadow-xs"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                  color: 'var(--athlon-text)',
                }}
                title="View stock movement audit logs"
              >
                <History className="w-4 h-4 text-primary" />
                <span>Movement Logs</span>
              </button>

              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2.5 rounded-xl border text-foreground/70 hover:text-foreground hover:bg-black/[0.04] dark:hover:bg-white/10 active:scale-95 transition-all shadow-xs disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
                title="Refresh inventory data"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
              </button>

              {canManage && (
                <button
                  onClick={() => openAddModal()}
                  className="px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider bg-primary text-primary-foreground shadow-md hover:opacity-95 active:scale-95 transition-all flex items-center gap-2"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>+ Add New Item</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ─── 4-Metric Executive Telemetry HUD ────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Total Stocked Units */}
          <div
            className="rounded-2xl border p-5 relative overflow-hidden shadow-xs hover:border-primary/40 transition-all group"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-foreground/50">
                Total Available Units
              </span>
              <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <Boxes className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-foreground mt-2 font-mono">
              {summary?.totalQuantity ?? items.reduce((acc, i) => acc + (i.quantity || 0), 0)}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] font-medium text-foreground/50">
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span>Across {summary?.totalCategories || 0} active categories</span>
            </div>
          </div>

          {/* 2. In Stock Ready */}
          <div
            className="rounded-2xl border p-5 relative overflow-hidden shadow-xs hover:border-emerald-500/40 transition-all group"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-foreground/50">
                In-Stock Ready
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2 font-mono">
              {summary?.inStockCount || 0}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] font-medium text-foreground/50">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Sufficient club reserves for ongoing play</span>
            </div>
          </div>

          {/* 3. Low Stock / Reorder Alarm */}
          <div
            className={`rounded-2xl border p-5 relative overflow-hidden shadow-xs transition-all group ${
              (summary?.lowStockCount || 0) > 0
                ? 'border-amber-500/40 bg-amber-500/[0.03]'
                : 'hover:border-primary/40'
            }`}
            style={{
              backgroundColor: (summary?.lowStockCount || 0) > 0 ? undefined : 'var(--athlon-card)',
              borderColor:
                (summary?.lowStockCount || 0) > 0
                  ? 'rgba(245, 158, 11, 0.35)'
                  : 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-foreground/50">
                Low Stock Alarms
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2 font-mono flex items-center gap-2">
              {summary?.lowStockCount || 0}
              {(summary?.lowStockCount || 0) > 0 && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 animate-pulse uppercase tracking-wider font-sans">
                  Restock
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] font-medium text-foreground/50">
              <span>{(summary?.lowStockCount || 0) > 0 ? 'Items below minimum reserve' : 'All club reserves safe'}</span>
            </div>
          </div>

          {/* 4. Equipment Valuation */}
          <div
            className="rounded-2xl border p-5 relative overflow-hidden shadow-xs hover:border-primary/40 transition-all group"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-foreground/50">
                Gear Valuation
              </span>
              <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-foreground mt-2 font-mono">
              ₹{(summary?.estimatedTotalValue || 0).toLocaleString('en-IN')}
            </div>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] font-medium text-foreground/50">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              <span>Estimated active gear replacement value</span>
            </div>
          </div>
        </div>

        {/* ─── Search & Status Command Bar ─────────────────────────────── */}
        <div
          className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 rounded-2xl border shadow-xs"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search shuttles, balls, racquets, racks, location..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-primary transition-all placeholder:text-foreground/40 shadow-2xs"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border-subtle)',
                color: 'var(--athlon-text)',
              }}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground p-1 text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: 'ALL', label: `All Supplies (${items.length})` },
              { id: 'IN_STOCK', label: `In Stock (${summary?.inStockCount || 0})` },
              { id: 'LOW_STOCK', label: `Low Stock (${summary?.lowStockCount || 0})` },
              { id: 'OUT_OF_STOCK', label: `Out of Stock (${summary?.outOfStockCount || 0})` },
            ].map((st) => {
              const isSelected = selectedStatus === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => setSelectedStatus(st.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap border ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm font-black'
                      : 'text-foreground/60 hover:text-foreground border-transparent hover:border-black/10 dark:hover:border-white/10'
                  }`}
                  style={!isSelected ? { backgroundColor: 'var(--athlon-surface)' } : {}}
                >
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── Category Filter Carousel ────────────────────────────────── */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 hide-scrollbar">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shrink-0 transition-all border ${
              selectedCategory === 'ALL'
                ? 'bg-primary text-primary-foreground border-primary shadow-sm font-black'
                : 'text-foreground/60 hover:text-foreground border-transparent hover:border-black/10 dark:hover:border-white/10'
            }`}
            style={selectedCategory !== 'ALL' ? { backgroundColor: 'var(--athlon-surface)' } : {}}
          >
            All Categories ({items.length})
          </button>

          {CATEGORIES.map((cat) => {
            const count = items.filter((i) => i.category === cat.id).length;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all border flex items-center gap-2 ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm font-black'
                    : 'text-foreground/60 hover:text-foreground border-transparent hover:border-black/10 dark:hover:border-white/10'
                }`}
                style={!isSelected ? { backgroundColor: 'var(--athlon-surface)' } : {}}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
                {count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      isSelected
                        ? 'bg-black/25 text-primary-foreground'
                        : 'bg-black/5 dark:bg-white/10 text-foreground/50'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ─── Desktop Cards Grid ──────────────────────────────────────── */}
        {loading ? (
          <div className="py-24 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto" />
            <p className="text-xs font-bold uppercase tracking-widest text-foreground/40">
              Loading Club Equipment Vault...
            </p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            className="py-20 text-center rounded-3xl border border-dashed flex flex-col items-center justify-center p-8 shadow-xs"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-3">
              <Package className="w-7 h-7" />
            </div>
            <h3 className="text-base font-black text-foreground mb-1">No Inventory Items Found</h3>
            <p className="text-xs text-foreground/50 max-w-sm mb-4">
              {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'
                ? 'No equipment matches your active search query or filter selection.'
                : 'Add shuttle boxes, court nets, medical kits, and shared racquets to track club stock effortlessly.'}
            </p>
            {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL' ? (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategory('ALL');
                  setSelectedStatus('ALL');
                }}
                className="px-4 py-2 border text-foreground text-xs font-bold rounded-xl transition-colors hover:border-primary"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                Reset All Filters
              </button>
            ) : canManage ? (
              <button
                onClick={() => openAddModal()}
                className="px-5 py-2.5 bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider rounded-xl shadow-md flex items-center gap-2 hover:opacity-95 transition-opacity"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>+ Add First Item</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => {
              const catObj = CATEGORIES.find((c) => c.id === item.category);
              const isOutOfStock = item.status === 'OUT_OF_STOCK' || item.quantity <= 0;
              const isLowStock = item.status === 'LOW_STOCK' && !isOutOfStock;
              const fillPct = Math.min(
                100,
                Math.max(
                  8,
                  Math.round((item.quantity / Math.max(item.minThreshold * 2, 10)) * 100)
                )
              );

              return (
                <div
                  key={`desktop-${item.itemUuid}`}
                  className="rounded-2xl border p-5 flex flex-col justify-between group hover:-translate-y-1 hover:shadow-xl relative overflow-hidden transition-all duration-300"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: isOutOfStock
                      ? 'rgba(239, 68, 68, 0.4)'
                      : isLowStock
                      ? 'rgba(245, 158, 11, 0.4)'
                      : 'var(--athlon-border)',
                  }}
                >
                  {/* Subtle top indicator bar */}
                  <div
                    className={`h-1 w-full absolute top-0 left-0 right-0 ${
                      isOutOfStock ? 'bg-rose-500' : isLowStock ? 'bg-amber-500' : 'bg-primary'
                    }`}
                  />

                  <div>
                    {/* Header: Category Badge & Status Pill */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 border"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {catObj?.icon || '📦'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-foreground truncate group-hover:text-primary transition-colors">
                            {item.itemName}
                          </h3>
                          <span className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">
                            {catObj?.label || item.category}
                          </span>
                        </div>
                      </div>

                      {/* Status Badges */}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 border ${
                          isOutOfStock
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                            : isLowStock
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 animate-pulse'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        }`}
                      >
                        {isOutOfStock ? 'Out of Stock' : isLowStock ? 'Low Stock' : 'Ready'}
                      </span>
                    </div>

                    {/* Stock Quantity Capsule */}
                    <div
                      className="mt-4 p-3.5 rounded-xl border space-y-2"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border-subtle)',
                      }}
                    >
                      <div className="flex items-baseline justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-foreground/50">
                          Current Stock
                        </span>
                        <div className="flex items-baseline gap-1 font-mono">
                          <span
                            className={`text-2xl font-black ${
                              isOutOfStock
                                ? 'text-rose-500'
                                : isLowStock
                                ? 'text-amber-500'
                                : 'text-primary'
                            }`}
                          >
                            {item.quantity}
                          </span>
                          <span className="text-xs font-bold text-foreground/60">
                            {item.unit || 'Units'}
                          </span>
                        </div>
                      </div>

                      {/* Stock Level Bar */}
                      <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            isOutOfStock
                              ? 'bg-rose-500 w-0'
                              : isLowStock
                              ? 'bg-amber-500'
                              : 'bg-primary'
                          }`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-foreground/50 font-medium">
                        <span>Min Threshold: {item.minThreshold}</span>
                        {item.unitCost && <span>₹{item.unitCost} / {item.unit || 'unit'}</span>}
                      </div>
                    </div>

                    {/* Meta info: Location & Valuation */}
                    <div className="mt-3 space-y-1.5 text-xs text-foreground/60">
                      {item.location && (
                        <div className="flex items-center gap-1.5 truncate">
                          <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </div>
                      )}

                      {item.unitCost ? (
                        <div className="flex items-center justify-between text-[11px] text-foreground/50 pt-0.5">
                          <span>Stock Valuation:</span>
                          <span className="font-black text-foreground font-mono">
                            ₹{(item.unitCost * item.quantity).toLocaleString('en-IN')}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* Card Bottom: Quick Change Buttons & Actions */}
                  {canManage ? (
                    <div
                      className="mt-4 pt-3 border-t flex items-center justify-between gap-1.5"
                      style={{ borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleQuickChange(item, -1)}
                          disabled={item.quantity <= 0}
                          className="px-2.5 py-1.5 rounded-xl border text-xs font-black text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/30 transition-all disabled:opacity-30 disabled:pointer-events-none"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border-subtle)',
                          }}
                          title="Use 1 unit"
                        >
                          -1 {item.unit?.slice(0, 4) || ''}
                        </button>
                        <button
                          onClick={() => handleQuickChange(item, 1)}
                          className="px-2.5 py-1.5 rounded-xl border text-xs font-black text-emerald-500 hover:bg-emerald-500/10 hover:border-emerald-500/30 transition-all"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border-subtle)',
                          }}
                          title="Add 1 unit"
                        >
                          +1 {item.unit?.slice(0, 4) || ''}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openAdjustModal(item, 'CONSUMED')}
                          className="px-3 py-1.5 rounded-xl font-bold text-xs bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary border border-primary/30 transition-all active:scale-95 shadow-2xs"
                        >
                          Log Usage
                        </button>
                        <button
                          onClick={() => openAddModal(item)}
                          className="p-1.5 rounded-lg border text-foreground/60 hover:text-foreground hover:border-primary transition-colors shadow-2xs"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border-subtle)',
                          }}
                          title="Edit Item"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.itemUuid)}
                          className="p-1.5 rounded-lg border text-foreground/60 hover:text-rose-500 hover:border-rose-500 transition-colors shadow-2xs"
                          style={{
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border-subtle)',
                          }}
                          title="Delete Item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="mt-4 pt-3 border-t text-right"
                      style={{ borderColor: 'var(--athlon-border-subtle)' }}
                    >
                      <span className="text-[10px] font-bold text-foreground/40 uppercase tracking-wider">
                        Club Stocked Equipment
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 4. MODAL: ADD / EDIT INVENTORY ITEM (RESPONSIVE & MOBILE-OPTIMIZED)       */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-surface border border-foreground/10 rounded-t-[32px] sm:rounded-[32px] shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
            
            {/* Drag Handle Bar on Mobile */}
            <div className="sm:hidden w-full pt-3 pb-1 flex justify-center">
              <div className="w-12 h-1.5 rounded-full bg-foreground/20" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-7 pt-2 sm:pt-6 pb-3 border-b border-foreground/5 space-y-1 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-foreground">
                    {editingItem ? 'Edit Inventory Item' : 'Add Inventory Item'}
                  </h3>
                  <p className="text-xs text-foreground/50 font-medium">
                    {editingItem
                      ? 'Update item details and minimum stock alert threshold.'
                      : 'Add shared balls, shuttle tubes, or medical gear to club vault.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 rounded-xl text-foreground/40 hover:text-foreground hover:bg-foreground/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveItem} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
                
                {/* Category Grid */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1.5">
                    Category *
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setFormCategory(cat.id)}
                        className={`p-2 rounded-xl text-xs font-bold transition-all text-center border flex flex-col items-center gap-1 ${
                          formCategory === cat.id
                            ? 'bg-primary/15 text-primary border-primary/40 shadow-sm scale-[1.02]'
                            : 'bg-background/60 border-foreground/5 text-foreground/70 hover:bg-foreground/5'
                        }`}
                      >
                        <span className="text-base">{cat.icon}</span>
                        <span className="truncate w-full text-[9px] font-black">{cat.label.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Item Name */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Yonex Aerosensa 30 Feather Shuttles"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full bg-background border border-foreground/10 rounded-xl px-3.5 py-2.5 text-xs font-bold text-foreground focus:outline-none focus:border-primary shadow-inner"
                  />
                </div>

                {/* Quantity & Unit & Threshold */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                      Quantity *
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={formQuantity}
                      onChange={(e) => setFormQuantity(e.target.value)}
                      className="w-full bg-background border border-foreground/10 rounded-xl px-3 py-2 text-sm font-black text-foreground focus:outline-none focus:border-primary shadow-inner font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                      Unit
                    </label>
                    <select
                      value={formUnit}
                      onChange={(e) => setFormUnit(e.target.value)}
                      className="w-full bg-background border border-foreground/10 rounded-xl px-2.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary shadow-inner cursor-pointer"
                    >
                      {UNITS.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                      Min Alert Qty
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formMinThreshold}
                      onChange={(e) => setFormMinThreshold(e.target.value)}
                      className="w-full bg-background border border-foreground/10 rounded-xl px-3 py-2 text-sm font-black text-foreground focus:outline-none focus:border-primary shadow-inner font-mono"
                    />
                  </div>
                </div>

                {/* Location & Unit Cost */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                      Storage Location
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Court 1 Locker, Cabinet A"
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      className="w-full bg-background border border-foreground/10 rounded-xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary shadow-inner"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                      Unit Cost (₹ INR)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formUnitCost}
                      onChange={(e) => setFormUnitCost(e.target.value)}
                      className="w-full bg-background border border-foreground/10 rounded-xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary shadow-inner font-mono"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Speed 77 for winter matches, club sponsored"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    className="w-full bg-background border border-foreground/10 rounded-xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary shadow-inner"
                  />
                </div>
              </div>

              {/* Fixed Sticky Footer */}
              <div className="sticky bottom-0 bg-surface/95 backdrop-blur-md border-t border-foreground/10 px-5 sm:px-7 pt-3.5 pb-6 sm:pb-3.5 flex items-center justify-between gap-3 shrink-0 shadow-lg">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-5 py-3 rounded-2xl border border-foreground/15 text-xs font-black text-foreground hover:bg-foreground/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 px-6 rounded-2xl bg-primary text-black text-xs sm:text-sm font-black tracking-wide hover:opacity-90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4 stroke-[3]" />}
                  {editingItem ? 'Save Changes' : 'Add to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: QUICK STOCK ADJUSTMENT / USAGE LOG (MOBILE-OPTIMIZED)          */}
      {/* ========================================================================= */}
      {isAdjustModalOpen && selectedItemForAdjust && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-surface border border-foreground/10 rounded-t-[32px] sm:rounded-[32px] shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
            
            {/* Drag Handle Bar on Mobile */}
            <div className="sm:hidden w-full pt-3 pb-1 flex justify-center">
              <div className="w-12 h-1.5 rounded-full bg-foreground/20" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-7 pt-2 sm:pt-6 pb-3 border-b border-foreground/5 space-y-3 shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-foreground">
                    Log Stock Movement
                  </h3>
                  <p className="text-xs text-foreground/50 font-medium">
                    {selectedItemForAdjust.itemName} • In Stock: <span className="text-primary font-bold font-mono">{selectedItemForAdjust.quantity} {selectedItemForAdjust.unit}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="p-2 rounded-xl text-foreground/40 hover:text-foreground hover:bg-foreground/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Movement Type Switcher */}
              <div className="grid grid-cols-3 gap-1 bg-background p-1.5 rounded-2xl border" style={{ borderColor: 'var(--athlon-border)' }}>
                <button
                  type="button"
                  onClick={() => setAdjustChangeType('CONSUMED')}
                  className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 ${
                    adjustChangeType === 'CONSUMED'
                      ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                      : 'text-foreground/50 hover:text-rose-400'
                  }`}
                >
                  <ArrowDownRight className="w-3.5 h-3.5" /> Used / Out
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustChangeType('RESTOCK')}
                  className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 ${
                    adjustChangeType === 'RESTOCK'
                      ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/25'
                      : 'text-foreground/50 hover:text-emerald-400'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" /> Restock
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustChangeType('DAMAGED')}
                  className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1 ${
                    adjustChangeType === 'DAMAGED'
                      ? 'bg-amber-500 text-black shadow-md shadow-amber-500/25'
                      : 'text-foreground/50 hover:text-amber-400'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> Damaged
                </button>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleStockAdjustment} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-4">
                
                {/* Quantity to adjust */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                    Quantity ({selectedItemForAdjust.unit || 'Units'}) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    className="w-full bg-background border border-foreground/10 rounded-2xl px-4 py-3 text-2xl font-black text-foreground focus:outline-none focus:border-primary shadow-inner font-mono"
                  />

                  {/* Preset Stepper chips */}
                  <div className="flex items-center gap-1.5 mt-2">
                    <span className="text-[10px] font-bold text-foreground/30 uppercase tracking-wider mr-1">Quick:</span>
                    {[1, 2, 5, 10, 20].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setAdjustAmount(String(num))}
                        className="px-2.5 py-1 rounded-lg bg-foreground/5 hover:bg-foreground/10 border border-foreground/10 text-[11px] font-mono font-black text-foreground/70 transition-colors"
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Member / Coach Picker with Photos */}
                <div className="relative">
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                    Issued To / Handled By
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsMemberDropdownOpen(!isMemberDropdownOpen)}
                    className="w-full bg-background border border-foreground/10 hover:border-primary/40 rounded-xl px-3.5 py-2.5 text-xs font-bold text-foreground focus:outline-none transition-all flex items-center justify-between gap-2 shadow-inner"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {(() => {
                        const selMember = members.find((m) => m.organizationMemberUuid === adjustMemberUuid);
                        if (selMember) {
                          return (
                            <>
                              <div className="w-7 h-7 rounded-full bg-primary/20 text-primary border border-primary/30 flex items-center justify-center text-xs font-black overflow-hidden shrink-0">
                                {selMember.photo ? (
                                  <img
                                    src={UserService.getPhotoUrl(selMember.photo)}
                                    alt={selMember.fullName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <span>{selMember.fullName?.charAt(0) || '👤'}</span>
                                )}
                              </div>
                              <div className="text-left truncate">
                                <div className="font-extrabold text-foreground truncate">{selMember.fullName}</div>
                                {selMember.phone && <div className="text-[10px] text-foreground/40 font-mono">+91 {selMember.phone}</div>}
                              </div>
                            </>
                          );
                        }
                        return (
                          <>
                            <div className="w-7 h-7 rounded-full bg-foreground/5 border border-foreground/10 flex items-center justify-center text-xs text-foreground/40 shrink-0">
                              👤
                            </div>
                            <div className="text-left text-foreground/60 font-medium truncate">
                              General Club Usage (No Specific Member)
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    <ChevronDown className={`w-4 h-4 text-foreground/40 shrink-0 transition-transform ${isMemberDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {/* Dropdown Menu */}
                  {isMemberDropdownOpen && (
                    <div className="mt-1.5 w-full bg-surface border border-foreground/10 rounded-2xl shadow-2xl p-2 space-y-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
                      {members.length > 4 && (
                        <div className="relative mb-1">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
                          <input
                            type="text"
                            placeholder="Search athlete or coach..."
                            value={memberSearchQuery}
                            onChange={(e) => setMemberSearchQuery(e.target.value)}
                            className="w-full bg-background border border-foreground/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary"
                          />
                        </div>
                      )}

                      <div className="max-h-44 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustMemberUuid('');
                            setIsMemberDropdownOpen(false);
                          }}
                          className={`w-full p-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                            !adjustMemberUuid ? 'bg-primary/15 text-primary font-bold' : 'hover:bg-foreground/5 text-foreground/70'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-6 h-6 rounded-full bg-foreground/5 flex items-center justify-center text-xs text-foreground/40 shrink-0">
                              👤
                            </div>
                            <span className="truncate">General Club Usage</span>
                          </div>
                          {!adjustMemberUuid && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
                        </button>

                        {members
                          .filter((m) =>
                            m.fullName?.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
                            m.phone?.includes(memberSearchQuery)
                          )
                          .map((m) => {
                            const isSelected = adjustMemberUuid === m.organizationMemberUuid;
                            return (
                              <button
                                key={m.organizationMemberUuid}
                                type="button"
                                onClick={() => {
                                  setAdjustMemberUuid(m.organizationMemberUuid);
                                  setIsMemberDropdownOpen(false);
                                }}
                                className={`w-full p-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                                  isSelected ? 'bg-primary/15 text-primary font-bold' : 'hover:bg-foreground/5 text-foreground'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-7 h-7 rounded-full bg-primary/20 text-primary border border-primary/20 flex items-center justify-center text-xs font-black overflow-hidden shrink-0">
                                    {m.photo ? (
                                      <img
                                        src={UserService.getPhotoUrl(m.photo)}
                                        alt={m.fullName}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          (e.target as HTMLElement).style.display = 'none';
                                        }}
                                      />
                                    ) : (
                                      <span>{m.fullName?.charAt(0) || '👤'}</span>
                                    )}
                                  </div>
                                  <div className="truncate">
                                    <div className="font-extrabold text-foreground truncate">{m.fullName}</div>
                                    {m.phone && <div className="text-[10px] text-foreground/40 font-mono">+91 {m.phone}</div>}
                                  </div>
                                </div>
                                {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />}
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Reason / Notes */}
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/50 mb-1">
                    Reason / Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Evening doubles tournament match on Court 2"
                    value={adjustNotes}
                    onChange={(e) => setAdjustNotes(e.target.value)}
                    className="w-full bg-background border border-foreground/10 rounded-xl px-3.5 py-2 text-xs font-bold text-foreground focus:outline-none focus:border-primary shadow-inner"
                  />
                </div>
              </div>

              {/* Fixed Sticky Footer */}
              <div className="sticky bottom-0 bg-surface/95 backdrop-blur-md border-t border-foreground/10 px-5 sm:px-7 pt-3.5 pb-6 sm:pb-3.5 flex items-center justify-between gap-3 shrink-0 shadow-lg">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-5 py-3 rounded-2xl border border-foreground/15 text-xs font-black text-foreground hover:bg-foreground/5 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 px-6 rounded-2xl bg-primary text-black text-xs sm:text-sm font-black tracking-wide hover:opacity-90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Confirm Stock Change
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: STOCK MOVEMENT AUDIT LOGS (MOBILE-OPTIMIZED)                    */}
      {/* ========================================================================= */}
      {isLogDrawerOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/85 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-surface border border-foreground/10 rounded-t-[32px] sm:rounded-[32px] shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[88vh] overflow-hidden animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200">
            
            {/* Drag Handle Bar on Mobile */}
            <div className="sm:hidden w-full pt-3 pb-1 flex justify-center">
              <div className="w-12 h-1.5 rounded-full bg-foreground/20" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-7 pt-2 sm:pt-6 pb-3 border-b border-foreground/5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center text-sm">
                  📜
                </span>
                <div>
                  <h3 className="text-base font-black text-foreground">Stock Movement Audit Trail</h3>
                  <p className="text-xs text-foreground/50 font-medium">History of restocks and equipment usage</p>
                </div>
              </div>
              <button
                onClick={() => setIsLogDrawerOpen(false)}
                className="p-2 rounded-xl text-foreground/40 hover:text-foreground hover:bg-foreground/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Logs Feed */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 divide-y divide-foreground/5 space-y-2">
              {logs.length === 0 ? (
                <div className="py-12 text-center text-xs text-foreground/40">
                  No stock movement history recorded yet.
                </div>
              ) : (
                logs.map((log) => {
                  const isPositive = log.quantityChange > 0;
                  return (
                    <div key={log.logUuid} className="pt-2.5 pb-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-xs text-foreground truncate">
                            {log.itemName || 'Inventory Item'}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase ${
                            log.changeType === 'RESTOCK'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : log.changeType === 'DAMAGED'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-rose-500/15 text-rose-400'
                          }`}>
                            {log.changeType}
                          </span>
                        </div>
                        <div className="text-[11px] text-foreground/40 font-medium mt-0.5 flex items-center gap-1.5 flex-wrap">
                          {log.memberName && <span className="text-emerald-400 font-semibold">{log.memberName} •</span>}
                          {log.notes && <span>{log.notes} •</span>}
                          <span>{log.createdAt ? String(log.createdAt).slice(0, 10) : ''}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className={`font-mono font-black text-sm ${
                          isPositive ? 'text-emerald-400' : 'text-rose-400'
                        }`}>
                          {isPositive ? '+' : ''}{log.quantityChange}
                        </div>
                        <div className="text-[10px] text-foreground/30 font-mono">
                          Balance: {log.quantityAfter}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-surface/95 backdrop-blur-md border-t border-foreground/10 px-5 sm:px-7 py-3.5 flex justify-end shrink-0 shadow-lg">
              <button
                onClick={() => setIsLogDrawerOpen(false)}
                className="px-6 py-2.5 rounded-xl bg-foreground text-background text-xs font-black hover:bg-foreground/90 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
