import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardEdit,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  UserCog,
  X,
} from 'lucide-react';
import { ActionPlansView } from './components/ActionPlansView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IndicatorsCatalogView } from './components/IndicatorsCatalogView';
import { LoginScreen } from './components/LoginScreen';
import { MonthlyEntryView } from './components/MonthlyEntryView';
import {
  FirebaseAuthProvider,
  useFirebaseAuth,
} from './context/FirebaseAuthContext';
import {
  deleteIcuEntry,
  fetchYearEntries,
  saveIcuEntriesBatch,
  seedSampleEntries,
  updateSingleEntryActionPlan,
  UpsertIcuEntryInput,
} from './services/icuService';
import {
  AppTab,
  IcuIndicatorEntry,
  IndicatorId,
  PaymentScheme,
  PeriodMode,
  SchemeFilter,
} from './types/icu';

const TAB_TITLES: Record<AppTab, string> = {
  dashboard: 'แดชบอร์ดภาพรวม',
  entry: 'บันทึกตัวชี้วัดรายเดือน',
  action_plans: 'แนวทางการแก้ไข (ไม่ผ่านเกณฑ์)',
  indicators: 'คู่มือ 14 ตัวชี้วัด ICU',
};

function IcuWorkspace() {
  const { user, profile, authReady, isAdmin, logOut, updateProfileInfo } =
    useFirebaseAuth();

  const now = useMemo(() => new Date(), []);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [year, setYear] = useState<number>(now.getFullYear());
  const [month, setMonth] = useState<number>(now.getMonth() + 1);
  const [periodMode, setPeriodMode] = useState<PeriodMode>('monthly');
  const [schemeFilter, setSchemeFilter] = useState<SchemeFilter>('all');
  const [entryScheme, setEntryScheme] = useState<PaymentScheme>('sso');
  const [focusIndicatorId, setFocusIndicatorId] = useState<IndicatorId | null>(
    null
  );
  const [viewAllDepartment, setViewAllDepartment] = useState<boolean>(false);

  const [entries, setEntries] = useState<IcuIndicatorEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState<boolean>(false);
  const [seeding, setSeeding] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPosition, setEditPosition] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadEntries = useCallback(async () => {
    if (!authReady || !user) return;
    setLoadingEntries(true);
    try {
      const data = await fetchYearEntries(
        user.uid,
        year,
        isAdmin && viewAllDepartment
      );
      setEntries(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(
        'error',
        msg.includes('Quota exceeded')
          ? 'การใช้งานฐานข้อมูลเกินโควต้าประจำวัน'
          : 'ไม่สามารถโหลดข้อมูลตัวชี้วัดได้ กรุณาลองใหม่'
      );
    } finally {
      setLoadingEntries(false);
    }
  }, [authReady, user, year, isAdmin, viewAllDepartment, showToast]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const missedThisPeriodCount = useMemo(() => {
    return entries.filter((e) => {
      if (e.isMet) return false;
      if (periodMode === 'monthly' && e.month !== month) return false;
      return true;
    }).length;
  }, [entries, periodMode, month]);

  const handleSaveBatch = async (inputs: UpsertIcuEntryInput[]) => {
    try {
      await saveIcuEntriesBatch(inputs);
      await loadEntries();
      showToast(
        'success',
        `บันทึกข้อมูลตัวชี้วัดสำเร็จแล้ว (${inputs.length} รายการ)`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ';
      showToast('error', msg);
    }
  };

  const handleUpdateActionPlan = async (
    entryId: string,
    incidentDetail: string,
    correctiveAction: string
  ) => {
    try {
      await updateSingleEntryActionPlan(
        entryId,
        incidentDetail,
        correctiveAction,
        profile?.displayName ?? user?.displayName ?? 'พยาบาลแผนก ICU'
      );
      await loadEntries();
      showToast('success', 'อัปเดตรายละเอียดและแนวทางการแก้ไขเรียบร้อยแล้ว');
    } catch {
      showToast('error', 'ไม่สามารถอัปเดตแนวทางการแก้ไขได้');
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    try {
      await deleteIcuEntry(entryId);
      await loadEntries();
      showToast('success', 'ลบข้อมูลตัวชี้วัดเรียบร้อยแล้ว');
    } catch {
      showToast('error', 'ไม่สามารถลบข้อมูลได้');
    }
  };

  const handleSeedSampleData = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const existingIds = new Set(entries.map((e) => e.id));
      const created = await seedSampleEntries(
        user.uid,
        year,
        month,
        profile?.displayName ?? user.displayName ?? 'หัวหน้าพยาบาล ICU',
        existingIds
      );
      await loadEntries();
      showToast(
        'success',
        created > 0
          ? `โหลดข้อมูลตัวอย่างเรียบร้อยแล้ว (${created} รายการ)`
          : 'มีข้อมูลตัวอย่างในเดือนนี้อยู่แล้ว'
      );
    } catch {
      showToast('error', 'โหลดข้อมูลตัวอย่างไม่สำเร็จ');
    } finally {
      setSeeding(false);
    }
  };

  const handleJumpToEntry = (scheme: PaymentScheme, indicatorId?: IndicatorId) => {
    setEntryScheme(scheme);
    setFocusIndicatorId(indicatorId ?? null);
    setActiveTab('entry');
  };

  const openProfileModal = () => {
    setEditName(profile?.displayName ?? user?.displayName ?? '');
    setEditPosition(
      profile?.position ??
        (isAdmin ? 'หัวหน้าพยาบาลแผนกผู้ป่วยวิกฤต' : 'พยาบาลวิชาชีพ แผนกผู้ป่วยวิกฤต')
    );
    setProfileModalOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim() || !editPosition.trim()) return;
    setSavingProfile(true);
    try {
      await updateProfileInfo(editName, editPosition);
      setProfileModalOpen(false);
      showToast('success', 'บันทึกข้อมูลผู้ใช้งานเรียบร้อยแล้ว');
    } catch {
      showToast('error', 'ไม่สามารถบันทึกข้อมูลผู้ใช้งานได้');
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-teal-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-teal-500 text-white flex items-center justify-center mx-auto shadow-sm">
            <Activity className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-slate-700">
            กำลังเชื่อมต่อระบบตัวชี้วัดแผนกผู้ป่วยวิกฤต...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const navItems: {
    id: AppTab;
    label: string;
    icon: typeof LayoutDashboard;
    activeClass: string;
    iconBgActive: string;
    iconBgIdle: string;
    count?: number;
  }[] = [
    {
      id: 'dashboard',
      label: 'แดชบอร์ดภาพรวม',
      icon: LayoutDashboard,
      activeClass: 'bg-sky-50 text-sky-800',
      iconBgActive: 'bg-sky-500 text-white',
      iconBgIdle: 'bg-sky-100/80 text-sky-600',
    },
    {
      id: 'entry',
      label: 'บันทึกตัวชี้วัดรายเดือน',
      icon: ClipboardEdit,
      activeClass: 'bg-emerald-50 text-emerald-800',
      iconBgActive: 'bg-emerald-500 text-white',
      iconBgIdle: 'bg-emerald-100/80 text-emerald-600',
    },
    {
      id: 'action_plans',
      label: 'แนวทางการแก้ไข',
      icon: AlertTriangle,
      activeClass: 'bg-rose-50 text-rose-800',
      iconBgActive: 'bg-rose-500 text-white',
      iconBgIdle: 'bg-rose-100/80 text-rose-600',
      count: missedThisPeriodCount,
    },
    {
      id: 'indicators',
      label: 'เกณฑ์ 14 ตัวชี้วัด',
      icon: BookOpen,
      activeClass: 'bg-indigo-50 text-indigo-800',
      iconBgActive: 'bg-indigo-500 text-white',
      iconBgIdle: 'bg-indigo-100/80 text-indigo-600',
    },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-sky-100">
      {/* Brand Header */}
      <div className="p-5 border-b border-sky-100 bg-gradient-to-br from-sky-50/80 to-teal-50/50">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Activity className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-slate-900 truncate">
              ICU Quality KPI
            </p>
            <p className="text-xs font-semibold text-sky-700 truncate">
              รพ.ราชธานีหนองแค
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3.5 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                isActive
                  ? item.activeClass
                  : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isActive ? item.iconBgActive : item.iconBgIdle
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && item.count > 0 && (
                <span className="font-mono text-sm font-bold text-rose-600 tabular-nums shrink-0">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Admin Department Scope Toggle */}
      {isAdmin && (
        <div className="px-4 py-3.5 border-t border-sky-100 bg-sky-50/40">
          <p className="text-xs font-bold text-sky-800 mb-2">
            ขอบเขตข้อมูล (หัวหน้าพยาบาล)
          </p>
          <div className="grid grid-cols-2 gap-1 p-1 bg-white border border-sky-100 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setViewAllDepartment(false)}
              className={`py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                !viewAllDepartment
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ที่ฉันบันทึก
            </button>
            <button
              type="button"
              onClick={() => setViewAllDepartment(true)}
              className={`py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                viewAllDepartment
                  ? 'bg-teal-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              รวมทั้งแผนก
            </button>
          </div>
        </div>
      )}

      {/* User Account Footer */}
      <div className="p-4 border-t border-sky-100 space-y-2">
        <button
          type="button"
          onClick={openProfileModal}
          className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-slate-900 truncate">
              {profile?.displayName ?? user.displayName ?? 'ผู้ใช้งาน'}
            </p>
            <UserCog className="w-4 h-4 text-sky-500 shrink-0" />
          </div>
          <p className="text-xs font-medium text-slate-600 truncate mt-0.5">
            {profile?.position ?? 'แผนกผู้ป่วยวิกฤต (ICU)'}
          </p>
        </button>

        <button
          type="button"
          onClick={logOut}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          ออกจากระบบ
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50/70 via-white to-teal-50/60 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/40 backdrop-blur-[2px] flex no-print"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-sky-100 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนูนำทาง"
              className="lg:hidden p-2 -ml-2 rounded-xl text-slate-700 hover:bg-sky-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm sm:text-base min-w-0">
              <span className="font-semibold text-sky-700 hidden sm:inline whitespace-nowrap">
                แผนกผู้ป่วยวิกฤต รพ.ราชธานีหนองแค
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-bold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'entry' && (
              <button
                type="button"
                onClick={() => setActiveTab('entry')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-600 hover:to-teal-600 text-white text-sm font-bold transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                บันทึกตัวชี้วัด
              </button>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              entries={entries}
              loading={loadingEntries}
              year={year}
              month={month}
              periodMode={periodMode}
              schemeFilter={schemeFilter}
              onYearChange={setYear}
              onMonthChange={setMonth}
              onPeriodModeChange={setPeriodMode}
              onSchemeFilterChange={setSchemeFilter}
              onJumpToEntry={handleJumpToEntry}
              onJumpToActionPlans={() => setActiveTab('action_plans')}
              onSeedSampleData={handleSeedSampleData}
              seeding={seeding}
            />
          )}

          {activeTab === 'entry' && (
            <MonthlyEntryView
              ownerId={user.uid}
              recordedBy={
                profile?.displayName ?? user.displayName ?? 'พยาบาลแผนก ICU'
              }
              entries={entries}
              year={year}
              month={month}
              activeScheme={entryScheme}
              focusIndicatorId={focusIndicatorId}
              onYearChange={setYear}
              onMonthChange={setMonth}
              onSchemeChange={setEntryScheme}
              onClearFocusIndicator={() => setFocusIndicatorId(null)}
              onSaveBatch={handleSaveBatch}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === 'action_plans' && (
            <ActionPlansView
              entries={entries}
              year={year}
              month={month}
              periodMode={periodMode}
              schemeFilter={schemeFilter}
              recordedBy={
                profile?.displayName ?? user.displayName ?? 'พยาบาลแผนก ICU'
              }
              onYearChange={setYear}
              onMonthChange={setMonth}
              onPeriodModeChange={setPeriodMode}
              onSchemeFilterChange={setSchemeFilter}
              onUpdateActionPlan={handleUpdateActionPlan}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === 'indicators' && <IndicatorsCatalogView />}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed top-20 right-4 sm:right-6 z-50 max-w-sm rounded-2xl px-5 py-4 shadow-lg border flex items-center gap-3 text-sm sm:text-base font-bold no-print ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-rose-600 text-white border-rose-500'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          )}
          <span className="leading-snug">{toast.message}</span>
        </div>
      )}

      {/* Edit Profile Modal */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setProfileModalOpen(false)}
        >
          <div
            className="bg-white border border-sky-100 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                แก้ไขข้อมูลผู้บันทึก
              </h3>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  ชื่อ-นามสกุลผู้บันทึก
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  ตำแหน่ง
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm sm:text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-500"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={savingProfile || !editName.trim() || !editPosition.trim()}
                className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseAuthProvider>
        <IcuWorkspace />
      </FirebaseAuthProvider>
    </ErrorBoundary>
  );
}
