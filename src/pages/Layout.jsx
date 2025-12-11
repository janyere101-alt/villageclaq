
import React from 'react';
import { Link, useLocation, useSearchParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { 
  Building2, 
  LogOut, 
  Menu, 
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  HeartHandshake,
  CreditCard,
  BarChart3,
  Calendar as CalendarIcon,
  BellRing,
  ChevronDown,
  Wifi,
  WifiOff,
  User as UserIcon,
  Plus,
  Globe,
  Ticket,
  Shield,
  MessageSquare
  } from "lucide-react";
import NotificationBell from "@/components/layout/NotificationBell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { SyncManager } from "@/components/services/SyncManager";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { I18nProvider, useTranslation } from "@/components/utils/i18n";

export default function Layout({ children }) {
  return (
    <I18nProvider>
      <LayoutContent>{children}</LayoutContent>
    </I18nProvider>
  );
}

function LayoutContent({ children }) {
  const { t, language, changeLanguage } = useTranslation();

  const [isOnline, setIsOnline] = React.useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');

  // --- Auth & Online Status ---
  React.useEffect(() => {
    const handleOnline = () => { setIsOnline(true); SyncManager.processQueue(); };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [user, setUser] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const checkAuth = async () => {
      try {
        const isAuth = await base44.auth.isAuthenticated();
        if (isAuth) {
          const userData = await base44.auth.me();
          setUser(userData);
        }
      } catch (error) {
        console.error("Auth check failed", error);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  // --- Data Fetching for Navigation Context ---
  const { data: memberships } = useQuery({
    queryKey: ['my-memberships', user?.id],
    queryFn: () => base44.entities.Membership.filter({ user_id: user.id }),
    enabled: !!user?.id,
  });

  const { data: groups } = useQuery({
    queryKey: ['my-groups', memberships],
    queryFn: async () => {
        if (!memberships?.length) return [];
        
        // 1. Fetch groups for direct memberships
        const promises = memberships.map(async (m) => {
          try {
            return await base44.entities.Group.get(m.group_id);
          } catch (error) {
            console.warn(`Failed to fetch group ${m.group_id}:`, error);
            return null;
          }
        });
        let userGroups = (await Promise.all(promises)).filter(Boolean);

        // 2. Enterprise Logic: If user is Enterprise Admin in HQ, fetch all branch groups
        const enterpriseMembership = memberships.find(m => m?.is_enterprise_admin);
        if (enterpriseMembership) {
            // Find the HQ group (must be one of the userGroups since we have membership)
            const hqGroup = userGroups.find(g => g?.id === enterpriseMembership.group_id);
            if (hqGroup?.organization_id) {
                 try {
                     const orgGroups = await base44.entities.Group.filter({ organization_id: hqGroup.organization_id });
                     // Merge groups, avoiding duplicates
                     const existingIds = new Set(userGroups.map(g => g?.id).filter(Boolean));
                     orgGroups.forEach(og => {
                         if (og?.id && !existingIds.has(og.id)) {
                             userGroups.push(og);
                             existingIds.add(og.id);
                         }
                     });
                 } catch (err) {
                     console.error("Failed to fetch enterprise groups", err);
                 }
            }
        }
        
        return userGroups.filter(Boolean);
    },
    enabled: !!memberships?.length
  });

  const currentGroup = groups?.find(g => g?.id === groupId);

  // Fetch Organization for context if applicable
  const { data: organization } = useQuery({
      queryKey: ['organization', currentGroup?.organization_id],
      queryFn: () => base44.entities.Organization.get(currentGroup.organization_id),
      enabled: !!currentGroup?.organization_id
  });
  
  // Determine active membership.
  // If navigated to a branch where user has NO direct membership (but is Enterprise Admin), 
  // we might default to their HQ membership or a "virtual" membership logic.
  // For now, finding the direct membership or falling back to HQ membership if enterprise admin.
  let currentMembership = memberships?.find(m => m?.group_id === groupId);
  
  // Enterprise Fallback: If no direct membership in this group, but I am Enterprise Admin,
  // allow access using my HQ membership credentials (conceptually).
  const enterpriseMembership = memberships?.find(m => m?.is_enterprise_admin);
  if (!currentMembership && enterpriseMembership && currentGroup?.organization_id) {
       // Verify this group belongs to the same org
       // (We can't easily check org ID of the enterprise membership's group without the group object, 
       // but we fetched 'groups' which includes 'currentGroup')
       // Simplified: if 'groups' contains 'currentGroup', we assume access is granted by the query logic above.
       if (groups?.some(g => g?.id === groupId)) {
           currentMembership = {
               ...enterpriseMembership,
               // Mask the group_id to look like local membership for UI components that rely on it?
               // Or keep it as HQ membership. Keeping as HQ membership might confuse components checking group_id match.
               // Let's create a virtual context or just use the permissions.
               role_name: "Enterprise Admin",
               is_group_admin: true, // Enterprise admin implies group admin privileges
               group_id: groupId // Masquerade as local for context checks
           };
       }
  }

  // Determine Role
  // Check for ANY admin permissions in the position
  const [adminPermissions, setAdminPermissions] = React.useState([]);
  
  // We need to check permissions if not group admin
  // This is a side effect fetch inside layout, ideally we use React Query for this check
  // But hooks inside conditionals are bad. Let's use a new query.
  const { data: myPositionPerms } = useQuery({
      queryKey: ['my-permissions', currentMembership?.position_id],
      queryFn: async () => {
          if (!currentMembership?.position_id) return [];
          return await base44.entities.PositionPermission.filter({ group_position_id: currentMembership.position_id });
      },
      enabled: !!currentMembership?.position_id
  });

  const isSuperAdmin = user?.is_super_admin || user?.platform_role === 'super_admin';
  const isPlatformAdmin = isSuperAdmin || ['support_admin', 'finance_support', 'content_manager'].includes(user?.platform_role);
  
  // Admin if group_admin OR has ANY view permission on an admin module
  const hasAdminAccess = React.useMemo(() => {
      if (currentMembership?.is_group_admin || currentMembership?.is_group_staff || currentMembership?.is_enterprise_admin) return true;
      if (myPositionPerms && myPositionPerms.some(p => p.can_view)) return true;
      return false;
  }, [currentMembership, myPositionPerms]);

  const isGroupAdmin = hasAdminAccess; // Reuse existing variable name for layout logic, but now it means "Has Staff Access"
  const isEnterpriseAdmin = currentMembership?.is_enterprise_admin;

  // Protect Admin Routes
  React.useEffect(() => {
    if (!loading && user && !isSuperAdmin && location.pathname.startsWith('/Admin')) {
      navigate('/Dashboard');
    }
  }, [loading, user, isSuperAdmin, location.pathname, navigate]);

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  const handleLogin = async () => {
    await base44.auth.redirectToLogin(window.location.href);
  };

  const handleGroupSwitch = (newGroupId) => {
    const newParams = new URLSearchParams(searchParams);
    if (newGroupId) {
      newParams.set('groupId', newGroupId);
    } else {
      newParams.delete('groupId');
    }
    navigate(`/Dashboard?${newParams.toString()}`);
  };

  if (loading) {
    return <div className="h-screen w-full flex items-center justify-center bg-gray-50">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>;
  }

  // Account Locked Check
  if (user && user.status === 'locked') {
      return (
          <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
              <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-gray-100">
                  <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                      <Shield className="w-8 h-8 text-red-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Account Locked</h2>
                  <p className="text-gray-500 mb-8">
                      Your account has been suspended by an administrator. Please contact support to resolve this issue.
                  </p>
                  <Button onClick={handleLogout} variant="outline" className="w-full">
                      Log Out
                  </Button>
              </div>
          </div>
      );
  }

  // Marketing Layout
  const publicRoutes = ['/', '/About', '/Features', '/Contact', '/FAQ', '/Pricing'];
  if (publicRoutes.includes(location.pathname)) {
     // If logged in and on home, redirect to dashboard - REMOVED to allow access to landing page
     // if (user && location.pathname === '/') { ... }

     return (
      <div className="min-h-screen bg-background font-sans">
        <header className="fixed w-full z-50 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm transition-all duration-300">
          <div className="container mx-auto px-4 h-18 flex items-center justify-between py-4">
            <Link to="/" className="flex items-center gap-2.5">
              <img 
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69352d20c9837f38d8bb0086/a1a2cebf1_image.png" 
                alt="VillageClaq" 
                className="h-10 w-auto"
              />
            </Link>
            
            <nav className="hidden md:flex items-center gap-8">
               <Link to="/" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">
                   {t('nav.home')}
               </Link>
               <Link to="/Features" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">
                   {t('nav.features')}
               </Link>
               <Link to="/Pricing" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">
                   {t('nav.pricing')}
               </Link>
               <Link to="/About" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">
                   {t('nav.about')}
               </Link>
               <Link to="/Contact" className="text-sm font-medium text-gray-600 hover:text-primary transition-colors">
                   {t('nav.contact')}
               </Link>
            </nav>

            <div className="flex items-center gap-4">
              <div className="flex items-center text-sm font-medium border rounded-md overflow-hidden">
                 <button onClick={() => changeLanguage('en')} className={`px-2 py-1 ${language === 'en' ? 'bg-slate-100 text-primary' : 'hover:bg-slate-50'}`}>EN</button>
                 <button onClick={() => changeLanguage('fr')} className={`px-2 py-1 ${language === 'fr' ? 'bg-slate-100 text-primary' : 'hover:bg-slate-50'}`}>FR</button>
              </div>
              {user ? (
                  <Button onClick={() => navigate('/Dashboard')} className="bg-primary hover:bg-teal-800 text-white font-semibold shadow-md hover:shadow-lg transition-all rounded-lg px-6">
                    {t('nav.dashboard')}
                  </Button>
              ) : (
                  <>
                    <Button variant="ghost" onClick={handleLogin} className="text-gray-700 hover:text-primary hover:bg-primary-soft">
                      {t('nav.login')}
                    </Button>
                    <Button onClick={handleLogin} className="bg-[#F59E0B] hover:bg-[#D97706] text-white font-semibold shadow-md hover:shadow-lg transition-all rounded-lg px-6">
                      {t('nav.start_trial')}
                    </Button>
                  </>
              )}
            </div>
          </div>
        </header>
        <main className="pt-20">
          {children}
        </main>
      </div>
    );
  }

  // --- Global App Shell ---

  const SidebarContent = () => (
    <>
      <Link to="/Dashboard" className="px-6 py-5 border-b border-white/10 flex items-center gap-3 h-16 bg-[#0B1120] hover:bg-[#141b2e] transition-colors cursor-pointer">
        <img 
          src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69352d20c9837f38d8bb0086/a1a2cebf1_image.png" 
          alt="VillageClaq" 
          className="h-8 w-auto brightness-0 invert"
        />
      </Link>
      
      <div className="p-4 flex-1 overflow-y-auto bg-[#0B1120]">
        <nav className="space-y-1">
          {/* Language Switcher in Sidebar (Mobile/Desktop) */}
          <div className="px-3 mb-4 md:hidden">
             <div className="flex items-center text-xs font-medium border border-slate-700 rounded-md overflow-hidden w-fit">
                 <button onClick={() => changeLanguage('en')} className={`px-2 py-1 ${language === 'en' ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}>EN</button>
                 <button onClick={() => changeLanguage('fr')} className={`px-2 py-1 ${language === 'fr' ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}>FR</button>
             </div>
          </div>
          {/* PLATFORM ADMIN VIEW */}
          {isPlatformAdmin && (
            <>
              <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Platform Admin</div>
              
              {(isSuperAdmin || user?.platform_role === 'support_admin') && (
                  <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/AdminDashboard" active={location.pathname === '/AdminDashboard'} />
              )}
              
              {(isSuperAdmin || user?.platform_role === 'support_admin') && (
                  <SidebarItem icon={Building2} label="Groups" to="/AdminGroups" active={location.pathname === '/AdminGroups'} />
              )}
              
              {(isSuperAdmin || user?.platform_role === 'support_admin') && (
                  <SidebarItem icon={Users} label="Users" to="/AdminUsers" active={location.pathname === '/AdminUsers'} />
              )}
              
              {(isSuperAdmin || user?.platform_role === 'finance_support') && (
                  <>
                    <SidebarItem icon={CreditCard} label="Subscription Plans" to="/AdminPlans" active={location.pathname === '/AdminPlans'} />
                    <SidebarItem icon={Ticket} label="Vouchers" to="/AdminVouchers" active={location.pathname === '/AdminVouchers'} />
                  </>
              )}
              
              {(isSuperAdmin || user?.platform_role === 'finance_support' || user?.platform_role === 'content_manager') && (
                  <SidebarItem icon={BarChart3} label="Reports & Analytics" to="/AdminReports" active={location.pathname === '/AdminReports'} />
              )}
              
              {isSuperAdmin && (
                  <SidebarItem icon={Settings} label="Settings" to="/Settings" active={location.pathname === '/Settings'} />
              )}
            </>
          )}

          {/* GROUP CONTEXT VIEW */}
          {!isSuperAdmin && currentGroup && (
          <>
          {/* ENTERPRISE ADMIN LINK */}
          {currentMembership?.is_enterprise_admin && (
           <div className="mb-4">
               <SidebarItem 
                   icon={Globe} 
                   label="Enterprise Overview" 
                   to="/EnterpriseDashboard" 
                   active={location.pathname === '/EnterpriseDashboard'} 
               />
               <div className="my-2 border-b border-white/10 mx-3"></div>
           </div>
          )}

          {/* GROUP ADMIN / STAFF */}
              {isGroupAdmin ? (
                <>
                  <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Management</div>
                  <SidebarItem icon={LayoutDashboard} label={t('sidebar.dashboard')} to={`/Dashboard${location.search}`} active={location.pathname === '/Dashboard'} />
                  <SidebarItem icon={MessageSquare} label={t('sidebar.communication')} to={`/Communication${location.search}`} active={location.pathname === '/Communication'} />
                  <SidebarItem icon={Users} label={t('sidebar.members')} to={`/Members${location.search}`} active={location.pathname === '/Members'} />
                  <SidebarItem icon={Shield} label={t('sidebar.roles')} to={`/Roles${location.search}`} active={location.pathname === '/Roles'} />
                  <SidebarItem icon={CalendarIcon} label={t('sidebar.events')} to={`/Events${location.search}`} active={location.pathname.includes('Event')} />
                  <SidebarItem icon={Wallet} label={t('sidebar.contributions')} to={`/Contributions${location.search}`} active={location.pathname === '/Contributions'} />
                  <SidebarItem icon={HeartHandshake} label={t('sidebar.relief')} to={`/ReliefPlans${location.search}`} active={location.pathname === '/ReliefPlans'} />
                  <SidebarItem icon={BarChart3} label={t('sidebar.reports')} to={`/Reports${location.search}`} active={location.pathname === '/Reports'} />
                  <SidebarItem icon={CreditCard} label={t('sidebar.billing')} to={`/GroupBilling${location.search}`} active={location.pathname === '/GroupBilling'} />
                  <SidebarItem icon={Settings} label={t('sidebar.group_settings')} to={`/GroupSettings${location.search}`} active={location.pathname === '/GroupSettings'} />
                  </>
                  ) : (
                /* MEMBER VIEW */
                <>
                  <div className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Menu</div>
                  <SidebarItem icon={LayoutDashboard} label={t('sidebar.dashboard')} to={`/Dashboard${location.search}`} active={location.pathname === '/Dashboard'} />
                  <SidebarItem icon={MessageSquare} label={t('sidebar.communication')} to={`/Communication${location.search}`} active={location.pathname === '/Communication'} />
                  <SidebarItem icon={Wallet} label={t('sidebar.my_contributions')} to={`/MyContributions${location.search}`} active={location.pathname === '/MyContributions'} />
                  <SidebarItem icon={HeartHandshake} label={t('sidebar.my_relief')} to={`/MyRelief${location.search}`} active={location.pathname === '/MyRelief'} />
                  <SidebarItem icon={CalendarIcon} label={t('sidebar.my_events')} to={`/MyEvents${location.search}`} active={location.pathname === '/MyEvents'} />
                  <SidebarItem icon={Users} label={t('sidebar.my_family')} to={`/MyFamily${location.search}`} active={location.pathname === '/MyFamily'} />
                  <SidebarItem icon={BellRing} label={t('sidebar.notifications')} to={`/Notifications${location.search}`} active={location.pathname === '/Notifications'} />
                </>
              )}
            </>
          )}

          {/* NO GROUP SELECTED (New User) */}
          {!isSuperAdmin && !currentGroup && (
             <>
               <SidebarItem icon={LayoutDashboard} label="Dashboard" to="/Dashboard" active={location.pathname === '/Dashboard'} />
               <SidebarItem icon={Plus} label="Create Group" to="/CreateGroup" active={location.pathname === '/CreateGroup'} />
             </>
          )}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 bg-[#0B1120]">
          <div className="text-xs text-slate-500 text-center font-medium">
             v1.0.0
          </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background flex font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-[#0B1120] border-r border-gray-800 fixed h-full z-30 shadow-xl">
        <SidebarContent />
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:ml-64 flex flex-col min-h-screen">
        
        {/* Top Bar */}
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-4 lg:px-8 sticky top-0 z-20">
          
          {/* Left: Mobile Trigger & Context Title */}
          <div className="flex items-center gap-4">
             {/* Mobile Menu Trigger */}
             <div className="md:hidden">
               <Sheet>
                 <SheetTrigger asChild>
                   <Button variant="ghost" size="icon" className="-ml-2">
                     <Menu className="h-6 w-6 text-gray-600" />
                   </Button>
                 </SheetTrigger>
                 <SheetContent side="left" className="w-64 p-0 bg-[#0B1120] border-gray-800">
                   <SidebarContent />
                 </SheetContent>
               </Sheet>
             </div>

             {/* Context Title */}
             {currentGroup ? (
               <div className="flex flex-col">
                  {/* Breadcrumb / Organization Context */}
                  {organization && (
                       <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-0.5">
                           {currentMembership?.is_enterprise_admin ? (
                               <Link to="/EnterpriseDashboard" className="hover:text-primary hover:underline font-medium flex items-center gap-1">
                                   <Globe className="w-3 h-3" />
                                   {organization.name}
                               </Link>
                           ) : (
                               <span className="flex items-center gap-1">
                                   <Building2 className="w-3 h-3" />
                                   {organization.name}
                               </span>
                           )}
                           <span className="text-slate-300">/</span>
                       </div>
                  )}
                  
                  <h1 className="text-sm md:text-base font-bold text-neutral-dark flex items-center gap-2">
                     {/* VillageClaq <span className="text-gray-300">|</span> */} 
                     {currentGroup?.name}
                     {currentGroup?.group_level === 'hq' && (
                         <span className="text-[10px] bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded border border-purple-200 uppercase font-bold tracking-wider">HQ</span>
                     )}
                     {currentGroup?.group_level === 'branch' && (
                         <span className="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100 uppercase font-bold tracking-wider">Branch</span>
                     )}
                  </h1>
               </div>
             ) : (
               <div className="font-bold text-neutral-dark">VillageClaq</div>
             )}
          </div>

          {/* Right: Actions & User Menu */}
          <div className="flex items-center gap-2 md:gap-4">
            
            {/* Offline Indicator */}
            {!isOnline && (
                <div className="flex items-center gap-2 px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold animate-pulse">
                  <WifiOff className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Offline</span>
                </div>
            )}

            {/* Group Selector */}
            {groups?.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="hidden sm:flex items-center gap-2 text-gray-600 hover:text-primary hover:bg-primary-soft/50">
                    <Building2 className="w-4 h-4" />
                    <span className="max-w-[100px] truncate">{currentGroup?.name || "Select Group"}</span>
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>Switch Group</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {groups?.filter(g => g?.id).map(g => (
                   <DropdownMenuItem key={g.id} onClick={() => handleGroupSwitch(g.id)} className="flex items-center justify-between cursor-pointer">
                      <span>{g?.name}</span>
                      {g?.id === groupId && <div className="w-2 h-2 rounded-full bg-primary" />}
                   </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  {currentMembership?.is_enterprise_admin ? (
                     <>
                       <DropdownMenuItem onClick={() => navigate('/EnterpriseDashboard')}>
                         <Globe className="mr-2 h-4 w-4" /> Enterprise Overview
                       </DropdownMenuItem>
                       <DropdownMenuItem onClick={() => navigate('/CreateGroup')}>
                         <Plus className="mr-2 h-4 w-4" /> Create Standalone Group
                       </DropdownMenuItem>
                     </>
                  ) : (
                       <DropdownMenuItem onClick={() => navigate('/CreateGroup')}>
                         <Plus className="mr-2 h-4 w-4" /> Create New Group
                       </DropdownMenuItem>
                  )}
                  </DropdownMenuContent>
                  </DropdownMenu>
            )}

            <NotificationBell />

            {/* User Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-9 w-9 border border-gray-200">
                    <AvatarImage src={user?.avatar_url} alt={user?.full_name} />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold">
                      {user?.full_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user?.full_name}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/Profile')}>
                  <UserIcon className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/Settings')}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

        </header>

        <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full animate-in fade-in duration-300">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarItem({ icon: Icon, label, to, active }) {
  return (
    <Link to={to}>
      <div className={`
        flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group mb-1 relative
        ${active 
          ? 'bg-primary text-white font-medium shadow-md shadow-primary/20' 
          : 'text-slate-400 hover:bg-white/5 hover:text-white'}
      `}>
        {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-white/30 rounded-r-full" />}
        <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500 group-hover:text-white'}`} />
        <span className="text-sm">{label}</span>
      </div>
    </Link>
  );
}
