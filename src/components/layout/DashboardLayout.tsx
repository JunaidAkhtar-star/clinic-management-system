import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  ArrowRightLeft,
  BarChart3,
  BedDouble,
  Bell,
  Boxes,
  Building,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CalendarX2,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  ClipboardPlus,
  CreditCard,
  FileCheck2,
  FileText,
  FlaskConical,
  FolderHeart,
  HeartPulse,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  MessageSquareHeart,
  Microscope,
  Network,
  PackageCheck,
  Pill,
  Receipt,
  Search,
  Settings,
  Siren,
  Sparkles,
  Stethoscope,
  TestTube2,
  Truck,
  UserCog,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import { ROLE_META, ROLE_NAVIGATION } from '../../utils/permissions';
import { BrandLogo, ToastContainer } from '../ui/CommonUI';
import { GlobalSearchModal } from './GlobalSearchModal';
import { AIAssistantWidget } from '../ai/AIAssistantWidget';

const ICON_MAP: Record<string, React.ReactNode> = {
  LayoutDashboard: <LayoutDashboard className="w-4 h-4" />,
  Building2: <Building2 className="w-4 h-4" />,
  UserCog: <UserCog className="w-4 h-4" />,
  BarChart3: <BarChart3 className="w-4 h-4" />,
  Settings: <Settings className="w-4 h-4" />,
  Siren: <Siren className="w-4 h-4" />,
  Users: <Users className="w-4 h-4" />,
  Stethoscope: <Stethoscope className="w-4 h-4" />,
  Building: <Building className="w-4 h-4" />,
  Network: <Network className="w-4 h-4" />,
  Activity: <Activity className="w-4 h-4" />,
  UserPlus: <UserPlus className="w-4 h-4" />,
  CalendarCheck: <CalendarCheck className="w-4 h-4" />,
  ListOrdered: <ListOrdered className="w-4 h-4" />,
  CreditCard: <CreditCard className="w-4 h-4" />,
  Bell: <Bell className="w-4 h-4" />,
  CalendarDays: <CalendarDays className="w-4 h-4" />,
  FolderHeart: <FolderHeart className="w-4 h-4" />,
  ClipboardPlus: <ClipboardPlus className="w-4 h-4" />,
  Pill: <Pill className="w-4 h-4" />,
  FlaskConical: <FlaskConical className="w-4 h-4" />,
  CalendarClock: <CalendarClock className="w-4 h-4" />,
  Boxes: <Boxes className="w-4 h-4" />,
  CalendarX2: <CalendarX2 className="w-4 h-4" />,
  FileText: <FileText className="w-4 h-4" />,
  PackageCheck: <PackageCheck className="w-4 h-4" />,
  Truck: <Truck className="w-4 h-4" />,
  Microscope: <Microscope className="w-4 h-4" />,
  ClipboardList: <ClipboardList className="w-4 h-4" />,
  TestTube2: <TestTube2 className="w-4 h-4" />,
  FileCheck2: <FileCheck2 className="w-4 h-4" />,
  Receipt: <Receipt className="w-4 h-4" />,
  HeartPulse: <HeartPulse className="w-4 h-4" />,
  Ambulance: <Ambulance className="w-4 h-4" />,
  BedDouble: <BedDouble className="w-4 h-4" />,
  ArrowRightLeft: <ArrowRightLeft className="w-4 h-4" />,
  CalendarPlus: <CalendarPlus className="w-4 h-4" />,
  MessageSquareHeart: <MessageSquareHeart className="w-4 h-4" />
};

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { db, currentUser, logout, markNotificationRead, markAllNotificationsRead } = useClinic();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [menuFilter, setMenuFilter] = useState('');

  const roleMeta = currentUser ? ROLE_META[currentUser.role] : undefined;
  const navGroups = currentUser ? ROLE_NAVIGATION[currentUser.role] || [] : [];
  const filteredGroups = useMemo(() => {
    const q = menuFilter.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (it) => it.label.toLowerCase().includes(q) || g.module.toLowerCase().includes(q)
        )
      }))
      .filter((g) => g.items.length > 0);
  }, [navGroups, menuFilter]);

  const myNotifications = useMemo(() => {
    if (!db || !currentUser) return [];
    return db.notifications.filter((n) => {
      if (!n.targetRoles.includes(currentUser.role)) return false;
      if (currentUser.role === 'patient' && n.targetUhid && n.targetUhid !== currentUser.linkedId) return false;
      return true;
    });
  }, [db, currentUser]);

  if (!currentUser || !roleMeta) return null;

  const unreadCount = myNotifications.filter((n) => !n.readBy.includes(currentUser.id)).length;

  const activeGroup =
    navGroups.find((g) => g.items.some((it) => it.path === location.pathname)) || navGroups[0];
  const currentNav =
    activeGroup?.items.find((it) => it.path === location.pathname) || navGroups[0]?.items[0];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden no-print"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar (Reference Module -> Sub-Module Hierarchy) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-gradient-to-b from-[#0A3446] via-[#0B3C4E] to-[#072634] text-white border-r border-teal-950/60 flex flex-col transition-all duration-200 no-print ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-72'
        } ${mobileOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between">
          <Link to={roleMeta.homePath} className="overflow-hidden">
            <BrandLogo compact={sidebarCollapsed} light />
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-white/70 hover:bg-white/10 lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!sidebarCollapsed && (
          <div className="px-3 pt-3 pb-2 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={menuFilter}
                onChange={(e) => setMenuFilter(e.target.value)}
                placeholder="Search available menus..."
                className="w-full pl-8 pr-3 py-2 text-xs bg-white/10 text-white placeholder:text-white/55 border border-white/15 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400/40"
              />
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between text-[11px]">
              <span className="font-semibold text-emerald-300 truncate">{roleMeta.shortLabel}</span>
              <span className="font-mono-id text-white/60">{currentUser.linkedId}</span>
            </div>
          </div>
        )}

        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-4">
          {filteredGroups.map((group) => (
            <div key={group.module} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 pt-1 pb-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  {group.module}
                </div>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = location.pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      title={sidebarCollapsed ? `${group.module}: ${item.label}` : undefined}
                      className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all ${
                        active
                          ? 'bg-white text-slate-900 font-semibold shadow-sm'
                          : 'text-white/90 font-medium hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={active ? 'text-teal-700' : 'text-white/80'}>
                          {ICON_MAP[item.icon] || <LayoutDashboard className="w-4 h-4" />}
                        </span>
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!sidebarCollapsed && active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600 shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
              location.pathname === '/profile'
                ? 'bg-white text-slate-900 font-semibold'
                : 'text-white/85 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Settings className={`w-4 h-4 ${location.pathname === '/profile' ? 'text-teal-700' : 'text-white/75'}`} />
            {!sidebarCollapsed && <span>Profile & Security</span>}
          </Link>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                if (window.innerWidth < 1024) setMobileOpen(true);
                else setSidebarCollapsed((c) => !c);
              }}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
              aria-label="Toggle navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <span className="font-semibold text-teal-700">{roleMeta.shortLabel}</span>
              <ChevronRight className="w-3.5 h-3.5" />
              {location.pathname !== '/profile' && activeGroup && (
                <>
                  <span className="text-slate-500 truncate">{activeGroup.module}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </>
              )}
              <span className="font-semibold text-slate-900 truncate">
                {location.pathname === '/profile' ? 'Profile & Security' : currentNav?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/70 text-slate-600 rounded-xl text-xs font-medium transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden md:inline">Global Search...</span>
              <kbd className="hidden lg:inline px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded">
                Ctrl K
              </kbd>
            </button>

            {/* AI Assistant Access */}
            <button
              onClick={() => setAiOpen((o) => !o)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-50 text-teal-700 hover:bg-teal-100 border border-teal-200/70 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Copilot</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <span className="text-sm font-bold text-slate-900">Notifications ({unreadCount} unread)</span>
                    <button
                      onClick={() => markAllNotificationsRead()}
                      className="text-xs font-semibold text-teal-700 hover:underline flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {myNotifications.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-500">All caught up!</div>
                    ) : (
                      myNotifications.slice(0, 12).map((n) => {
                        const unread = !n.readBy.includes(currentUser.id);
                        return (
                          <button
                            key={n.id}
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.linkPath) navigate(n.linkPath);
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                              unread ? 'bg-teal-50/40' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900">{n.title}</span>
                              <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill */}
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-xl border border-slate-200/80 hover:bg-slate-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-600 to-slate-800 text-white text-xs font-bold flex items-center justify-center">
                {currentUser.name
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <div className="text-xs font-bold text-slate-900">{currentUser.name}</div>
                <div className="text-[10px] font-medium text-teal-700">{roleMeta.shortLabel}</div>
              </div>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto space-y-6">{children}</main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AIAssistantWidget open={aiOpen} onToggle={() => setAiOpen((o) => !o)} />
      <ToastContainer />
    </div>
  );
};
