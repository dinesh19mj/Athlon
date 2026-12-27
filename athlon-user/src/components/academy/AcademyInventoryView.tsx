'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  Layers,
  BarChart3,
  Boxes,
  TrendingUp,
  Check,
  ChevronRight,
  ShieldAlert,
  IndianRupee,
  Activity,
  Users,
  Building2,
} from 'lucide-react';
import {
  AcademyInventoryItem,
  AcademyInventoryLog,
  AcademyInventorySummary,
  AcademyInventoryService,
  CreateAcademyInventoryPayload,
  UpdateAcademyInventoryPayload,
  AdjustAcademyInventoryStockPayload,
} from '@/lib/api/academyInventory';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';

interface AcademyInventoryViewProps {
  orgUuid: string;
  orgName: string;
}

const CATEGORIES = [
  { id: 'SHUTTLES', label: 'Shuttlecocks', icon: '🏸', color: 'from-amber-500/20 to-amber-600/10 text-amber-400' },
  { id: 'RACKETS', label: 'Rackets & Grips', icon: '🏸', color: 'from-blue-500/20 to-blue-600/10 text-blue-400' },
  { id: 'BALLS', label: 'Balls & Spheres', icon: '⚽', color: 'from-emerald-500/20 to-emerald-600/10 text-emerald-400' },
  { id: 'TRAINING_GEAR', label: 'Training Aids & Cones', icon: '🎯', color: 'from-rose-500/20 to-rose-600/10 text-rose-400' },
  { id: 'UNIFORMS_APPAREL', label: 'Jerseys & Apparel', icon: '👕', color: 'from-purple-500/20 to-purple-600/10 text-purple-400' },
  { id: 'FIRST_AID', label: 'First Aid & Medical', icon: '🩹', color: 'from-cyan-500/20 to-cyan-600/10 text-cyan-400' },
  { id: 'NETS_POSTS', label: 'Nets & Hardware', icon: '🥅', color: 'from-indigo-500/20 to-indigo-600/10 text-indigo-400' },
  { id: 'OTHER', label: 'Other Equipment', icon: '📦', color: 'from-slate-500/20 to-slate-600/10 text-slate-400' },
];

const UNITS = ['Tubes', 'Pieces', 'Sets', 'Boxes', 'Pairs', 'Bottles', 'Units'];

