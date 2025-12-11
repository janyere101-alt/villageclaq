import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { PermissionsService } from '@/components/services/PermissionsService';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { getDefaultCurrencyForCountry, CURRENCY_LABELS } from '@/components/utils/currencyUtils';
import { ALL_COUNTRIES } from '@/components/utils/countries';

export default function CreateGroup() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    group_type: '',
    about: '',
    slogan: '',
    country: '',
    city: '',
    email: '',
    phone: '',
    default_currency: 'XAF',
    timezone: 'UTC'
  });

  // Fetch Subscription Plans
  const { data: plans } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: () => base44.entities.SubscriptionPlan.list(),
  });

  // Sort plans: Free, Standard, Premium, Enterprise
  const sortedPlans = plans?.sort((a, b) => {
    const order = { 'FREE': 1, 'STANDARD': 2, 'PREMIUM': 3, 'ENTERPRISE': 4 };
    return (order[a.code] || 99) - (order[b.code] || 99);
  }) || [];

  const queryClient = useQueryClient();

  // Create Group Mutation (via Backend Function to bypass RLS)
  const createGroupMutation = useMutation({
    mutationFn: async (data) => {
      console.log('Calling createGroup function with data:', data);
      console.log('Selected plan:', selectedPlan);
      console.log('Billing cycle:', billingCycle);
      
      // Call backend function to handle atomic creation and RLS bypass
      const response = await base44.functions.invoke('createGroup', {
        groupData: data,
        planData: selectedPlan,
        billingCycle: billingCycle
      });
      
      console.log('CreateGroup response:', response);
      // Handle both old and new response formats
      const result = response.data;
      return result.group || result;
    },
    onSuccess: (group) => {
       console.log('Group created successfully:', group);
       // Invalidate queries to refresh list
       queryClient.invalidateQueries({ queryKey: ['my-memberships'] });
       queryClient.invalidateQueries({ queryKey: ['my-groups'] });
       
       // Store the group ID to navigate to it after success
       window.sessionStorage.setItem('newGroupId', group.id);
       
       // Success step logic
       setStep(4);
    },
    onError: (error) => {
       console.error('Group creation error:', error);
       const errorMsg = error?.response?.data?.error || error?.message || 'Request failed with status code 500';
       alert(`Failed to create group: ${errorMsg}`);
    }
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => {
        const updates = { [field]: value };
        // Auto-set currency when country changes
        if (field === 'country') {
            updates.default_currency = getDefaultCurrencyForCountry(value);
        }
        return { ...prev, ...updates };
    });
    
    // Auto-generate slug from name if slug hasn't been manually edited
    if (field === 'name' && (!formData.slug || formData.slug === formData.name.toLowerCase().replace(/\s+/g, '-'))) {
       setFormData(prev => ({ 
         ...prev, 
         name: value,
         slug: value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') 
       }));
    }
  };

  const handleSubmit = () => {
    createGroupMutation.mutate(formData);
  };

  if (step === 4) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center border-emerald-100 bg-emerald-50/50">
          <CardContent className="pt-8 pb-8 flex flex-col items-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4 text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-neutral-dark mb-2">Group Created!</h2>
            <p className="text-gray-600 mb-6">
              {formData.name} is now active. You are the President/Admin.
            </p>
            <Button 
              onClick={() => {
                const groupId = window.sessionStorage.getItem('newGroupId');
                window.sessionStorage.removeItem('newGroupId');
                if (groupId) {
                  navigate(`/Dashboard?groupId=${groupId}`);
                } else {
                  navigate('/Dashboard');
                }
              }} 
              className="w-full bg-primary hover:bg-emerald-800"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Create a New Group</h1>
        <p className="text-gray-500 mt-2">Set up your community space in just a few steps.</p>
      </div>

      <div className="grid md:grid-cols-[200px_1fr] gap-8 items-start">
        {/* Steps Indicator */}
        <div className="hidden md:block space-y-4">
          <div className={`flex items-center gap-3 p-3 rounded-lg ${step === 1 ? 'bg-primary-soft text-primary' : 'text-gray-500'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step === 1 ? 'bg-primary text-white' : 'bg-gray-200'}`}>1</div>
            <span className="font-medium">Identity</span>
          </div>
          <div className={`flex items-center gap-3 p-3 rounded-lg ${step === 2 ? 'bg-primary-soft text-primary' : 'text-gray-500'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step === 2 ? 'bg-primary text-white' : 'bg-gray-200'}`}>2</div>
            <span className="font-medium">Details</span>
          </div>
          <div className={`flex items-center gap-3 p-3 rounded-lg ${step === 3 ? 'bg-primary-soft text-primary' : 'text-gray-500'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step === 3 ? 'bg-primary text-white' : 'bg-gray-200'}`}>3</div>
            <span className="font-medium">Plan</span>
          </div>
        </div>

        {/* Form Area */}
        <Card>
          <CardHeader>
            <CardTitle>
              {step === 1 && "Group Identity"}
              {step === 2 && "Contact & Settings"}
              {step === 3 && "Select Plan"}
            </CardTitle>
            <CardDescription>
              {step === 1 && "What should we call your community?"}
              {step === 2 && "Where is your group located?"}
              {step === 3 && "Choose a subscription that fits your size."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="name">Group Name</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g. United Brothers of Atlanta" 
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="slug">Unique ID (URL Slug)</Label>
                    <Input 
                      id="slug" 
                      placeholder="united-brothers-atl" 
                      value={formData.slug}
                      onChange={(e) => handleInputChange('slug', e.target.value)}
                    />
                    <p className="text-xs text-gray-400">This will be used for your group's unique link.</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="type">Group Type</Label>
                    <Select value={formData.group_type} onValueChange={(val) => handleInputChange('group_type', val)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type..." />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Njangi">Savings Circle (Njangi/Tontine)</SelectItem>
                        <SelectItem value="Village Union">Community / Village Union</SelectItem>
                        <SelectItem value="Alumni Association">Alumni Association</SelectItem>
                        <SelectItem value="Church Group">Church Group</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="slogan">Slogan / Motto (Optional)</Label>
                    <Input 
                      id="slogan" 
                      placeholder="Unity is Strength" 
                      value={formData.slogan}
                      onChange={(e) => handleInputChange('slogan', e.target.value)}
                    />
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label htmlFor="about">About the Group</Label>
                    <Textarea 
                      id="about" 
                      placeholder="Brief description of your group..." 
                      className="h-24"
                      value={formData.about}
                      onChange={(e) => handleInputChange('about', e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Select value={formData.country} onValueChange={(val) => handleInputChange('country', val)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select Country" />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_COUNTRIES.map((country) => (
                            <SelectItem key={country.code} value={country.code}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input 
                        id="city" 
                        placeholder="e.g. Atlanta" 
                        value={formData.city}
                        onChange={(e) => handleInputChange('city', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="currency">Currency</Label>
                      <Select value={formData.default_currency} onValueChange={(val) => handleInputChange('default_currency', val)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select..." />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(CURRENCY_LABELS).map(([code, label]) => (
                              <SelectItem key={code} value={code}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Select value={formData.timezone} onValueChange={(val) => handleInputChange('timezone', val)}>
                         <SelectTrigger>
                          <SelectValue placeholder="Select..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UTC">UTC</SelectItem>
                          <SelectItem value="Africa/Douala">Africa/Douala</SelectItem>
                          <SelectItem value="America/New_York">America/New_York</SelectItem>
                          <SelectItem value="Europe/London">Europe/London</SelectItem>
                          <SelectItem value="Europe/Paris">Europe/Paris</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                   <div className="flex justify-center mb-6 bg-gray-100 p-1 rounded-lg w-fit mx-auto">
                     <button 
                       className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${billingCycle === 'monthly' ? 'bg-white shadow text-neutral-dark' : 'text-gray-500'}`}
                       onClick={() => setBillingCycle('monthly')}
                     >
                       Monthly
                     </button>
                     <button 
                       className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${billingCycle === 'annual' ? 'bg-white shadow text-neutral-dark' : 'text-gray-500'}`}
                       onClick={() => setBillingCycle('annual')}
                     >
                       Annual (Save 20%)
                     </button>
                   </div>
                   
                   <div className="grid gap-4">
                     {sortedPlans.map(plan => {
                       const isEnterprise = plan.code === 'ENTERPRISE';
                       let priceText = "";
                       if (isEnterprise && !plan.price_monthly) {
                           priceText = "Custom pricing";
                       } else {
                           priceText = billingCycle === 'monthly' ? `$${plan.price_monthly}/mo` : `$${plan.price_annual}/yr`;
                           if (plan.price_monthly === 0) priceText = "Free";
                       }

                       return (
                         <div 
                           key={plan.id}
                           onClick={() => setSelectedPlan(plan)}
                           className={`cursor-pointer border rounded-xl p-4 flex items-center justify-between transition-all ${selectedPlan?.id === plan.id ? 'border-primary bg-primary-soft ring-1 ring-primary' : 'border-gray-200 hover:border-primary/50'}`}
                         >
                            <div>
                              <div className="flex items-center gap-2">
                                  <h4 className="font-bold text-neutral-dark">{plan.name}</h4>
                                  {isEnterprise && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-bold">HQ + Branches</span>}
                              </div>
                              <p className="text-sm text-gray-500">
                                  {isEnterprise ? 'Unlimited members' : `${plan.max_members} members`} • {priceText}
                              </p>
                            </div>
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${selectedPlan?.id === plan.id ? 'border-primary bg-primary text-white' : 'border-gray-300'}`}>
                              {selectedPlan?.id === plan.id && <div className="w-2 h-2 rounded-full bg-white" />}
                            </div>
                         </div>
                       );
                     })}
                   </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
          <CardFooter className="flex justify-between border-t p-6">
            <Button variant="ghost" onClick={() => step === 1 ? navigate(-1) : setStep(s => s - 1)}>
              {step === 1 ? 'Cancel' : 'Back'}
            </Button>
            
            {step < 3 ? (
              <Button onClick={() => setStep(s => s + 1)} disabled={step === 1 ? (!formData.name || !formData.group_type) : false} className="bg-primary hover:bg-emerald-800">
                Next Step
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={!selectedPlan || createGroupMutation.isPending} className="bg-primary hover:bg-emerald-800">
                {createGroupMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create & Subscribe
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}