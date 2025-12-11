import Layout from "./Layout.jsx";

import Landing from "./Landing";

import CreateGroup from "./CreateGroup";

import Dashboard from "./Dashboard";

import Invite from "./Invite";

import Profile from "./Profile";

import SelectGroup from "./SelectGroup";

import AdminDashboard from "./AdminDashboard";

import AdminGroups from "./AdminGroups";

import AdminGroupDetail from "./AdminGroupDetail";

import AdminPlans from "./AdminPlans";

import AdminReports from "./AdminReports";

import AdminUsers from "./AdminUsers";

import Members from "./Members";

import MemberDetail from "./MemberDetail";

import EventDetail from "./EventDetail";

import GroupSettings from "./GroupSettings";

import Contributions from "./Contributions";

import ReliefPlans from "./ReliefPlans";

import ReliefPlanDetail from "./ReliefPlanDetail";

import MyRelief from "./MyRelief";

import Notifications from "./Notifications";

import MyContributions from "./MyContributions";

import MyFamily from "./MyFamily";

import MyEvents from "./MyEvents";

import Reports from "./Reports";

import Events from "./Events";

import EnterpriseDashboard from "./EnterpriseDashboard";

import AdminVouchers from "./AdminVouchers";

import GroupBilling from "./GroupBilling";

import FinancialHealth from "./FinancialHealth";

import AttendanceAnalytics from "./AttendanceAnalytics";

import JoinReliefPlan from "./JoinReliefPlan";

import About from "./About";

import Features from "./Features";

import Contact from "./Contact";

import FAQ from "./FAQ";

import Pricing from "./Pricing";

import Communication from "./Communication";

import Roles from "./Roles";

import Settings from "./Settings";

import Onboarding from "./Onboarding";

import Analytics from "./Analytics";

import Terms from "./Terms";

import { BrowserRouter as Router, Route, Routes, useLocation } from 'react-router-dom';

const PAGES = {
    
    Landing: Landing,
    
    CreateGroup: CreateGroup,
    
    Dashboard: Dashboard,
    
    Invite: Invite,
    
    Profile: Profile,
    
    SelectGroup: SelectGroup,
    
    AdminDashboard: AdminDashboard,
    
    AdminGroups: AdminGroups,
    
    AdminGroupDetail: AdminGroupDetail,
    
    AdminPlans: AdminPlans,
    
    AdminReports: AdminReports,
    
    AdminUsers: AdminUsers,
    
    Members: Members,
    
    MemberDetail: MemberDetail,
    
    EventDetail: EventDetail,
    
    GroupSettings: GroupSettings,
    
    Contributions: Contributions,
    
    ReliefPlans: ReliefPlans,
    
    ReliefPlanDetail: ReliefPlanDetail,
    
    MyRelief: MyRelief,
    
    Notifications: Notifications,
    
    MyContributions: MyContributions,
    
    MyFamily: MyFamily,
    
    MyEvents: MyEvents,
    
    Reports: Reports,
    
    Events: Events,
    
    EnterpriseDashboard: EnterpriseDashboard,
    
    AdminVouchers: AdminVouchers,
    
    GroupBilling: GroupBilling,
    
    FinancialHealth: FinancialHealth,
    
    AttendanceAnalytics: AttendanceAnalytics,
    
    JoinReliefPlan: JoinReliefPlan,
    
    About: About,
    
    Features: Features,
    
    Contact: Contact,
    
    FAQ: FAQ,
    
    Pricing: Pricing,
    
    Communication: Communication,
    
    Roles: Roles,
    
    Settings: Settings,
    
    Onboarding: Onboarding,
    
    Analytics: Analytics,
    
    Terms: Terms,
    
}

function _getCurrentPage(url) {
    if (url.endsWith('/')) {
        url = url.slice(0, -1);
    }
    let urlLastPart = url.split('/').pop();
    if (urlLastPart.includes('?')) {
        urlLastPart = urlLastPart.split('?')[0];
    }

    const pageName = Object.keys(PAGES).find(page => page.toLowerCase() === urlLastPart.toLowerCase());
    return pageName || Object.keys(PAGES)[0];
}

// Create a wrapper component that uses useLocation inside the Router context
function PagesContent() {
    const location = useLocation();
    const currentPage = _getCurrentPage(location.pathname);
    
    return (
        <Layout currentPageName={currentPage}>
            <Routes>            
                
                    <Route path="/" element={<Landing />} />
                
                
                <Route path="/Landing" element={<Landing />} />
                
                <Route path="/CreateGroup" element={<CreateGroup />} />
                
                <Route path="/Dashboard" element={<Dashboard />} />
                
                <Route path="/Invite" element={<Invite />} />
                
                <Route path="/Profile" element={<Profile />} />
                
                <Route path="/SelectGroup" element={<SelectGroup />} />
                
                <Route path="/AdminDashboard" element={<AdminDashboard />} />
                
                <Route path="/AdminGroups" element={<AdminGroups />} />
                
                <Route path="/AdminGroupDetail" element={<AdminGroupDetail />} />
                
                <Route path="/AdminPlans" element={<AdminPlans />} />
                
                <Route path="/AdminReports" element={<AdminReports />} />
                
                <Route path="/AdminUsers" element={<AdminUsers />} />
                
                <Route path="/Members" element={<Members />} />
                
                <Route path="/MemberDetail" element={<MemberDetail />} />
                
                <Route path="/EventDetail" element={<EventDetail />} />
                
                <Route path="/GroupSettings" element={<GroupSettings />} />
                
                <Route path="/Contributions" element={<Contributions />} />
                
                <Route path="/ReliefPlans" element={<ReliefPlans />} />
                
                <Route path="/ReliefPlanDetail" element={<ReliefPlanDetail />} />
                
                <Route path="/MyRelief" element={<MyRelief />} />
                
                <Route path="/Notifications" element={<Notifications />} />
                
                <Route path="/MyContributions" element={<MyContributions />} />
                
                <Route path="/MyFamily" element={<MyFamily />} />
                
                <Route path="/MyEvents" element={<MyEvents />} />
                
                <Route path="/Reports" element={<Reports />} />
                
                <Route path="/Events" element={<Events />} />
                
                <Route path="/EnterpriseDashboard" element={<EnterpriseDashboard />} />
                
                <Route path="/AdminVouchers" element={<AdminVouchers />} />
                
                <Route path="/GroupBilling" element={<GroupBilling />} />
                
                <Route path="/FinancialHealth" element={<FinancialHealth />} />
                
                <Route path="/AttendanceAnalytics" element={<AttendanceAnalytics />} />
                
                <Route path="/JoinReliefPlan" element={<JoinReliefPlan />} />
                
                <Route path="/About" element={<About />} />
                
                <Route path="/Features" element={<Features />} />
                
                <Route path="/Contact" element={<Contact />} />
                
                <Route path="/FAQ" element={<FAQ />} />
                
                <Route path="/Pricing" element={<Pricing />} />
                
                <Route path="/Communication" element={<Communication />} />
                
                <Route path="/Roles" element={<Roles />} />
                
                <Route path="/Settings" element={<Settings />} />
                
                <Route path="/Onboarding" element={<Onboarding />} />
                
                <Route path="/Analytics" element={<Analytics />} />
                
                <Route path="/Terms" element={<Terms />} />
                
            </Routes>
        </Layout>
    );
}

export default function Pages() {
    return (
        <Router>
            <PagesContent />
        </Router>
    );
}