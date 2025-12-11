import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import SEO from '@/components/utils/SEO';
import { Button } from "@/components/ui/button";
import { 
    ArrowLeft,
    Users, 
    Wallet, 
    HeartHandshake, 
    Calendar as CalendarIcon, 
    BarChart3, 
    CreditCard, 
    Smartphone, 
    Landmark, 
    Banknote, 
    MousePointerClick, 
    FileSpreadsheet, 
    Video, 
    Globe, 
    CheckCircle2, 
    MessageSquare, 
    BookOpen, 
    LifeBuoy,
    Bell,
    Shield,
    WifiOff
} from "lucide-react";

export default function Features() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const handleStart = async () => {
    const isAuth = await base44.auth.isAuthenticated();
    if (isAuth) {
      window.location.href = '/Dashboard';
    } else {
      await base44.auth.redirectToLogin('/Dashboard');
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans text-slate-600">
      <SEO 
        title="Features" 
        description="Explore VillageClaq's powerful features for membership management, contribution tracking, relief plans, and more."
      />
      
      {/* Hero Section */}
      <section className="relative py-20 lg:py-28 overflow-hidden bg-gradient-to-br from-[#E6F5F2] via-[#F5F7FB] to-[#fff]">
        <div className="container relative z-10 mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left Column */}
            <div className="text-center lg:text-left order-1">
              <Link to="/">
                  <Button variant="ghost" className="mb-4 pl-0 hover:bg-transparent hover:text-primary text-slate-500">
                      <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
                  </Button>
              </Link>
              <h1 className="text-4xl lg:text-[56px] font-bold tracking-tight text-neutral-dark mb-6 leading-tight">
                Features built for real community groups
              </h1>
              <p className="text-lg lg:text-xl text-slate-600 mb-8 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                VillageClaq gives you the modules you need to manage members, contributions, meetings and relief support, plus onboarding help when you need it.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Button 
                    size="lg" 
                    onClick={handleStart} 
                    className="bg-primary hover:bg-teal-800 text-white h-12 px-8 text-base rounded-full shadow-lg shadow-primary/20 hover:shadow-xl transition-all w-full sm:w-auto font-semibold"
                >
                    Create Your Group
                </Button>
                <Link to="/Pricing" className="text-primary font-medium hover:underline text-base">View Pricing</Link>
              </div>
            </div>

            {/* Right Column: Visuals */}
            <div className="relative order-2 mx-auto w-full max-w-[300px] hidden lg:flex flex-col gap-4">
               <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 flex items-center gap-4 transform -rotate-1">
                   <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600"><Users className="w-5 h-5"/></div>
                   <div>
                       <div className="font-bold text-neutral-dark">Members</div>
                   </div>
               </div>
               <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 flex items-center gap-4 transform translate-x-4">
                   <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600"><Wallet className="w-5 h-5"/></div>
                   <div>
                       <div className="font-bold text-neutral-dark">Contributions</div>
                   </div>
               </div>
               <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 flex items-center gap-4 transform rotate-1">
                   <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600"><HeartHandshake className="w-5 h-5"/></div>
                   <div>
                       <div className="font-bold text-neutral-dark">Relief Plans</div>
                   </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Modules */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-neutral-dark mb-3">Core modules included for every group</h2>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 justify-center">
                <FeatureCard 
                    icon={Users}
                    title="Membership & Attendance"
                    desc="Effortless Member Management: Easily add members, assign roles, and track attendance for every meeting."
                    color="bg-blue-100 text-blue-600"
                />
                <FeatureCard 
                    icon={Wallet}
                    title="Contribution & Finance Tracking"
                    desc="Annual Fees & Custom Contributions: Set membership fees, create event-specific dues, and track payments year-round."
                    color="bg-emerald-100 text-emerald-600"
                />
                <FeatureCard 
                    icon={HeartHandshake}
                    title="Relief Plan Management"
                    desc="Tailored Relief Plans: Define contribution frequency, waiting periods, and eligibility rules. Track enrolments, claims and payouts."
                    color="bg-purple-100 text-purple-600"
                />
                <FeatureCard 
                    icon={Bell}
                    title="Smart Notifications & Engagement"
                    desc="Reminders & Alerts: Automated notifications for membership dues, event schedules, and announcements."
                    color="bg-pink-100 text-pink-600"
                />
                <FeatureCard 
                    icon={Shield}
                    title="Administrative Controls"
                    desc="Role-Based Access: Define roles like President, Treasurer, and Secretary, each with specific permissions."
                    color="bg-indigo-100 text-indigo-600"
                />
                <FeatureCard 
                    icon={WifiOff}
                    title="Offline Mobile App Support"
                    desc="Rural Connectivity: Collect attendance, add new members, and record contributions even without internet"
                    color="bg-cyan-100 text-cyan-600"
                />
            </div>
        </div>
      </section>

      {/* Payment Tracking */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4 max-w-5xl">
            <div className="text-center mb-12">
                <h2 className="text-3xl font-bold text-neutral-dark mb-4">Track payments across the channels you already use</h2>
                <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                    VillageClaq doesn’t force you onto a single payment provider. It helps you record what was paid, when and how.
                </p>
            </div>
            
            <div className="grid sm:grid-cols-3 lg:grid-cols-5 gap-6 mb-8">
                <PaymentChannel icon={CreditCard} label="Card payments" sub="Online gateways" />
                <PaymentChannel icon={Smartphone} label="Mobile Money" sub="Africa & more" />
                <PaymentChannel icon={Banknote} label="Zelle & Cash App" sub="US Groups" />
                <PaymentChannel icon={Landmark} label="Bank transfers" sub="Standard wires" />
                <PaymentChannel icon={Wallet} label="Cash payments" sub="In-person" />
            </div>
            
            <p className="text-center text-sm text-slate-500 italic">
                Each payment is tied to a member or participant, a contribution type and a period, so year-to-year history stays intact.
            </p>
        </div>
      </section>

      {/* Onboarding */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-neutral-dark mb-3">Getting your group onto VillageClaq</h2>
                <p className="text-lg text-slate-600">You can start small or bring your full history into the platform.</p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
                <FeatureCard 
                    icon={MousePointerClick}
                    title="Self-serve setup"
                    desc="Create a group, add members, define contributions and relief plans, and start recording payments in minutes."
                    color="bg-teal-100 text-teal-600"
                />
                <FeatureCard 
                    icon={FileSpreadsheet}
                    title="Assisted import"
                    desc="For larger groups, we help you import member lists, past contributions and existing relief rules so you don’t lose history."
                    color="bg-indigo-100 text-indigo-600"
                />
                <FeatureCard 
                    icon={Video}
                    title="Training for leaders"
                    desc="Short remote sessions to walk presidents, treasurers and secretaries through daily tasks: collecting payments, tracking lapses and running reports."
                    color="bg-pink-100 text-pink-600"
                />
            </div>
        </div>
      </section>

      {/* Enterprise */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="container mx-auto px-4 max-w-5xl">
            <div className="flex flex-col md:flex-row items-center gap-12">
                <div className="flex-1">
                    <div className="inline-block p-3 rounded-2xl bg-white/10 mb-6">
                        <Globe className="w-8 h-8 text-blue-300" />
                    </div>
                    <h2 className="text-3xl font-bold mb-4">Enterprise for HQs with branches</h2>
                    <p className="text-lg text-slate-300 mb-6">
                        For organizations with a headquarters and branches across cities or countries, VillageClaq offers structure and reporting that keep everyone aligned.
                    </p>
                    <ul className="space-y-3 mb-6">
                        {[
                            "HQ + branch structure under one umbrella",
                            "Shared or separate contribution and relief rules per branch",
                            "Central reporting across all branches",
                            "Support with initial setup and configuration"
                        ].map((item, i) => (
                            <li key={i} className="flex items-start gap-3 text-slate-300">
                                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                                {item}
                            </li>
                        ))}
                    </ul>
                    <p className="text-sm text-slate-400 italic">
                        Enterprise groups decide what HQ can see and how much autonomy each branch has.
                    </p>
                </div>
                <div className="flex-1 w-full max-w-md">
                     {/* Abstract Visual for Enterprise */}
                     <div className="bg-white/5 border border-white/10 rounded-2xl p-8 relative">
                         <div className="absolute top-0 right-0 p-4">
                             <div className="flex gap-1">
                                 <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                 <div className="w-2 h-2 rounded-full bg-yellow-400"></div>
                                 <div className="w-2 h-2 rounded-full bg-green-400"></div>
                             </div>
                         </div>
                         <div className="flex flex-col items-center gap-6 mt-4">
                             <div className="w-16 h-16 rounded-xl bg-blue-500/20 flex items-center justify-center border border-blue-500/30">
                                 <Globe className="w-8 h-8 text-blue-300" />
                             </div>
                             <div className="w-px h-8 bg-white/20"></div>
                             <div className="grid grid-cols-3 gap-4 w-full">
                                 {[1,2,3].map(i => (
                                     <div key={i} className="bg-white/10 rounded-lg p-3 text-center">
                                         <div className="w-8 h-8 mx-auto rounded-full bg-white/10 mb-2"></div>
                                         <div className="h-2 w-12 bg-white/20 mx-auto rounded"></div>
                                     </div>
                                 ))}
                             </div>
                         </div>
                     </div>
                </div>
            </div>
        </div>
      </section>

      {/* Ongoing Support */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-neutral-dark mb-3">Support you can rely on</h2>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
                <SupportCard 
                    icon={LifeBuoy}
                    title="Product support"
                    desc="Email support for questions about features, billing and access."
                />
                <SupportCard 
                    icon={BookOpen}
                    title="Help materials"
                    desc="Guides and walkthroughs to help new leaders understand their dashboards and reports."
                />
                <SupportCard 
                    icon={MessageSquare}
                    title="Feedback loop"
                    desc="A clear way to share feedback so the platform keeps improving with real group needs."
                />
            </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-4.0.3&auto=format&fit=crop&w=2000&q=80')] opacity-10 bg-cover bg-center mix-blend-overlay"></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-8">Ready to organize your group in one place?</h2>
          <p className="text-emerald-50 mb-10 max-w-2xl mx-auto text-xl font-medium">
            Set up your first group, invite a few members and start tracking contributions and meetings with real data.
          </p>
          <div className="flex flex-col sm:flex-row justify-center items-center gap-6">
            <Button 
                size="lg" 
                onClick={handleStart} 
                className="bg-white text-primary hover:bg-slate-100 h-16 px-12 text-lg font-bold rounded-xl shadow-2xl"
            >
                Create Your Group
            </Button>
            <Link to="/Pricing" className="text-white/90 hover:text-white font-medium underline underline-offset-4">View Pricing</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <Link to="/" className="flex items-center gap-2 mb-4 hover:opacity-80 transition-opacity">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm opacity-50"></div>
                </div>
                <span className="text-xl font-bold text-neutral-dark">VillageClaq</span>
              </Link>
              <div className="text-slate-500 text-sm mb-6 space-y-4">
                <p>Empowering communities through transparent and efficient group management.</p>
                <div>
                    <p className="font-semibold text-neutral-dark">Need help? Have questions?</p>
                    <p>Speak with a VillageClaq support specialist today..</p>
                </div>
                <div className="flex flex-col gap-1">
                    <p>Call: <a href="tel:+237677776214" className="hover:text-primary transition-colors">(+237) 677 776 214</a></p>
                    <p>Email: <a href="mailto:info@villageclaq.com" className="hover:text-primary transition-colors">info@villageclaq.com</a></p>
                </div>
              </div>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Product</h4>
               <ul className="space-y-2 text-sm text-slate-500">
                 <li><Link to="/Features" className="hover:text-primary">Features</Link></li>
                 <li><Link to="/Pricing" className="hover:text-primary">Pricing</Link></li>
                 <li><Link to="/FAQ" className="hover:text-primary">FAQ</Link></li>
               </ul>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Company</h4>
               <ul className="space-y-2 text-sm text-slate-500">
                 <li><Link to="/About" className="hover:text-primary">About Us</Link></li>
                 <li><a href="#" className="hover:text-primary">Careers</a></li>
                 <li><a href="#" className="hover:text-primary">Contact</a></li>
               </ul>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Legal</h4>
               <ul className="space-y-2 text-sm text-slate-500">
                 <li><a href="#" className="hover:text-primary">Privacy Policy</a></li>
                 <li><a href="#" className="hover:text-primary">Terms of Service</a></li>
               </ul>
            </div>
          </div>
          <div className="border-t border-slate-100 pt-8 text-center text-slate-400 text-sm">
            <p>&copy; {new Date().getFullYear()} VillageClaq. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, color }) {
    return (
      <div className="flex flex-col p-8 rounded-2xl bg-white border border-slate-100 shadow-card hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
        <div className={`w-14 h-14 ${color} rounded-full flex items-center justify-center mb-6`}>
          <Icon className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold text-neutral-dark mb-3">{title}</h3>
        <p className="text-slate-500 leading-relaxed">{desc}</p>
      </div>
    );
}

function PaymentChannel({ icon: Icon, label, sub }) {
    return (
        <div className="flex flex-col items-center justify-center p-6 bg-white border border-slate-100 rounded-xl hover:border-primary/30 transition-colors text-center">
            <Icon className="w-8 h-8 text-slate-400 mb-3" />
            <div className="font-bold text-neutral-dark text-sm">{label}</div>
            <div className="text-xs text-slate-400">{sub}</div>
        </div>
    );
}

function SupportCard({ icon: Icon, title, desc }) {
    return (
        <div className="flex gap-4 p-6 rounded-xl bg-slate-50 border border-slate-100">
            <div className="shrink-0">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm text-primary">
                    <Icon className="w-6 h-6" />
                </div>
            </div>
            <div>
                <h3 className="font-bold text-neutral-dark mb-2">{title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{desc}</p>
            </div>
        </div>
    );
}