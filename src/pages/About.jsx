import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import SEO from '@/components/utils/SEO';
import { Button } from "@/components/ui/button";
import { Users, Shield, Globe, HeartHandshake, Wallet, LayoutDashboard, Banknote, Briefcase, GraduationCap, CheckCircle2, ArrowLeft } from "lucide-react";

export default function About() {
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
        title="About Us" 
        description="Learn about VillageClaq's mission to empower community groups with transparent records and efficient management tools."
      />
      
      <div className="container mx-auto px-4 pt-6 pb-2">
        <Link to="/">
          <Button variant="ghost" className="pl-0 text-slate-500 hover:text-primary hover:bg-transparent">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
          </Button>
        </Link>
      </div>

      {/* Hero Section */}
      <section className="relative py-20 lg:py-28 overflow-hidden bg-gradient-to-br from-[#E6F5F2] via-[#F5F7FB] to-[#fff]">
        <div className="container relative z-10 mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left Column */}
            <div className="text-center lg:text-left order-1">
              <h1 className="text-4xl lg:text-[56px] font-bold tracking-tight text-neutral-dark mb-6 leading-tight">
                Built for the way real communities run
              </h1>
              <p className="text-lg lg:text-xl text-slate-600 mb-8 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                VillageClaq is a simple platform that helps community groups, savings circles and associations keep clear records of members, contributions, meetings and relief support — whether people are paying by Mobile Money in Africa or Zelle and Cash App in the US.
              </p>
              <Button 
                size="lg" 
                onClick={handleStart} 
                className="bg-primary hover:bg-teal-800 text-white h-12 px-8 text-base rounded-full shadow-lg shadow-primary/20 hover:shadow-xl transition-all w-full sm:w-auto font-semibold"
              >
                Create Your Group
              </Button>
            </div>

            {/* Right Column: Visuals */}
            <div className="relative order-2 mx-auto w-full max-w-[400px] flex flex-col gap-4">
               <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 flex items-center gap-4 transform -rotate-2">
                   <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600"><Users className="w-5 h-5"/></div>
                   <div>
                       <div className="font-bold text-neutral-dark">Members</div>
                       <div className="text-xs text-slate-500">Track roles & families</div>
                   </div>
               </div>
               <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 flex items-center gap-4 transform translate-x-4">
                   <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600"><Wallet className="w-5 h-5"/></div>
                   <div>
                       <div className="font-bold text-neutral-dark">Contributions</div>
                       <div className="text-xs text-slate-500">Record every payment</div>
                   </div>
               </div>
               <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 flex items-center gap-4 transform rotate-2">
                   <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600"><HeartHandshake className="w-5 h-5"/></div>
                   <div>
                       <div className="font-bold text-neutral-dark">Relief</div>
                       <div className="text-xs text-slate-500">Support in times of need</div>
                   </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why VillageClaq exists */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
            <div className="grid md:grid-cols-2 gap-12 items-center">
                <div>
                    <h2 className="text-3xl font-bold text-neutral-dark mb-4">Why VillageClaq exists</h2>
                    <p className="text-lg text-slate-600">
                        For most community groups, the "system" is a mix of notebooks, spreadsheets and WhatsApp chats. It works… until it doesn’t.
                    </p>
                </div>
                <div>
                    <ul className="space-y-4 mb-6">
                        {[
                            "No one is fully sure who has paid and who is behind.",
                            "Meeting attendance is scattered across paper sheets.",
                            "When someone needs help, there’s confusion about who is eligible and how much should be paid.",
                            "Leaders carry all the information in their heads and personal phones."
                        ].map((item, i) => (
                            <li key={i} className="flex items-start gap-3 text-slate-600">
                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                {item}
                            </li>
                        ))}
                    </ul>
                    <p className="text-lg font-medium text-primary border-l-4 border-primary pl-4">
                        VillageClaq gives these groups a single, organized home for their records.
                    </p>
                </div>
            </div>
        </div>
      </section>

      {/* What VillageClaq does */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-neutral-dark mb-3">What VillageClaq does</h2>
                <p className="text-lg text-slate-500">Four core pieces of group life brought into one platform.</p>
            </div>
            
            <div className="grid md:grid-cols-2 gap-8 mb-12">
                <FeatureCard 
                    title="Membership management"
                    desc="Keep a clean list of members, roles and contact details. Track when people joined, their status and, if needed, their family members."
                />
                <FeatureCard 
                    title="Contributions & savings"
                    desc="Set up membership dues and custom contributions. Record payments year after year and see who is fully paid, partially paid or lapsed."
                />
                <FeatureCard 
                    title="Meetings & attendance"
                    desc="Plan meetings and events, record attendance and store minutes so decisions don’t get lost."
                />
                <FeatureCard 
                    title="Relief & support plans"
                    desc="Define your own rules for support — death benefits, medical help or emergency funds — with flexible contributions and waiting periods."
                />
            </div>
            <p className="text-center text-sm text-slate-500 max-w-2xl mx-auto">
                Payments can be tracked alongside the rails your group already uses: Mobile Money, Zelle, Cash App, bank transfer and cash.
            </p>
        </div>
      </section>

      {/* Who VillageClaq is for */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-neutral-dark mb-3">Who VillageClaq is for</h2>
                <p className="text-lg text-slate-500">Whether you meet in a village hall, a city church or a WhatsApp group, VillageClaq keeps your records in one place.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
                <AudienceTile title="Community and village associations" desc="Track members, meetings and decisions in one shared record." />
                <AudienceTile title="Savings circles & rotating funds" desc="Works for local savings groups, njangi, ROSCAs, susus and more." />
                <AudienceTile title="Church groups & fellowships" desc="Plan meetings, track attendance and coordinate support when someone is in need." />
                <AudienceTile title="Alumni & professional networks" desc="Keep dues, events and support schemes organized across chapters." />
                <AudienceTile title="Employee welfare groups" desc="Manage welfare contributions and payouts transparently." />
                <AudienceTile title="Diaspora branches & federations" desc="Connect HQ and branches in different cities or countries." />
            </div>
        </div>
      </section>

      {/* How we think about communities */}
      <section className="py-20 bg-slate-50">
        <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-neutral-dark mb-3">How we think about communities</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-8 text-center">
                <ValueCard title="Trust comes from clear records" desc="Members should be able to see how much they’ve paid and how relief money is used." />
                <ValueCard title="Technology should respect tradition" desc="VillageClaq doesn’t replace your culture; it organizes it." />
                <ValueCard title="Leaders shouldn’t drown in admin" desc="The platform handles tracking so leaders can focus on people." />
            </div>
        </div>
      </section>

      {/* What's next + CTA */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4 max-w-4xl text-center">
            <h2 className="text-3xl font-bold text-neutral-dark mb-6">What’s next for VillageClaq</h2>
            <p className="text-lg text-slate-600 mb-16 leading-relaxed">
                We’re building VillageClaq with global communities in mind: enterprise features for HQs with branches, better offline support for leaders, and deeper analytics so groups can plan ahead instead of reacting.
            </p>
            
            <div className="bg-primary/5 rounded-3xl p-12 border border-primary/10">
                <h3 className="text-2xl font-bold text-neutral-dark mb-8">Ready to give your group clear, trusted records?</h3>
                <Button 
                    size="lg" 
                    onClick={handleStart} 
                    className="bg-primary hover:bg-teal-800 text-white h-14 px-10 text-lg rounded-full shadow-xl shadow-primary/20"
                >
                    Create Your Group
                </Button>
            </div>
        </div>
      </section>

      {/* Footer (Reused from Landing) */}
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

function FeatureCard({ title, desc }) {
    return (
        <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <h3 className="text-xl font-bold text-neutral-dark mb-3">{title}</h3>
            <p className="text-slate-600 leading-relaxed">{desc}</p>
        </div>
    );
}

function AudienceTile({ title, desc }) {
    return (
        <div className="p-6 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-primary/20 hover:shadow-lg transition-all">
            <h3 className="font-bold text-neutral-dark mb-2">{title}</h3>
            <p className="text-sm text-slate-600">{desc}</p>
        </div>
    );
}

function ValueCard({ title, desc }) {
    return (
        <div className="p-6">
            <h3 className="text-xl font-bold text-neutral-dark mb-3">{title}</h3>
            <p className="text-slate-600">{desc}</p>
        </div>
    );
}