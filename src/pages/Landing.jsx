import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Users, Shield, Globe, CheckCircle2, UserPlus, Settings, HeartHandshake, Wallet, TrendingUp, Play, LayoutDashboard, Banknote, Briefcase, GraduationCap, Building2, Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import { Link } from 'react-router-dom';
import SEO from '@/components/utils/SEO';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from "@/components/utils/i18n";
import { formatCurrency } from '@/components/utils/currencyUtils';

export default function Landing() {
  const { t, language } = useTranslation();
  
  // Fetch exchange rates for pricing approximation
  const { data: exchangeRates } = useQuery({
      queryKey: ['public-exchange-rates'],
      queryFn: async () => {
        try {
          return await base44.entities.ExchangeRate.list();
        } catch (error) {
          console.warn('Failed to fetch exchange rates:', error);
          return [];
        }
      },
  });

  // Detect user currency (mock or real)
  const [userCurrency, setUserCurrency] = useState('USD');
  useEffect(() => {
     // Simple detection logic or default based on language/locale?
     // For now, let's map FR language to EUR, otherwise USD, just for demo if no geo-ip
     if (language === 'fr') setUserCurrency('EUR');
     else setUserCurrency('USD');
  }, [language]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [heroIndex, setHeroIndex] = useState(0);
  const [bgImageIndex, setBgImageIndex] = useState(0);

  const heroImages = [
    'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=1200&h=800&fit=crop',
    'https://images.unsplash.com/photo-1517486808906-6ca8b3f04846?w=1200&h=800&fit=crop'
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % 2);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const bgInterval = setInterval(() => {
      setBgImageIndex((prev) => (prev + 1) % heroImages.length);
    }, 6000);
    return () => clearInterval(bgInterval);
  }, []);

  const heroContent = [
    {
      title: t("hero.title1"),
      subtitle: t("hero.subtitle1")
    },
    {
      title: t("hero.title2"),
      subtitle: t("hero.subtitle2")
    }
  ];

  const { data: dbPlans } = useQuery({
    queryKey: ['public-plans'],
    queryFn: async () => {
      try {
        return await base44.entities.SubscriptionPlan.list();
      } catch (error) {
        console.warn('Failed to fetch subscription plans:', error);
        return [];
      }
    },
  });

  const basePricingPlans = [
    {
      id: 'free',
      name: 'Free Starter',
      price: 'Free',
      period: '',
      desc: 'For families or very small groups starting out.',
      features: ['Up to 10 members'],
      buttonText: 'Choose Free Starter',
      popular: false,
      isEnterprise: false,
      members: 'Up to 10 Members'
    },
    {
      id: 'standard',
      name: 'Standard Community',
      price: '$10',
      period: '/mo',
      desc: 'For active community groups and savings circles.',
      features: ['Up to 100 members', 'Relief Plans', 'Multi-channel Notifications'],
      buttonText: 'Choose Standard Community',
      popular: true,
      isEnterprise: false,
      members: 'Up to 100 Members'
    },
    {
      id: 'premium',
      name: 'Premium Village',
      price: '$25',
      period: '/mo',
      desc: 'For large associations and multi-chapter organizations.',
      features: ['Up to 500 members', 'Relief Plans', 'Multi-channel Notifications', 'Offline Support'],
      buttonText: 'Choose Premium Village',
      popular: false,
      isEnterprise: false,
      members: 'Up to 500 Members'
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: 'Custom pricing',
      period: '',
      desc: 'For organizations with HQ and branches across regions or countries.',
      features: ['Up to 10000 members', 'Relief Plans', 'Multi-channel Notifications', 'Offline Support', 'HQ + branch structure', 'Shared contribution rules', 'Enterprise reporting', 'Priority support'],
      buttonText: 'Contact Sales',
      popular: false,
      isEnterprise: true,
      members: 'HQ + Branches'
    }
  ];

  const pricingPlans = basePricingPlans.map(plan => {
    const dbPlan = Array.isArray(dbPlans) ? dbPlans.find(p => p.code === plan.id.toUpperCase()) : null;
    
    // Defaults map
    const defaults = {
        free: {
            retention: "Records kept for 3 years",
            backup: "Weekly backups",
            export: "Manual CSV export",
            support: "Email support (community level)",
            audit: "Basic activity history",
            branch: "Single group",
            roles: "Basic roles (Admin + Member)",
            notif: "Email & in-app notifications"
        },
        standard: {
            retention: "Records kept for 5 years",
            backup: "Daily backups",
            export: "CSV & PDF export",
            support: "Email support (48h response)",
            audit: "Activity log (6 months)",
            branch: "Single group",
            roles: "Configurable positions & permissions",
            notif: "Email & in-app notifications"
        },
        premium: {
            retention: "Records kept for 7 years",
            backup: "Daily backups with enhanced retention",
            export: "Advanced export & scheduled reports",
            support: "Priority support (24h response)",
            audit: "Activity log (12 months)",
            branch: "HQ + up to 3 branches",
            roles: "Advanced positions, approvals & permissions",
            notif: "Email, in-app & multi-channel notifications"
        },
        enterprise: {
            retention: "Custom record retention policy",
            backup: "Enterprise-grade backups & disaster recovery",
            export: "Full export, scheduled reports & API access",
            support: "Custom SLA & dedicated success contact",
            audit: "Advanced audit logs",
            branch: "HQ + branches across regions or countries",
            roles: "Enterprise roles, approvals & branch-level permissions",
            notif: "Multi-channel notifications, tuned per branch"
        }
    };

    const def = defaults[plan.id] || {};

    const retentionLabel = dbPlan?.record_retention_label || def.retention;
    const backupLabel = dbPlan?.backup_label || def.backup;
    const exportLabel = dbPlan?.export_label || def.export;
    const supportLabel = dbPlan?.support_label || def.support;
    const auditLabel = dbPlan?.audit_log_label || def.audit;
    const branchLabel = dbPlan?.branch_limit_label || def.branch;
    const rolesLabel = dbPlan?.roles_permissions_label || def.roles;
    const notifLabel = dbPlan?.notification_label || def.notif;

    // Filter out existing features that are now covered by new detailed labels to avoid duplication if they were hardcoded
    // The basePricingPlans has some hardcoded features like "Multi-channel Notifications" which might overlap with notifLabel.
    // However, the instructions say "Do not remove any existing features... Only add/edit bullets".
    // But then later "Email & in-app notifications" is listed in the example.
    // I will append the new detailed labels to the existing features list.
    
    const extraFeatures = [
        retentionLabel,
        backupLabel,
        exportLabel,
        supportLabel,
        branchLabel,
        rolesLabel,
        notifLabel, // This might duplicate "Multi-channel Notifications" in standard/premium if not careful, but instructions say add bullets.
        auditLabel
    ].filter(Boolean);

    return {
        ...plan,
        features: [...plan.features, ...extraFeatures]
    };
  });

  const handleStart = async () => {
    try {
      console.log('Handle start clicked');
      const isAuth = await base44.auth.isAuthenticated();
      console.log('Is authenticated:', isAuth);
      if (isAuth) {
        window.location.href = '/Dashboard';
      } else {
        await base44.auth.redirectToLogin('/Dashboard');
      }
    } catch (error) {
      console.error('Error in handleStart:', error);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans text-slate-600">
      <SEO 
        title="Community Group Management Software"
        description="The all-in-one platform for community associations, savings groups, and alumni networks to manage members, contributions, and relief plans."
        url="https://villageclaq.com"
      />
      {/* Hero Section */}
      <section className="relative py-20 lg:py-28 overflow-hidden bg-gradient-to-br from-[#E6F5F2] via-[#F5F7FB] to-[#fff]">
        {/* Background Image Carousel */}
        <div className="absolute inset-0 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={bgImageIndex}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2 }}
              className="absolute inset-0"
            >
              <div 
                className="w-full h-full bg-cover bg-center"
                style={{ 
                  backgroundImage: `url(${heroImages[bgImageIndex]})`,
                  filter: 'brightness(1.05) saturate(0.9)'
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-br from-white/70 via-[#F5F7FB]/65 to-white/70" />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="container relative z-10 mx-auto px-4">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            
            {/* Left Column: Text & CTAs */}
            <div className="text-center lg:text-left order-1">
              <span className="block text-xs font-bold tracking-widest text-slate-500 uppercase mb-4">
                FOR COMMUNITY GROUPS & SAVINGS CIRCLES
              </span>
              
              <div className="min-h-[240px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={heroIndex}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                  >
                    <h1 className="text-4xl lg:text-[56px] font-bold tracking-tight text-neutral-dark mb-6 leading-tight">
                      {heroContent[heroIndex].title}
                    </h1>
                    
                    <p className="text-lg lg:text-xl text-slate-600 mb-8 leading-relaxed max-w-2xl mx-auto lg:mx-0 font-normal">
                      {heroContent[heroIndex].subtitle}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>
              
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 mb-6">
                <Button 
                  size="lg" 
                  onClick={handleStart} 
                  className="bg-primary hover:bg-teal-800 text-white h-12 px-8 text-base rounded-full shadow-lg shadow-primary/20 hover:shadow-xl transition-all w-full sm:w-auto font-semibold"
                >
                  {t('hero.cta_primary')}
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                  className="h-12 px-8 text-base rounded-full border-primary/20 text-primary hover:bg-primary-soft w-full sm:w-auto font-medium"
                >
                  {t('hero.cta_secondary')}
                </Button>
              </div>

              <p className="text-xs text-slate-500 font-medium">
                {t('hero.footer')}
              </p>

              {/* Carousel Indicators */}
              <div className="flex gap-2 justify-center lg:justify-start mt-6">
                {heroImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setBgImageIndex(index)}
                    className={`h-1.5 rounded-full transition-all ${
                      index === bgImageIndex 
                        ? 'bg-primary w-8' 
                        : 'bg-slate-300 w-1.5 hover:bg-slate-400'
                    }`}
                    aria-label={`Go to image ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Right Column: Visuals (Stacked Cards) */}
            <div className="relative order-2 mx-auto w-full max-w-[500px] h-[450px] lg:h-[500px]">
               {/* Card 1: Group Overview (Back) */}
               <div className="absolute top-0 right-0 lg:right-4 w-[90%] bg-white rounded-2xl shadow-card p-5 transform translate-x-4 translate-y-4 lg:translate-x-8 lg:translate-y-8 opacity-60 scale-95 z-0 border border-slate-100/50">
                  <div className="flex items-center gap-3 mb-4 opacity-50">
                     <div className="w-8 h-8 rounded-lg bg-primary/20"></div>
                     <div className="h-4 w-24 bg-slate-200 rounded"></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                     <div className="h-20 bg-slate-50 rounded-xl"></div>
                     <div className="h-20 bg-slate-50 rounded-xl"></div>
                  </div>
               </div>

               {/* Card 2: Contributions (Middle) */}
               <div className="absolute top-12 right-6 lg:right-10 w-[90%] bg-white rounded-2xl shadow-card p-5 transform translate-x-2 translate-y-2 lg:translate-x-4 lg:translate-y-4 opacity-80 scale-98 z-10 border border-slate-100">
                  <div className="flex justify-between items-center mb-4">
                     <h4 className="font-bold text-neutral-dark text-sm">Contributions</h4>
                     <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-600 border-emerald-100">Live</Badge>
                  </div>
                  <div className="space-y-3">
                     {[1,2,3].map(i => (
                        <div key={i} className="flex justify-between items-center text-xs">
                           <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-slate-100"></div>
                              <span className="text-slate-600">Member {i}</span>
                           </div>
                           <span className="font-mono font-medium text-emerald-600">PAID</span>
                        </div>
                     ))}
                  </div>
               </div>

               {/* Card 3: Relief Payout (Front/Main) */}
               <div className="absolute top-28 right-12 lg:right-16 w-[90%] bg-white rounded-2xl shadow-xl border border-slate-100 p-6 z-20 transform -rotate-2 hover:rotate-0 transition-all duration-500">
                  <div className="flex items-center justify-between mb-6">
                     <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                           <LayoutDashboard className="w-5 h-5" />
                        </div>
                        <div>
                           <h3 className="font-bold text-neutral-dark text-sm">Group Overview</h3>
                           <p className="text-xs text-muted-foreground">Updated just now</p>
                        </div>
                     </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-6">
                     <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                        <p className="text-xs text-blue-600 font-semibold mb-1">Total Members</p>
                        <p className="text-2xl font-bold text-neutral-dark">154</p>
                     </div>
                     <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                        <p className="text-xs text-emerald-600 font-semibold mb-1">Attendance</p>
                        <p className="text-2xl font-bold text-neutral-dark">85%</p>
                     </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                     <div className="flex justify-between items-start mb-2">
                        <div>
                           <p className="text-xs font-semibold text-slate-500">Recent Relief Payout</p>
                           <p className="text-sm font-bold text-neutral-dark mt-1">Medical Assistance</p>
                        </div>
                        <span className="text-xs font-mono font-bold text-slate-400">12m ago</span>
                     </div>
                     <div className="flex items-center gap-2 mt-2">
                        <div className="h-6 w-6 rounded-full bg-slate-200" />
                        <span className="text-xs text-slate-600">Paid to <span className="font-semibold">Sarah M.</span></span>
                        <span className="ml-auto text-sm font-bold text-neutral-dark">$150.00</span>
                     </div>
                  </div>
               </div>
            </div>
            
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24 lg:py-32 bg-[#F8FAFC] border-b border-slate-100">
        <div className="container mx-auto px-4 max-w-6xl">
           <div className="text-center mb-20">
              <h2 className="text-3xl font-bold text-neutral-dark mb-3">{t('home.how_it_works')}</h2>
              <p className="text-lg text-slate-500 font-normal">{t('home.how_it_works_sub')}</p>
           </div>
           
           <div className="grid md:grid-cols-3 gap-8 mb-16">
               {/* Step 1 */}
               <div className="bg-slate-50 rounded-2xl p-8 border border-slate-100 hover:shadow-md transition-all duration-300">
                  <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mb-6 text-primary">
                      <LayoutDashboard className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">Step 1</span>
                  <h3 className="text-xl font-bold text-neutral-dark mb-3">{t('home.step1')}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    {t('home.step1_desc')}
                  </p>
               </div>

               {/* Step 2 */}
               <div className="bg-slate-50 rounded-2xl p-8 border border-slate-100 hover:shadow-md transition-all duration-300">
                  <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mb-6 text-emerald-600">
                      <UserPlus className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">Step 2</span>
                  <h3 className="text-xl font-bold text-neutral-dark mb-3">{t('home.step2')}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    {t('home.step2_desc')}
                  </p>
               </div>

               {/* Step 3 */}
               <div className="bg-slate-50 rounded-2xl p-8 border border-slate-100 hover:shadow-md transition-all duration-300">
                  <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center mb-6 text-purple-600">
                      <Banknote className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">Step 3</span>
                  <h3 className="text-xl font-bold text-neutral-dark mb-3">{t('home.step3')}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                    {t('home.step3_desc')}
                  </p>
               </div>
           </div>
           
           {/* Audience / Works For Section */}
           <div className="mt-20">
              <div className="text-center mb-10">
                 <h2 className="text-2xl font-bold text-neutral-dark mb-2">Built for all kinds of community groups</h2>
                 <p className="text-slate-500">Whether you meet in a village hall, a city church or a WhatsApp group, VillageClaq keeps your records in one place.</p>
              </div>
              <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
                 <AudienceCard 
                    icon={Users}
                    title="Community associations"
                    desc="Track members, meetings and decisions in one shared record."
                 />
                 <AudienceCard 
                    icon={Wallet}
                    title="Savings circles & funds"
                    desc="Works for local savings groups, njangi, ROSCAs, susus and more."
                 />
                 <AudienceCard 
                    icon={HeartHandshake}
                    title="Church groups & fellowships"
                    desc="Plan meetings, track attendance and coordinate support when someone is in need."
                 />
                 <AudienceCard 
                    icon={GraduationCap}
                    title="Alumni & professional networks"
                    desc="Keep dues, events and support schemes organized across chapters."
                 />
                 <AudienceCard 
                    icon={Briefcase}
                    title="Employee welfare clubs"
                    desc="Manage welfare contributions and payouts transparently."
                 />
                 <AudienceCard 
                    icon={Globe}
                    title="Diaspora branches"
                    desc="Connect HQ and branches in different cities or countries."
                 />
              </div>
           </div>

           <div className="text-center border-t border-slate-100 pt-12 mt-16">
              <p className="text-lg font-medium text-neutral-dark mb-6">{t('home.ready_cta')}</p>
              <Button size="lg" onClick={handleStart} className="bg-primary hover:bg-teal-800 text-white rounded-full px-10 h-12 text-base font-semibold shadow-lg shadow-primary/20">
                 {t('hero.cta_primary')}
              </Button>
           </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-white relative">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-neutral-dark mb-4">Everything your group needs to run smoothly</h2>
            <p className="text-lg text-slate-500">Powerful tools in a simple design that leaders and members actually use.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <FeatureCard 
              icon={Users} 
              title="Member Directory" 
              desc="Keep names, roles and contact info for all members in one searchable place." 
              color="bg-primary/10 text-primary"
            />
            <FeatureCard 
              icon={Shield} 
              title="Secure Records" 
              desc="Your data is encrypted and access-controlled. Only authorized leaders see sensitive information." 
              color="bg-primary/10 text-primary"
            />
            <FeatureCard 
              icon={Globe} 
              title="Flexible Payments Tracking" 
              desc="Record payments made via card, Mobile Money, bank transfer, Zelle, Cash App or cash — depending on what your group uses." 
              color="bg-primary/10 text-primary"
            />
          </div>
        </div>
      </section>

      {/* Social Proof / Stats */}
      <section className="py-12 bg-slate-100 border-y border-slate-200">
        <div className="container mx-auto px-4">
           <div className="grid md:grid-cols-4 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-200">
              <StatItem value="Designed for 10–500+ members" label="Fits small groups to large unions" />
              <StatItem value="Built for local & diaspora teams" label="Members across cities and countries" />
              <StatItem value="Flexible payments" label="Card, Mobile Money, bank, Zelle, Cash App, cash" />
              <StatItem value="Year-round reliability" label="Built for ongoing group activity" />
           </div>
        </div>
      </section>

      {/* Plans Preview Strip */}
      <section className="py-12 bg-white border-t border-slate-100">
        <div className="container mx-auto px-4">
           <div className="flex flex-col md:flex-row items-center justify-between gap-8 max-w-5xl mx-auto bg-slate-50/50 rounded-2xl p-6 border border-slate-200">
              <div>
                 <h3 className="text-lg font-bold text-neutral-dark mb-1">Plans at a glance</h3>
                 <p className="text-slate-500 text-sm">Find the right fit for your group size.</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 text-sm">
                   {pricingPlans.map((plan, index) => (
                       <React.Fragment key={plan.id}>
                           {index > 0 && <div className="hidden md:block w-px h-8 bg-slate-200"></div>}
                           <div className="flex flex-col gap-0.5">
                               <span className={`font-bold ${plan.popular ? 'text-primary' : 'text-neutral-dark'}`}>
                                   {plan.name}
                               </span>
                               <span className="text-slate-500 text-xs">
                                   {plan.members}
                               </span>
                               {plan.isEnterprise && (
                                   <span className="text-xs font-medium text-emerald-600">
                                       Custom pricing
                                   </span>
                               )}
                           </div>
                       </React.Fragment>
                   ))}
              </div>
              <Link to="/Pricing">
                <Button variant="outline">
                  View Full Pricing
                </Button>
              </Link>
           </div>
        </div>
      </section>

      {/* Plans Section */}
      <section id="plans" className="py-24 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-neutral-dark mb-4">{t('pricing.title')}</h2>
            <p className="text-lg text-slate-500">{t('pricing.subtitle')}</p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {pricingPlans.map(plan => {
                // Calculate local price approximation
                let approxPrice = null;
                if (userCurrency !== 'USD' && plan.price && plan.price.startsWith('$')) {
                    const priceNum = parseFloat(plan.price.replace('$',''));
                    const rate = Array.isArray(exchangeRates) ? exchangeRates.find(r => r.target_currency === userCurrency)?.rate : null;
                    if (rate && !isNaN(priceNum)) {
                        approxPrice = formatCurrency(priceNum * rate, userCurrency);
                    }
                }

                return (
                    <PlanCard 
                      key={plan.id}
                      name={plan.name} 
                      price={plan.price + plan.period}
                      approxPrice={approxPrice}
                      desc={plan.desc}
                      popular={plan.popular}
                      features={plan.features}
                      buttonText={plan.id === 'enterprise' ? t('pricing.contact_sales') : t('pricing.choose') + ' ' + plan.name}
                      onClick={plan.isEnterprise ? () => window.location.href = 'mailto:sales@villageclaq.com' : handleStart}
                      isEnterprise={plan.isEnterprise}
                      t={t}
                    />
                );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69352d20c9837f38d8bb0086/4c6623ae6_image.png')] opacity-40 bg-cover bg-center"></div>
        <div className="absolute inset-0 bg-primary/60"></div>
        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-8">Ready to unify your group?</h2>
          <p className="text-emerald-50 mb-10 max-w-2xl mx-auto text-xl font-medium">
            Give your members clear records for meetings, contributions and relief — all in one place.
          </p>
          <Button 
            size="lg" 
            onClick={handleStart} 
            className="bg-white text-primary hover:bg-slate-100 h-16 px-12 text-lg font-bold rounded-xl shadow-2xl"
          >
            Create Your Group Now
          </Button>
        </div>
      </section>
      
      {/* FAQs Section */}
      <section id="faqs" className="py-24 bg-white">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-16">
             <h2 className="text-3xl font-bold text-neutral-dark mb-4">Frequently Asked Questions</h2>
             <p className="text-lg text-slate-500">Common questions about VillageClaq.</p>
          </div>
          <div className="space-y-6 mb-12">
            <FaqItem 
              question="Do you support offline or cash payments?" 
              answer="VillageClaq supports offline data entry, which automatically synchronizes once you regain internet connectivity. Groups may also log cash payments manually to maintain accurate financial records." 
            />
            <FaqItem 
              question="Is my personal and payment information secure?" 
              answer="Absolutely! We employ industry-standard encryption and secure storage methods to ensure your personal and payment information remains confidential and secure." 
            />
            <FaqItem 
              question="Can I manage my family members under my account?" 
              answer="Yes, VillageClaq allows you to conveniently manage accounts and contributions on behalf of your family members." 
            />
          </div>
          <div className="text-center">
             <Link to="/FAQ">
               <Button variant="outline" className="rounded-full px-8 border-primary/20 text-primary hover:bg-primary-soft">
                  View All FAQs <ArrowRight className="w-4 h-4 ml-2" />
               </Button>
             </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-24">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <Link to="/" className="flex items-center gap-2 mb-4 hover:opacity-80 transition-opacity">
                <img 
                  src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69352d20c9837f38d8bb0086/a1a2cebf1_image.png" 
                  alt="VillageClaq" 
                  className="h-8 w-auto"
                />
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
              <div className="flex items-center gap-3">
                <a href="#" className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-blue-600 hover:text-white transition-colors" aria-label="Facebook">
                  <Facebook className="w-4 h-4" />
                </a>
                <a href="#" className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-pink-600 hover:text-white transition-colors" aria-label="Instagram">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href="#" className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-black hover:text-white transition-colors" aria-label="X (formerly Twitter)">
                  <Twitter className="w-4 h-4" />
                </a>
                <a href="#" className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-red-600 hover:text-white transition-colors" aria-label="YouTube">
                  <Youtube className="w-4 h-4" />
                </a>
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
                 <li><span className="text-slate-400">Careers</span></li>
                 <li><Link to="/Contact" className="hover:text-primary">Contact Us</Link></li>
               </ul>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Contact</h4>
               <ul className="space-y-2 text-sm text-slate-500">
                 <li><a href="mailto:hello@villageclaq.com" className="hover:text-primary">hello@villageclaq.com</a></li>
                 <li>
                    5000 Thayer Center STE C,<br />
                    Oakland, MD 21550<br />
                    c/o Lawtekno LLC
                 </li>
               </ul>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Legal</h4>
               <ul className="space-y-2 text-sm text-slate-500">
                 <li><a href="#" className="hover:text-primary">Privacy Policy</a></li>
                 <li><a href="#" className="hover:text-primary">Terms of Service</a></li>
               </ul>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Download Our App</h4>
               <p className="text-sm text-slate-500 mb-4">Download the VillageClaq App Today:</p>
               <div className="flex flex-col gap-3">
                 <a href="#" className="w-36 hover:opacity-80 transition-opacity">
                   <img 
                     src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" 
                     alt="Download on the App Store" 
                     className="w-full h-auto"
                   />
                 </a>
                 <a href="#" className="w-36 hover:opacity-80 transition-opacity">
                   <img 
                     src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" 
                     alt="Get it on Google Play" 
                     className="w-full h-auto"
                   />
                 </a>
               </div>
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

function AudienceCard({ icon: Icon, title, desc }) {
    return (
        <div className="flex flex-col items-center text-center p-6 rounded-xl bg-white border border-slate-100 hover:border-primary/20 hover:shadow-lg transition-all">
            <div className="w-12 h-12 bg-primary/5 rounded-full flex items-center justify-center mb-4 text-primary">
                <Icon className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-neutral-dark mb-2">{title}</h3>
            <p className="text-sm text-slate-500">{desc}</p>
        </div>
    );
}

function StatItem({ value, label }) {
  return (
    <div className="p-4 flex flex-col items-center justify-center">
      <div className="text-lg font-bold text-neutral-dark mb-1">{value}</div>
      <div className="text-slate-500 font-medium text-xs uppercase tracking-wide">{label}</div>
    </div>
  );
}

function PlanCard({ name, price, approxPrice, desc, features, popular, buttonText, onClick, isEnterprise, t }) {
  const handleClick = () => {
    console.log('Plan card button clicked:', name);
    if (onClick) {
      onClick();
    }
  };

  return (
    <div className={`relative p-6 rounded-2xl border flex flex-col ${popular ? 'border-primary shadow-card scale-105 z-10 bg-white' : 'border-slate-200 bg-white shadow-card hover:shadow-lg'} transition-all`}>
      {popular && (
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-accent text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-sm">
          {t ? t('pricing.most_popular') : 'Most Popular'}
        </div>
      )}
      {isEnterprise && (
          <div className="absolute top-0 right-0 transform translate-y-[-50%] mr-4 bg-purple-100 text-purple-700 border border-purple-200 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
             HQ + Branches
          </div>
      )}
      
      <h3 className="text-lg font-bold text-neutral-dark mb-2">{name}</h3>
      <div className="flex flex-col mb-4">
        <span className={`font-bold text-primary ${price.length > 10 ? 'text-2xl' : 'text-3xl'}`}>{price}</span>
        {approxPrice && (
            <span className="text-xs text-emerald-600 font-medium mt-1">
                {t ? t('pricing.approx') : 'Approx.'} {approxPrice}
            </span>
        )}
      </div>
      <p className="text-muted-foreground text-sm mb-6 border-b border-slate-100 pb-6 min-h-[80px]">{desc}</p>
      <ul className="space-y-3 mb-8 flex-1">
        {features.map((f, i) => (
          <li key={i} className="flex items-start gap-2.5 text-slate-600 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            {f}
          </li>
        ))}
      </ul>
      <Button 
        type="button"
        onClick={handleClick}
        className={`w-full rounded-full h-11 font-semibold text-sm ${popular ? 'bg-primary hover:bg-teal-800 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
      >
        {buttonText || `Choose ${name}`}
      </Button>
    </div>
  );
}

function FaqItem({ question, answer }) {
  return (
    <div className="border border-slate-200 rounded-lg p-6 hover:border-primary/30 transition-colors">
      <h3 className="font-bold text-xl text-neutral-dark mb-3">{question}</h3>
      <p className="text-slate-500 text-base">{answer}</p>
    </div>
  );
}