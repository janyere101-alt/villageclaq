import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowRight, Search, FileQuestion, ArrowLeft, Facebook, Instagram, Twitter, Youtube } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import SEO from '@/components/utils/SEO';

export default function FAQ() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [searchQuery, setSearchQuery] = React.useState("");

  const faqs = [
    {
      question: "Do you support offline or cash payments?",
      answer: "VillageClaq supports offline data entry, which automatically synchronizes once you regain internet connectivity—ideal for rural areas with limited access. However, the platform primarily facilitates digital payments, though groups may log cash payments manually to maintain accurate financial records."
    },
    {
      question: "What if I miss an instalment?",
      answer: "If you miss an instalment, you'll receive automated reminders and notifications prompting you to make payment. The specific consequences depend on your group's defined rules, so it’s important to communicate promptly with your group administrators."
    },
    {
      question: "Can I manage my family members under my account?",
      answer: "Yes, VillageClaq allows you to conveniently manage accounts and contributions on behalf of your family members, helping to simplify administration for families within community groups."
    },
    {
      question: "How do I enrol in a relief plan?",
      answer: "Enrolment can be automatic (group-administered) or manual, depending on the group’s settings. Simply navigate to the Relief Plans section of your group dashboard and follow the instructions provided by your group administrators."
    },
    {
      question: "Can I join more than one group?",
      answer: "Yes, VillageClaq allows you to join and manage multiple community groups seamlessly from a single account."
    },
    {
      question: "Can group admins customize relief plans?",
      answer: "Yes, group administrators have full flexibility to create, customize, and manage relief plans, including setting contribution amounts, frequencies, waiting periods, and payout conditions."
    },
    {
      question: "How are payouts processed?",
      answer: "Payouts are managed by your group administrators. All payouts are clearly logged with essential documentation such as death certificates or medical records (where applicable), ensuring transparency and accountability."
    },
    {
      question: "Is my personal and payment information secure?",
      answer: "Absolutely! VillageClaq employs industry-standard encryption and secure storage methods to ensure your personal and payment information remains confidential and secure."
    },
    {
      question: "What types of relief plans are available?",
      answer: "Groups can customize their relief plans based on their needs, such as funeral assistance, medical support, or emergency funds. Plans may be mandatory or optional, and group administrators can define eligibility criteria, contribution schedules, and payout conditions."
    },
    {
      question: "How do I register on VillageClaq?",
      answer: "You can easily register by clicking the Sign Up button on our website or downloading the VillageClaq app on the App Store or Google Play. Simply provide your basic contact information and follow the prompts to get started."
    }
  ];

  const filteredFaqs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col min-h-screen bg-background font-sans text-slate-600">
      <SEO 
        title="Frequently Asked Questions" 
        description="Find answers to common questions about VillageClaq's features, pricing, and security."
      />
      {/* Header Spacer */}
      {/* The Layout component handles the header, but we need to push content down if it's fixed */}
      
      {/* Hero Section */}
      <section className="bg-slate-50 py-20 border-b border-slate-200 relative">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <div className="absolute top-8 left-4 md:left-8">
             <Link to="/">
               <Button variant="ghost" className="text-slate-500 hover:text-primary hover:bg-white/50 gap-2">
                 <ArrowLeft className="w-4 h-4" /> Back to Home
               </Button>
             </Link>
          </div>
          
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-xl text-primary mb-6">
            <FileQuestion className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-bold text-neutral-dark mb-6">Frequently Asked Questions</h1>
          <p className="text-lg text-slate-500 mb-8">
            Everything you need to know about VillageClaq features, pricing, and security.
          </p>
          
          <div className="relative max-w-xl mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <Input 
              type="text" 
              placeholder="Search for answers..." 
              className="pl-10 h-12 bg-white shadow-sm border-slate-200 text-base"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* FAQ List */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 max-w-3xl">
          {filteredFaqs.length > 0 ? (
            <Accordion type="single" collapsible className="w-full space-y-4">
              {filteredFaqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`} className="border border-slate-200 rounded-lg px-6 bg-white overflow-hidden">
                  <AccordionTrigger className="text-left font-semibold text-neutral-dark text-lg py-4 hover:no-underline hover:text-primary transition-colors">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-slate-500 leading-relaxed pb-6 text-base">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <div className="text-center py-12">
              <p className="text-slate-500 text-lg">No results found for "{searchQuery}"</p>
              <Button 
                variant="link" 
                onClick={() => setSearchQuery("")}
                className="text-primary font-semibold mt-2"
              >
                Clear search
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-20 bg-primary/5">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl font-bold text-neutral-dark mb-4">Still have questions?</h2>
          <p className="text-slate-500 mb-8 max-w-xl mx-auto">
            Can't find the answer you're looking for? Please chat to our friendly team.
          </p>
          <div className="flex gap-4 justify-center">
            <Button className="bg-primary hover:bg-teal-800 text-white rounded-full px-8 h-12 shadow-lg shadow-primary/20" onClick={() => window.location.href = 'mailto:support@villageclaq.com'}>
              Contact Support
            </Button>
          </div>
        </div>
      </section>

      {/* Footer Links (Replicated from Landing for consistency if Layout doesn't provide them, 
          but Layout handles marketing header, does it handle footer? 
          Checking Layout.js: It seems it returns a full structure including header and main. 
          It does NOT include the footer in the marketing section return, the footer is inside Landing.js.
          So I need to add the footer here as well or refactor. 
          Refactoring is better but risky. I'll duplicate the footer for now to be safe and consistent.) 
      */}
      <footer className="bg-white border-t border-slate-100 py-12">
        <div className="container mx-auto px-4">
           <div className="flex flex-col items-center justify-center space-y-8">
             {/* Navigation Links */}
             <div className="flex flex-wrap justify-center gap-6 md:gap-8 font-medium text-slate-500">
               <Link to="/" className="hover:text-primary transition-colors">Home</Link>
               <Link to="/Features" className="hover:text-primary transition-colors">Features</Link>
               <Link to="/About" className="hover:text-primary transition-colors">About</Link>
               <Link to="/Pricing" className="hover:text-primary transition-colors">Pricing</Link>
               <Link to="/Contact" className="hover:text-primary transition-colors">Contact</Link>
             </div>

             {/* Social Handles */}
             <div className="flex items-center gap-4">
                <a href="#" className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-blue-600 hover:text-white transition-all shadow-sm" aria-label="Facebook">
                  <Facebook className="w-4 h-4" />
                </a>
                <a href="#" className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-pink-600 hover:text-white transition-all shadow-sm" aria-label="Instagram">
                  <Instagram className="w-4 h-4" />
                </a>
                <a href="#" className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-black hover:text-white transition-all shadow-sm" aria-label="X (formerly Twitter)">
                  <Twitter className="w-4 h-4" />
                </a>
                <a href="#" className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-red-600 hover:text-white transition-all shadow-sm" aria-label="YouTube">
                  <Youtube className="w-4 h-4" />
                </a>
             </div>

             <div className="text-center text-slate-400 text-sm">
               <p>&copy; {new Date().getFullYear()} VillageClaq. All rights reserved.</p>
             </div>
           </div>
        </div>
      </footer>
    </div>
  );
}