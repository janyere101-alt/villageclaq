import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, MapPin, Phone, Send, MessageSquare } from "lucide-react";
import { Link } from 'react-router-dom';
import { toast } from "sonner";
import SEO from '@/components/utils/SEO';

export default function Contact() {
  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success("Message sent! We'll get back to you shortly.");
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 font-sans text-slate-600">
      <SEO 
        title="Contact Us" 
        description="Get in touch with the VillageClaq team for support, sales, or general inquiries."
      />
      
      {/* Header / Hero Section */}
      <section className="bg-white border-b border-slate-200 py-16 lg:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl lg:text-5xl font-bold text-neutral-dark mb-6">Get in touch</h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            Have questions about VillageClaq? We're here to help you set up your community group or answer any inquiries.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            
            {/* Contact Information */}
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-neutral-dark mb-4">Contact Information</h2>
                <p className="text-slate-500 mb-8">
                  Fill out the form and our team will get back to you within 24 hours.
                </p>
              </div>

              <div className="space-y-6">
                <Card className="border-none shadow-card bg-white">
                  <CardContent className="p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-neutral-dark mb-1">Email</h3>
                      <p className="text-slate-500 text-sm mb-1">General inquiries</p>
                      <a href="mailto:hello@villageclaq.com" className="text-primary font-medium hover:underline">hello@villageclaq.com</a>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-card bg-white">
                  <CardContent className="p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-neutral-dark mb-1">Location</h3>
                      <p className="text-slate-500 text-sm">
                        5000 Thayer Center STE C,<br />
                        Oakland, MD 21550<br />
                        c/o Lawtekno LLC
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-none shadow-card bg-white">
                  <CardContent className="p-6 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-neutral-dark mb-1">Support</h3>
                      <p className="text-slate-500 text-sm mb-2">Already using VillageClaq?</p>
                      <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => window.location.href = 'mailto:support@villageclaq.com'}>
                        Contact Support
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Contact Form */}
            <Card className="border-slate-200 shadow-xl">
              <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-dark">First Name</label>
                      <Input placeholder="Jane" required className="bg-slate-50" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-dark">Last Name</label>
                      <Input placeholder="Doe" required className="bg-slate-50" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-dark">Email</label>
                    <Input type="email" placeholder="jane@example.com" required className="bg-slate-50" />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-dark">Subject</label>
                    <Input placeholder="How can we help?" required className="bg-slate-50" />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-dark">Message</label>
                    <Textarea 
                      placeholder="Tell us about your community group..." 
                      className="min-h-[150px] bg-slate-50 resize-none" 
                      required 
                    />
                  </div>

                  <Button type="submit" className="w-full h-12 text-base font-semibold bg-primary hover:bg-teal-800">
                    <Send className="w-4 h-4 mr-2" />
                    Send Message
                  </Button>
                </form>
              </CardContent>
            </Card>

          </div>
        </div>
      </section>

      {/* Footer is handled by Layout/Landing footer usually, but if this page is standalone inside layout, 
          we might need to ensure footer visibility or reuse the footer component. 
          For now, we'll let the layout handle the global footer if it exists, 
          but Landing.js has its own footer. 
          
          If we want the same footer as Landing, we should probably extract the Footer to a component.
          However, for now, I'll add a simple footer here to match the Landing page style 
          since the global layout doesn't seem to have a footer (it's in Landing.js).
      */}
      <footer className="bg-white border-t border-slate-100 py-12 mt-auto">
        <div className="container mx-auto px-4 text-center">
            <Link to="/" className="flex items-center justify-center gap-2 mb-4 hover:opacity-80 transition-opacity">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <div className="w-4 h-4 bg-white rounded-sm opacity-50"></div>
                </div>
                <span className="text-xl font-bold text-neutral-dark">VillageClaq</span>
            </Link>
            <p className="text-slate-400 text-sm">
                &copy; {new Date().getFullYear()} VillageClaq. All rights reserved.
            </p>
        </div>
      </footer>
    </div>
  );
}