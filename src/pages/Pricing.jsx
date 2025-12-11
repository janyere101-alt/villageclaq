import React, { useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, CheckCircle2, Facebook, Instagram, Twitter, Youtube, Building2, HelpCircle } from "lucide-react";
import { useQuery } from '@tanstack/react-query';
import SEO from '@/components/utils/SEO';

export default function Pricing() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const pricingPlans = [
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
        title="Pricing Plans" 
        description="Transparent pricing for every community stage. Start for free and scale as your group grows."
      />
      
      {/* Hero Section */}
      <section className="relative py-20 lg:py-24 bg-gradient-to-br from-[#E6F5F2] via-[#F5F7FB] to-[#fff]">
        <div className="container relative z-10 mx-auto px-4">
           {/* Back to Home Button */}
           <div className="absolute top-0 left-4 md:left-8">
             <Link to="/">
               <Button variant="ghost" className="text-slate-500 hover:text-primary hover:bg-white/50 gap-2">
                 <ArrowLeft className="w-4 h-4" /> Back to Home
               </Button>
             </Link>
          </div>

          <div className="text-center max-w-3xl mx-auto mt-8">
            <Badge variant="outline" className="mb-4 bg-white/50 text-primary border-primary/20 backdrop-blur-sm">
                Transparent Pricing
            </Badge>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-neutral-dark mb-6">
              Simple plans for every stage of your community
            </h1>
            <p className="text-lg text-slate-600 leading-relaxed font-normal">
              Whether you're a small family group or a global organization, we have a plan that fits. No hidden fees, cancel anytime.
            </p>
          </div>
        </div>
      </section>

      {/* Plans Section */}
      <section id="plans" className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-6 max-w-7xl mx-auto">
            {pricingPlans.map(plan => (
                <PlanCard 
                  key={plan.id}
                  name={plan.name} 
                  price={plan.price}
                  period={plan.period}
                  desc={plan.desc}
                  popular={plan.popular}
                  features={plan.features}
                  buttonText={plan.buttonText}
                  onClick={plan.isEnterprise ? () => window.location.href = 'mailto:sales@villageclaq.com' : handleStart}
                  isEnterprise={plan.isEnterprise}
                />
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="py-24 bg-slate-50 border-t border-slate-100">
        <div className="container mx-auto px-4 max-w-4xl text-center">
            <div className="inline-flex items-center justify-center p-3 bg-white rounded-xl shadow-sm mb-6 text-slate-400">
                <HelpCircle className="w-6 h-6" />
            </div>
            <h2 className="text-3xl font-bold text-neutral-dark mb-4">Questions about our plans?</h2>
            <p className="text-lg text-slate-500 mb-8">
                Check our Frequently Asked Questions for details on payments, security, and more.
            </p>
            <Link to="/FAQ">
                <Button variant="outline" size="lg" className="rounded-full px-8 bg-white hover:bg-slate-50 border-slate-200 text-slate-700">
                    Visit FAQ Page
                </Button>
            </Link>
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
                 <li><span className="text-slate-400 cursor-not-allowed">Careers</span></li>
                 <li><Link to="/Contact" className="hover:text-primary">Contact Us</Link></li>
               </ul>
            </div>
            <div>
               <h4 className="font-bold text-neutral-dark mb-4">Download</h4>
               <ul className="space-y-2 text-sm text-slate-500">
                  <li><a href="#" className="hover:text-primary">App Store</a></li>
                  <li><a href="#" className="hover:text-primary">Google Play</a></li>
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

function PlanCard({ name, price, period, desc, features, popular, buttonText, onClick, isEnterprise }) {
  const handleClick = () => {
    console.log('Plan card button clicked:', name);
    if (onClick) {
      onClick();
    }
  };

  return (
    <div className={`relative p-8 rounded-2xl border flex flex-col ${popular ? 'border-primary shadow-xl scale-105 z-10 bg-white ring-1 ring-primary/10' : 'border-slate-200 bg-white shadow-card hover:shadow-lg'} transition-all duration-300`}>
      {popular && (
        <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-md">
          Most Popular
        </div>
      )}
      {isEnterprise && (
          <div className="absolute top-0 right-0 transform translate-y-[-50%] mr-6 bg-purple-100 text-purple-700 border border-purple-200 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide">
             HQ + Branches
          </div>
      )}
      
      <div className="mb-6">
          <h3 className="text-xl font-bold text-neutral-dark mb-2">{name}</h3>
          <p className="text-slate-500 text-sm leading-relaxed min-h-[40px]">{desc}</p>
      </div>
      
      <div className="flex items-baseline gap-1 mb-8 pb-8 border-b border-slate-100">
        <span className={`font-bold text-neutral-dark tracking-tight ${price.length > 10 ? 'text-3xl' : 'text-4xl'}`}>{price}</span>
        {period && <span className="text-slate-400 font-medium">{period}</span>}
      </div>
      
      <div className="flex-1 mb-8">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">What's included</p>
          <ul className="space-y-4">
            {features.map((f, i) => (
              <li key={i} className="flex items-start gap-3 text-slate-600 text-sm">
                <CheckCircle2 className={`w-5 h-5 shrink-0 ${popular ? 'text-primary' : 'text-emerald-500'}`} />
                <span>{f}</span>
              </li>
            ))}
          </ul>
      </div>

      <Button 
        type="button"
        onClick={handleClick}
        size="lg"
        className={`w-full rounded-xl font-bold transition-all shadow-sm ${popular ? 'bg-primary hover:bg-teal-800 text-white shadow-primary/20 hover:shadow-primary/30' : 'bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-neutral-dark'}`}
      >
        {buttonText || `Choose ${name}`}
      </Button>
    </div>
  );
}