export default function AcademyInventoryView({ orgUuid, orgName }: AcademyInventoryViewProps) {
  const { role, isAdmin } = useOrgRole(orgUuid);
  const { canManageModule } = usePermissions(orgUuid);
  const canManage = canManageModule('inventory');

  const [items, setItems] = useState<AcademyInventoryItem[]>([]);
  const [summary, setSummary] = useState<AcademyInventorySummary | null>(null);
  const [logs, setLogs] = useState<AcademyInventoryLog[]>([]);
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
  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState<AcademyInventoryItem | null>(null);
  const [editingItem, setEditingItem] = useState<AcademyInventoryItem | null>(null);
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

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);

    try {
      const [itemsRes, summaryRes, membersRes] = await Promise.allSettled([
        AcademyInventoryService.getItems(orgUuid, selectedCategory, selectedStatus),
        AcademyInventoryService.getSummary(orgUuid),
        OrganizationService.getMembers(orgUuid),
      ]);

      if (itemsRes.status === 'fulfilled' && itemsRes.value) {
        setItems(itemsRes.value);
      }
      if (summaryRes.status === 'fulfilled' && summaryRes.value) {
        setSummary(summaryRes.value);
      }
      if (membersRes.status === 'fulfilled' && membersRes.value) {
        setMembers(membersRes.value);
      }
    } catch (err) {
      console.error('Failed to load academy inventory data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (orgUuid) {
      loadData();
    }
  }, [orgUuid, selectedCategory, selectedStatus]);

  const loadLogs = async (itemUuid?: string) => {
    try {
      const res = await AcademyInventoryService.getLogs(orgUuid, itemUuid);
      if (res) {
        setLogs(res);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    }
  };

  const filteredItems = useMemo(() => {
    const list = Array.isArray(items) ? items : [];
    return list.filter((item) => {
      const matchesSearch =
        (item.itemName && item.itemName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.location && item.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.notes && item.notes.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchesStatus = selectedStatus === 'ALL' || item.status === selectedStatus;

      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [items, searchTerm, selectedCategory, selectedStatus]);

  const handleOpenAddModal = (itemToEdit?: AcademyInventoryItem) => {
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

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      showToast('Please enter an item name');
      return;
    }

    setSubmitting(true);
    try {
      if (editingItem) {
        const payload: UpdateAcademyInventoryPayload = {
          itemUuid: editingItem.itemUuid,
          itemName: formName.trim(),
          category: formCategory,
          quantity: parseInt(formQuantity, 10) || 0,
          minThreshold: parseInt(formMinThreshold, 10) || 0,
          unit: formUnit,
          location: formLocation.trim() || undefined,
          unitCost: formUnitCost ? parseFloat(formUnitCost) : undefined,
          notes: formNotes.trim() || undefined,
        };
        await AcademyInventoryService.updateItem(payload);
        showToast('Equipment updated successfully');
      } else {
        const payload: CreateAcademyInventoryPayload = {
          organizationUuid: orgUuid,
          itemName: formName.trim(),
          category: formCategory,
          quantity: parseInt(formQuantity, 10) || 0,
          minThreshold: parseInt(formMinThreshold, 10) || 3,
          unit: formUnit,
          location: formLocation.trim() || undefined,
          unitCost: formUnitCost ? parseFloat(formUnitCost) : undefined,
          notes: formNotes.trim() || undefined,
        };
        await AcademyInventoryService.createItem(payload);
        showToast('New academy equipment registered');
      }

      setIsAddModalOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err?.message || 'Failed to save item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAdjustModal = (item: AcademyInventoryItem) => {
    setSelectedItemForAdjust(item);
    setAdjustChangeType('CONSUMED');
    setAdjustAmount('1');
    setAdjustMemberUuid('');
    setAdjustNotes('');
    setIsAdjustModalOpen(true);
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForAdjust) return;

    const qty = parseInt(adjustAmount, 10);
    if (!qty || qty <= 0) {
      showToast('Please enter a valid positive quantity');
      return;
    }

    let delta = qty;
    if (adjustChangeType === 'CONSUMED' || adjustChangeType === 'DAMAGED') {
      delta = -qty;
    }

    setSubmitting(true);
    try {
      const payload: AdjustAcademyInventoryStockPayload = {
        itemUuid: selectedItemForAdjust.itemUuid,
        changeType: adjustChangeType,
        quantityChange: delta,
        memberUuid: adjustMemberUuid || undefined,
        notes: adjustNotes.trim() || undefined,
      };

      await AcademyInventoryService.adjustStock(payload);
      showToast(`Stock updated: ${delta > 0 ? `+${delta}` : delta} ${selectedItemForAdjust.unit}`);
      setIsAdjustModalOpen(false);
      loadData(true);
    } catch (err: any) {
      showToast(err?.message || 'Failed to adjust stock');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteItem = async (itemUuid: string) => {
    if (!window.confirm('Are you sure you want to remove this item from academy inventory?')) return;

    try {
      await AcademyInventoryService.deleteItem(itemUuid);
      showToast('Equipment removed from inventory');
      loadData(true);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete item');
    }
  };

  const handleOpenLogs = (itemUuid?: string) => {
    loadLogs(itemUuid);
    setIsLogDrawerOpen(true);
  };

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-card border border-primary/30 shadow-2xl text-foreground font-semibold text-xs tracking-wide animate-in fade-in slide-in-from-top-4 duration-300">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── MOBILE VIEW (UNTOUCHED) ── */}
      <div className="block md:hidden min-h-screen bg-background text-foreground px-4 pt-3 pb-28 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6">

      {/* ── UNIFIED HERO HEADER & TELEMETRY CARD ── */}
      <div
        className="rounded-[22px] border shadow-xs overflow-hidden"
        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
      >
        <div className="px-4 pt-3.5 pb-3 sm:px-5 sm:py-4 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary shrink-0">
              <Package className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-black text-foreground tracking-tight leading-tight truncate">
                Inventory &amp; Supplies
              </h1>
              <p className="text-[11px] sm:text-xs text-muted-foreground font-semibold truncate mt-0.5">
                {orgName} • {summary?.totalCategories || items.length} SKUs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={() => handleOpenLogs()}
              className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center gap-1.5 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 cursor-pointer"
              title="Stock History"
            >
              <History className="w-3.5 h-3.5 text-primary" />
              <span className="hidden xs:inline sm:inline">History</span>
            </button>

            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="w-9 h-9 rounded-xl bg-surface border border-border/80 hover:border-primary/40 flex items-center justify-center text-foreground/75 hover:text-foreground transition-all active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Refresh Inventory"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
            </button>

            {canManage && (
              <button
                onClick={() => handleOpenAddModal()}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add Equipment</span>
              </button>
            )}
          </div>
        </div>

        {/* 4-Column Live Telemetry Strip */}
        <div className="grid grid-cols-4 divide-x divide-border/60 border-t border-border/70 bg-surface/55 py-2.5 text-center">
          <div className="px-1.5">
            <div className="text-sm font-mono font-black text-foreground leading-tight">
              {summary?.totalCategories || items.length}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
              SKUs
            </div>
          </div>

          <div className="px-1.5">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {summary?.totalQuantity ?? items.reduce((acc, i) => acc + (i.quantity || 0), 0)}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
              In Stock
            </div>
          </div>

          <div className="px-1.5">
            <div
              className={`text-sm font-mono font-black leading-tight ${
                (summary?.lowStockCount || 0) + (summary?.outOfStockCount || 0) > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {(summary?.lowStockCount || 0) + (summary?.outOfStockCount || 0)}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
              Low Stock
            </div>
          </div>

          <div className="px-1.5">
            <div className="text-sm font-mono font-black text-foreground leading-tight truncate">
              ₹{Number(summary?.estimatedTotalValue || 0).toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5 truncate">
              Value
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="space-y-3.5 sm:space-y-5">
        {/* Search & Status Pills */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search gear, shuttles, cones, lockers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-border/80 bg-card text-xs font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary transition-all shadow-2xs"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            <button
              onClick={() => setSelectedStatus('ALL')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 border cursor-pointer ${
                selectedStatus === 'ALL'
                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                  : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => setSelectedStatus('LOW_STOCK')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 flex items-center gap-1.5 border cursor-pointer ${
                selectedStatus === 'LOW_STOCK'
                  ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                  : 'bg-card border-border/80 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10'
              }`}
            >
              <AlertTriangle className="w-3 h-3" />
              Low Stock
            </button>
            <button
              onClick={() => setSelectedStatus('OUT_OF_STOCK')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all shrink-0 flex items-center gap-1.5 border cursor-pointer ${
                selectedStatus === 'OUT_OF_STOCK'
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                  : 'bg-card border-border/80 text-rose-700 dark:text-rose-400 hover:bg-rose-500/10'
              }`}
            >
              <ShieldAlert className="w-3 h-3" />
              Depleted
            </button>
          </div>
        </div>

        {/* Category Horizontal Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all shrink-0 border cursor-pointer ${
              selectedCategory === 'ALL'
                ? 'bg-foreground text-background border-foreground shadow-xs'
                : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
            }`}
          >
            <span>🏷️</span>
            <span>All Categories</span>
          </button>

          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all shrink-0 border cursor-pointer ${
                  isSelected
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'bg-card border-border/80 text-foreground/70 hover:text-foreground'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Items Grid & Cards */}
        {loading ? (
          <div
            className="py-16 flex flex-col items-center justify-center gap-3 rounded-[22px] border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-primary animate-spin" />
            </div>
            <p className="text-xs text-muted-foreground font-semibold">Loading academy equipment...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div
            className="py-10 px-6 rounded-[22px] border shadow-xs text-center flex flex-col items-center justify-center gap-3.5"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <Package className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-foreground tracking-tight">
                {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'
                  ? 'No Matching Equipment'
                  : 'No Equipment Added Yet'}
              </h3>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'
                  ? 'Try adjusting your search query or clearing active status and category filters.'
                  : 'Track academy shuttles, racquets, cones, medical kits, and gear stock.'}
              </p>
            </div>
            {canManage && (
              <button
                onClick={() => handleOpenAddModal()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add First Item</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredItems.map((item) => {
              const catMeta = CATEGORIES.find((c) => c.id === item.category) || {
                label: item.category,
                icon: '📦',
              };

              const isLow = item.status === 'LOW_STOCK';
              const isOut = item.status === 'OUT_OF_STOCK' || item.quantity <= 0;

              return (
                <div
                  key={item.itemUuid}
                  className="rounded-[24px] border bg-card/60 p-5 flex flex-col justify-between hover:border-primary/40 transition-all shadow-md group relative overflow-hidden"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  {/* Status Indicator Bar */}
                  <div
                    className={`h-1 absolute top-0 left-0 right-0 ${
                      isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-primary'
                    }`}
                  />

                  <div className="space-y-3.5">
                    {/* Top Row: Category + Actions */}
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-surface border flex items-center gap-1.5" style={{ borderColor: 'var(--athlon-border)' }}>
                        <span>{catMeta.icon}</span>
                        <span className="text-foreground/70">{catMeta.label}</span>
                      </span>

                      {canManage && (
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleOpenAddModal(item)}
                            className="p-1.5 rounded-lg text-foreground/50 hover:text-primary hover:bg-white/5 transition-all"
                            title="Edit details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.itemUuid)}
                            className="p-1.5 rounded-lg text-foreground/50 hover:text-rose-400 hover:bg-rose-500/10 transition-all"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Item Name & Details */}
                    <div>
                      <h4 className="text-sm font-black text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {item.itemName}
                      </h4>
                      {item.location && (
                        <div className="flex items-center gap-1 text-[11px] text-foreground/45 mt-0.5">
                          <MapPin className="w-3 h-3 text-primary/70 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Stock Display Container */}
                    <div
                      className="p-3.5 rounded-2xl border flex items-center justify-between"
                      style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                    >
                      <div>
                        <span className="text-[10px] uppercase font-bold text-foreground/40 block">Available</span>
                        <div className="flex items-baseline gap-1 mt-0.5">
                          <span
                            className={`text-xl font-black font-mono ${
                              isOut ? 'text-rose-400' : isLow ? 'text-amber-400' : 'text-foreground'
                            }`}
                          >
                            {item.quantity}
                          </span>
                          <span className="text-[11px] font-bold text-foreground/60">{item.unit || 'Units'}</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-foreground/40 block">Min Threshold</span>
                        <span className="text-xs font-bold font-mono text-foreground/60 mt-0.5 block">
                          {item.minThreshold} {item.unit || 'Units'}
                        </span>
                      </div>
                    </div>

                    {/* Cost & Notes */}
                    <div className="flex items-center justify-between text-[11px] text-foreground/50 pt-1">
                      {item.unitCost ? (
                        <span className="font-semibold text-foreground/70">
                          ₹{item.unitCost} <span className="text-[10px] text-foreground/40">/ {item.unit}</span>
                        </span>
                      ) : (
                        <span className="text-foreground/30 italic">No cost set</span>
                      )}

                      <button
                        onClick={() => handleOpenLogs(item.itemUuid)}
                        className="text-[10px] font-bold text-primary hover:underline flex items-center gap-0.5"
                      >
                        <span>Logs</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Stock Action Button */}
                  {canManage && (
                    <div className="pt-3.5 mt-3.5 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                      <button
                        onClick={() => handleOpenAdjustModal(item)}
                        className="w-full py-2 rounded-xl bg-surface border border-primary/30 text-primary font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-primary/10 transition-all active:scale-95 shadow-sm"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Adjust / Use Stock</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* ── DESKTOP VIEW ── */}
      <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
        {/* Header & KPI Pods */}
        <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  Inventory &amp; Supplies
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  {summary?.totalCategories || items.length} SKUs
                </span>
              </div>
              <p className="text-sm text-text-muted mt-1">
                {orgName} — Track shuttlecocks, rackets, training gear, stock alerts, and usage logs.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                onClick={() => handleOpenLogs()}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-sm font-semibold text-foreground hover:border-primary/40 transition-colors cursor-pointer"
              >
                <History className="w-4 h-4 text-primary" />
                Stock History
              </button>
              {canManage && (
                <button
                  onClick={() => handleOpenAddModal()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Equipment
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 pt-4 border-t border-border/70">
            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Total SKUs</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                  {summary?.totalCategories || items.length}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Package className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Units in Stock</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                  {summary?.totalQuantity ?? items.reduce((acc, i) => acc + (i.quantity || 0), 0)}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Boxes className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Low / Depleted</p>
                <p
                  className={`text-2xl font-bold tabular-nums mt-0.5 ${
                    (summary?.lowStockCount || 0) + (summary?.outOfStockCount || 0) > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {(summary?.lowStockCount || 0) + (summary?.outOfStockCount || 0)}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>

            <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-text-muted">Estimated Value</p>
                <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                  ₹{Number(summary?.estimatedTotalValue || 0).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Unified Filter & Search Bar */}
        <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1">
              {[
                { id: 'ALL', label: 'All Status' },
                { id: 'LOW_STOCK', label: 'Low Stock' },
                { id: 'OUT_OF_STOCK', label: 'Depleted' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSelectedStatus(st.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer ${
                    selectedStatus === st.id
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-text-muted hover:text-foreground hover:bg-surface font-medium'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="h-5 w-px bg-border/70 mx-1" />

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-surface/60 border border-border/70 text-xs font-medium text-foreground focus:outline-none focus:border-primary/60 cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-72 shrink-0">
            <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search equipment, location, notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface/60 border border-border/70 text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 transition-colors"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Desktop Items Grid */}
        {loading ? (
          <div className="bg-card border border-border/80 rounded-2xl py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <p className="text-sm text-text-muted font-medium">Loading academy equipment...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-card border border-border/80 rounded-2xl py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-foreground">
                {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'
                  ? 'No Matching Equipment'
                  : 'No Equipment Added Yet'}
              </h3>
              <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
                {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'
                  ? 'Try adjusting your search query or clearing active status and category filters.'
                  : 'Track academy shuttles, rackets, cones, medical kits, and gear stock.'}
              </p>
            </div>
            {canManage && (
              <button
                onClick={() => handleOpenAddModal()}
                className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add First Item
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredItems.map((item) => {
              const catMeta = CATEGORIES.find((c) => c.id === item.category) || {
                label: item.category,
              };
              const isLow = item.status === 'LOW_STOCK';
              const isOut = item.status === 'OUT_OF_STOCK' || item.quantity <= 0;

              return (
                <div
                  key={item.itemUuid}
                  className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2.5 py-0.5 rounded-md bg-surface border border-border/70 text-[11px] font-medium text-text-muted truncate">
                          {catMeta.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                            isOut
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              : isLow
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isOut ? 'Depleted' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleOpenAddModal(item)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
                            title="Edit item"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.itemUuid)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="text-base font-semibold text-foreground line-clamp-1">
                        {item.itemName}
                      </h4>
                      {item.location && (
                        <div className="flex items-center gap-1.5 text-xs text-text-muted mt-1">
                          <MapPin className="w-3.5 h-3.5 text-primary/70 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </div>
                      )}
                    </div>

                    <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-medium text-text-muted block">Available</span>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                          <span
                            className={`text-xl font-bold tabular-nums ${
                              isOut
                                ? 'text-rose-600 dark:text-rose-400'
                                : isLow
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-foreground'
                            }`}
                          >
                            {item.quantity}
                          </span>
                          <span className="text-xs font-medium text-text-muted">
                            {item.unit || 'Units'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] font-medium text-text-muted block">Min Alert</span>
                        <span className="text-xs font-semibold tabular-nums text-foreground mt-0.5 block">
                          {item.minThreshold} {item.unit || 'Units'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-text-muted">
                      {item.unitCost ? (
                        <span className="font-medium text-foreground">
                          ₹{item.unitCost}{' '}
                          <span className="text-text-muted font-normal">/ {item.unit}</span>
                        </span>
                      ) : (
                        <span className="text-text-muted/70">No unit cost</span>
                      )}

                      <button
                        onClick={() => handleOpenLogs(item.itemUuid)}
                        className="inline-flex items-center gap-0.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                      >
                        History
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {canManage && (
                    <div className="pt-3.5 border-t border-border/70">
                      <button
                        onClick={() => handleOpenAdjustModal(item)}
                        className="w-full py-2 rounded-xl bg-surface border border-border/80 hover:border-primary/40 hover:text-primary text-xs font-semibold text-foreground flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Adjust Stock
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          ADD / EDIT EQUIPMENT MODAL
         ══════════════════════════════════════════════════════════════════════ */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg rounded-[28px] border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-foreground">
                    {editingItem ? 'Edit Academy Equipment' : 'Register New Equipment'}
                  </h3>
                  <p className="text-xs text-foreground/50">Configure item details, tracking quantity and threshold</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-xl text-foreground/40 hover:text-foreground hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="space-y-4">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                  Item Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Yonex Mavis 350 (Yellow), Agility Cones Set"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary"
                  style={{ borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground focus:outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                    Unit Type
                  </label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground focus:outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                    Quantity In Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground font-mono focus:outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                    Low Stock Alert At
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formMinThreshold}
                    onChange={(e) => setFormMinThreshold(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground font-mono focus:outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                    Storage Location / Locker
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Court 1 Cabinet, Coach Shelf"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                    Cost Per Unit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 1250"
                    value={formUnitCost}
                    onChange={(e) => setFormUnitCost(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground font-mono focus:outline-none focus:border-primary"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                  Notes &amp; Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional supplier details, batch numbers or usage instructions..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border bg-surface text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary resize-none"
                  style={{ borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-white/5 transition-all"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs flex items-center gap-2 shadow-lg shadow-primary/25 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{editingItem ? 'Save Changes' : 'Create Item'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          QUICK STOCK ADJUSTMENT MODAL
         ══════════════════════════════════════════════════════════════════════ */}
      {isAdjustModalOpen && selectedItemForAdjust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md rounded-[28px] border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--athlon-border)' }}>
              <div>
                <span className="text-[10px] font-black uppercase text-primary tracking-wider">Quick Stock Update</span>
                <h3 className="text-base font-black text-foreground truncate max-w-[280px]">
                  {selectedItemForAdjust.itemName}
                </h3>
              </div>
              <button
                onClick={() => setIsAdjustModalOpen(false)}
                className="p-1.5 rounded-xl text-foreground/40 hover:text-foreground hover:bg-white/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustStock} className="space-y-4">
              {/* Current Quantity Badge */}
              <div
                className="p-3.5 rounded-2xl border flex items-center justify-between"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <span className="text-xs font-bold text-foreground/60">Current Quantity</span>
                <span className="text-base font-black font-mono text-foreground">
                  {selectedItemForAdjust.quantity} {selectedItemForAdjust.unit}
                </span>
              </div>

              {/* Action Type Selection */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-2">
                  Action Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustChangeType('CONSUMED')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      adjustChangeType === 'CONSUMED'
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                        : 'bg-surface border-transparent text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <ArrowDownRight className="w-4 h-4 text-rose-400" />
                    <span>Used / Consumed</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustChangeType('RESTOCK')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      adjustChangeType === 'RESTOCK'
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                        : 'bg-surface border-transparent text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                    <span>Restock / Add</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustChangeType('DAMAGED')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      adjustChangeType === 'DAMAGED'
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                        : 'bg-surface border-transparent text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Broken / Damaged</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustChangeType('ADJUSTMENT')}
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      adjustChangeType === 'ADJUSTMENT'
                        ? 'bg-blue-500/20 border-blue-500/50 text-blue-400'
                        : 'bg-surface border-transparent text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4 text-blue-400" />
                    <span>Recount Audit</span>
                  </button>
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                  Quantity To {adjustChangeType === 'RESTOCK' ? 'Add' : 'Deduct'} ({selectedItemForAdjust.unit})
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 5, 10].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAdjustAmount(String(preset))}
                      className="px-3 py-1.5 rounded-lg border bg-surface text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-white/5 active:scale-95"
                      style={{ borderColor: 'var(--athlon-border)' }}
                    >
                      {preset}
                    </button>
                  ))}
                  <input
                    type="number"
                    min="1"
                    required
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl border bg-surface text-xs font-mono font-bold text-foreground focus:outline-none focus:border-primary text-right"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  />
                </div>
              </div>

              {/* Coach / Staff Selector */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                  Coach / Student Involved (Optional)
                </label>
                <select
                  value={adjustMemberUuid}
                  onChange={(e) => setAdjustMemberUuid(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground focus:outline-none focus:border-primary"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <option value="">General Academy Stock</option>
                  {members.map((m) => (
                    <option key={m.organizationMemberUuid} value={m.organizationMemberUuid}>
                      {m.fullName || 'Coach / Member'} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Reason / Notes */}
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/60 block mb-1.5">
                  Reason / Session Details
                </label>
                <input
                  type="text"
                  placeholder="e.g. Morning Elite Batch Sparring Session"
                  value={adjustNotes}
                  onChange={(e) => setAdjustNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border bg-surface text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary"
                  style={{ borderColor: 'var(--athlon-border)' }}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-white/5 transition-all"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-black text-xs flex items-center gap-2 shadow-lg shadow-primary/25 hover:brightness-110 active:scale-95 transition-all disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>Confirm Stock Update</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          HISTORY & LOGS DRAWER
         ══════════════════════════════════════════════════════════════════════ */}
      {isLogDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md h-full bg-card border-l p-6 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: 'var(--athlon-border)' }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-foreground">Stock Movement Audit</h3>
                    <p className="text-xs text-foreground/50">Recent consumption &amp; refill logs</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsLogDrawerOpen(false)}
                  className="p-1.5 rounded-xl text-foreground/40 hover:text-foreground hover:bg-white/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Log List */}
              <div className="overflow-y-auto max-h-[calc(100vh-160px)] space-y-3 pr-1 hide-scrollbar">
                {logs.length === 0 ? (
                  <div className="text-center py-16 text-foreground/40 text-xs font-semibold">
                    No stock movement history recorded yet.
                  </div>
                ) : (
                  logs.map((log) => {
                    const isPositive = log.quantityChange > 0;
                    return (
                      <div
                        key={log.logUuid || log.logId}
                        className="p-3.5 rounded-2xl border bg-surface/60 space-y-1.5"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-foreground line-clamp-1">
                            {log.itemName || 'Equipment Item'}
                          </span>
                          <span
                            className={`text-xs font-black font-mono px-2 py-0.5 rounded-full ${
                              isPositive
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            }`}
                          >
                            {isPositive ? `+${log.quantityChange}` : log.quantityChange} {log.unit || ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-foreground/50">
                          <span>{log.changeType}</span>
                          <span>After: {log.quantityAfter}</span>
                        </div>

                        {log.notes && <p className="text-[11px] text-foreground/70 italic">"{log.notes}"</p>}

                        <div className="flex items-center justify-between text-[9px] text-foreground/40 pt-1 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                          <span>Logged by: {log.loggedByName || 'Staff'}</span>
                          <span>{log.createdAt ? new Date(log.createdAt).toLocaleDateString() : 'Recent'}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <button
              onClick={() => setIsLogDrawerOpen(false)}
              className="w-full py-2.5 rounded-xl border text-xs font-bold text-foreground/70 hover:text-foreground hover:bg-surface transition-all cursor-pointer"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              Close History
            </button>
          </div>
        </div>
      )}

      {/* ── MOBILE FLOATING ACTION BUTTON (+) ── */}
      {canManage && (
        <div className="block md:hidden">
          <Athlon3DFAB
            onClick={() => handleOpenAddModal()}
            label="Add Equipment"
            title="Add Equipment"
            ariaLabel="Add Equipment"
          />
        </div>
      )}
    </>
  );
}
