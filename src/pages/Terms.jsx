import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import SEO from "@/components/utils/SEO";

export default function Terms() {
  return (
    <>
      <SEO 
        title="Terms of Service"
        description="VillageClaq Terms of Service - Legal terms and conditions for using our community group management platform"
      />
      
      <div className="max-w-4xl mx-auto py-12 px-4">
        <Link to="/">
          <Button variant="ghost" className="mb-6 -ml-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
        
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neutral-dark mb-3">Terms of Service</h1>
          <p className="text-muted-foreground">Last Updated: December 8, 2024</p>
        </div>

        <Card className="shadow-lg border-slate-100">
          <CardContent className="p-8 space-y-8">
            
            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">1. Acceptance of Terms</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  Welcome to VillageClaq ("Platform", "Service", "we", "us", or "our"). By accessing or using VillageClaq, you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, you may not access or use our Service.
                </p>
                <p>
                  These Terms constitute a legally binding agreement between you (whether personally or on behalf of an entity) and VillageClaq regarding your access to and use of the Platform.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">2. Description of Service</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  VillageClaq provides a comprehensive digital platform for managing community groups, including but not limited to:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Member management and directory services</li>
                  <li>Financial contribution tracking and management</li>
                  <li>Event planning and attendance tracking</li>
                  <li>Relief plan administration</li>
                  <li>Communication and collaboration tools</li>
                  <li>Reporting and analytics</li>
                </ul>
                <p>
                  We reserve the right to modify, suspend, or discontinue any part of the Service at any time with or without notice.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">3. User Accounts and Responsibilities</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">3.1 Account Registration</h3>
                <p>
                  To access certain features, you must register for an account. You agree to provide accurate, current, and complete information during registration and to update such information to keep it accurate, current, and complete.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">3.2 Account Security</h3>
                <p>
                  You are responsible for safeguarding your account credentials and for any activities or actions under your account. You must immediately notify us of any unauthorized use of your account or any other breach of security.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">3.3 Account Types</h3>
                <p>
                  Different user roles (Group Admin, Staff, Member) have different access levels and responsibilities. Group Administrators are responsible for managing their group's content, members, and ensuring compliance with these Terms.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">4. Financial Transactions and Contributions</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">4.1 Payment Processing</h3>
                <p>
                  VillageClaq facilitates the tracking and recording of financial contributions but does not directly process payments. All financial transactions are between members and their respective groups. We integrate with third-party payment processors (such as Stripe) for subscription billing.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">4.2 Group Financial Responsibility</h3>
                <p>
                  Groups and their administrators are solely responsible for:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Collecting, managing, and disbursing member contributions</li>
                  <li>Maintaining accurate financial records</li>
                  <li>Complying with local tax laws and regulations</li>
                  <li>Resolving financial disputes within the group</li>
                </ul>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">4.3 Platform Fees and Subscriptions</h3>
                <p>
                  Subscription fees for using VillageClaq are non-refundable except as required by law or as explicitly stated in our refund policy. We reserve the right to modify our pricing with 30 days' advance notice.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">5. User Content and Data</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">5.1 Ownership</h3>
                <p>
                  You retain all rights to any content you submit, post, or display on or through the Service ("User Content"). By submitting User Content, you grant us a worldwide, non-exclusive, royalty-free license to use, copy, modify, and distribute such content solely for the purpose of operating and improving the Service.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">5.2 Prohibited Content</h3>
                <p>
                  You agree not to post content that:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Is illegal, harmful, threatening, abusive, harassing, defamatory, or invasive of privacy</li>
                  <li>Contains viruses, malware, or other harmful code</li>
                  <li>Infringes on intellectual property rights</li>
                  <li>Promotes fraud, money laundering, or other illegal financial activities</li>
                  <li>Impersonates any person or entity</li>
                </ul>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">5.3 Data Protection</h3>
                <p>
                  We implement industry-standard security measures to protect your data. However, no method of transmission over the internet is 100% secure. See our Privacy Policy for detailed information on how we collect, use, and protect your data.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">6. Acceptable Use Policy</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>You agree not to:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Use the Service for any illegal purpose or in violation of any laws</li>
                  <li>Attempt to gain unauthorized access to any portion of the Service</li>
                  <li>Interfere with or disrupt the Service or servers</li>
                  <li>Use automated systems (bots, scrapers) to access the Service</li>
                  <li>Reverse engineer, decompile, or disassemble any part of the Service</li>
                  <li>Remove or modify any proprietary notices</li>
                  <li>Use the Service to transmit spam or unsolicited communications</li>
                </ul>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">7. Intellectual Property Rights</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  The Service and its original content (excluding User Content), features, and functionality are owned by VillageClaq and are protected by international copyright, trademark, patent, trade secret, and other intellectual property laws.
                </p>
                <p>
                  Our trademarks, logos, and service marks may not be used without our prior written consent.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">8. Disclaimers and Limitations of Liability</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">8.1 Service Provided "As Is"</h3>
                <p>
                  THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">8.2 Financial Disclaimer</h3>
                <p>
                  VillageClaq is a management and tracking tool only. We do not provide financial advice, tax advice, legal advice, or accounting services. We are not responsible for any financial losses, disputes, or mismanagement within groups.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">8.3 Limitation of Liability</h3>
                <p>
                  TO THE MAXIMUM EXTENT PERMITTED BY LAW, VILLAGECLAQ SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS OR REVENUES, WHETHER INCURRED DIRECTLY OR INDIRECTLY, OR ANY LOSS OF DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES.
                </p>
                <p>
                  IN NO EVENT SHALL OUR TOTAL LIABILITY TO YOU EXCEED THE AMOUNT YOU PAID US IN THE TWELVE (12) MONTHS PRECEDING THE EVENT GIVING RISE TO THE CLAIM, OR $100 USD, WHICHEVER IS GREATER.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">9. Indemnification</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  You agree to defend, indemnify, and hold harmless VillageClaq and its officers, directors, employees, and agents from and against any claims, liabilities, damages, losses, and expenses, including reasonable attorney's fees and costs, arising out of or in any way connected with:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Your access to or use of the Service</li>
                  <li>Your violation of these Terms</li>
                  <li>Your violation of any third-party rights</li>
                  <li>Any User Content you submit or transmit through the Service</li>
                  <li>Financial disputes or mismanagement within your group</li>
                </ul>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">10. Termination</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">10.1 Termination by You</h3>
                <p>
                  You may terminate your account at any time by contacting us or using the account deletion feature. Upon termination, your right to use the Service will immediately cease.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">10.2 Termination by Us</h3>
                <p>
                  We may terminate or suspend your account and access to the Service immediately, without prior notice or liability, for any reason, including without limitation if you breach these Terms. Reasons for termination may include:
                </p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Violation of these Terms</li>
                  <li>Fraudulent or illegal activity</li>
                  <li>Non-payment of subscription fees</li>
                  <li>Requests by law enforcement or government agencies</li>
                </ul>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">10.3 Effect of Termination</h3>
                <p>
                  Upon termination, we will provide you with the ability to export your data for a period of 30 days. After this period, we may delete your data in accordance with our data retention policies.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">11. Dispute Resolution</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">11.1 Governing Law</h3>
                <p>
                  These Terms shall be governed by and construed in accordance with the laws of [Your Jurisdiction], without regard to its conflict of law provisions.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">11.2 Arbitration</h3>
                <p>
                  Any dispute arising from these Terms or the Service shall be resolved through binding arbitration in accordance with the rules of [Arbitration Organization], except that either party may seek injunctive relief in a court of competent jurisdiction.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">11.3 Class Action Waiver</h3>
                <p>
                  You agree that any dispute resolution proceedings will be conducted only on an individual basis and not in a class, consolidated, or representative action.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">12. Changes to Terms</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  We reserve the right to modify these Terms at any time. If we make material changes, we will notify you by email or by posting a notice on the Service at least 30 days prior to the changes taking effect.
                </p>
                <p>
                  Your continued use of the Service after the effective date of the revised Terms constitutes your acceptance of the changes.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">13. Privacy and Data Protection</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  Your use of the Service is also governed by our Privacy Policy. We are committed to protecting your personal information and complying with applicable data protection laws, including GDPR and other regional privacy regulations.
                </p>
                <p>
                  By using the Service, you consent to our collection, use, and disclosure of your information as described in our Privacy Policy.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">14. International Use</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  VillageClaq is based in [Your Location] and makes no representation that the Service is appropriate or available for use in other locations. If you access the Service from outside [Your Location], you do so at your own risk and are responsible for compliance with local laws.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">15. Miscellaneous</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">15.1 Entire Agreement</h3>
                <p>
                  These Terms, together with our Privacy Policy, constitute the entire agreement between you and VillageClaq regarding the Service.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">15.2 Severability</h3>
                <p>
                  If any provision of these Terms is found to be unenforceable, the remaining provisions will continue in full force and effect.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">15.3 Waiver</h3>
                <p>
                  No waiver of any term of these Terms shall be deemed a further or continuing waiver of such term or any other term.
                </p>
                
                <h3 className="font-semibold text-lg text-neutral-dark mt-4">15.4 Assignment</h3>
                <p>
                  You may not assign or transfer these Terms without our prior written consent. We may assign these Terms without restriction.
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-neutral-dark mb-4">16. Contact Information</h2>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>
                  If you have any questions about these Terms, please contact us at:
                </p>
                <div className="bg-slate-50 p-4 rounded-lg mt-3">
                  <p className="font-semibold">VillageClaq Support</p>
                  <p>Email: legal@villageclaq.com</p>
                  <p>Website: www.villageclaq.com</p>
                </div>
              </div>
            </section>

            <div className="border-t border-slate-200 pt-6 mt-8">
              <p className="text-sm text-muted-foreground">
                By using VillageClaq, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
              </p>
            </div>

          </CardContent>
        </Card>
      </div>
    </>
  );
}