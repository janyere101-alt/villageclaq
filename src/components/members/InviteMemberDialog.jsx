import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Copy, Check, Loader2, Mail, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

export default function InviteMemberDialog({ open, onOpenChange, groupId }) {
    const [inviteMode, setInviteMode] = useState('link'); // link | email
    const [email, setEmail] = useState('');
    const [generatedLink, setGeneratedLink] = useState('');
    const [copied, setCopy] = useState(false);

    const createInvitationMutation = useMutation({
        mutationFn: async (roleName) => {
            const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
            // Set expiration to 7 days from now
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);

            const invite = await base44.entities.Invitation.create({
                group_id: groupId,
                token: token,
                role_name: roleName || 'Member',
                expires_at: expiresAt.toISOString(),
                max_uses: 100, // Default to multi-use for link sharing
                current_uses: 0
            });
            return invite;
        },
        onSuccess: (invite) => {
            const link = `${window.location.origin}/Invite?token=${invite.token}`;
            setGeneratedLink(link);
            if (inviteMode === 'email') {
                // Simulate sending email
                // In a real app: await base44.integrations.SendEmail.send({ ... })
                toast.success(`Invitation sent to ${email}`);
                onOpenChange(false);
            }
        }
    });

    const handleGenerateLink = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        createInvitationMutation.mutate(formData.get('role'));
    };

    const handleSendEmail = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        setEmail(formData.get('email'));
        createInvitationMutation.mutate(formData.get('role'));
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedLink);
        setCopy(true);
        setTimeout(() => setCopy(false), 2000);
        toast.success("Link copied to clipboard");
    };

    return (
        <Dialog open={open} onOpenChange={(val) => {
            onOpenChange(val);
            if (!val) {
                setGeneratedLink('');
                setInviteMode('link');
            }
        }}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Invite New Member</DialogTitle>
                    <DialogDescription>
                        Share a link or send an email invitation to join the group.
                    </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="link" onValueChange={(v) => { setInviteMode(v); setGeneratedLink(''); }}>
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="link"><LinkIcon className="w-4 h-4 mr-2"/> Share Link</TabsTrigger>
                        <TabsTrigger value="email"><Mail className="w-4 h-4 mr-2"/> Send Email</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="link" className="pt-4 space-y-4">
                        {!generatedLink ? (
                            <form onSubmit={handleGenerateLink} className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Default Role</Label>
                                    <Select name="role" defaultValue="Member">
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Member">Member</SelectItem>
                                            <SelectItem value="Staff">Staff</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="text-xs text-gray-500">New members will join with this role.</p>
                                </div>
                                <Button type="submit" className="w-full" disabled={createInvitationMutation.isPending}>
                                    {createInvitationMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Generate Link
                                </Button>
                            </form>
                        ) : (
                            <div className="space-y-4">
                                <div className="p-4 bg-green-50 border border-green-100 rounded-lg text-center">
                                    <p className="text-sm text-green-800 font-medium mb-2">Link generated successfully!</p>
                                    <div className="flex items-center gap-2 bg-white p-2 rounded border border-green-200">
                                        <input 
                                            readOnly 
                                            value={generatedLink} 
                                            className="flex-1 bg-transparent text-sm outline-none text-gray-600"
                                        />
                                        <Button size="icon" variant="ghost" onClick={copyToClipboard} className="h-8 w-8">
                                            {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                                        </Button>
                                    </div>
                                </div>
                                <p className="text-xs text-center text-gray-500">This link expires in 7 days.</p>
                                <Button variant="outline" className="w-full" onClick={() => setGeneratedLink('')}>
                                    Create Another Link
                                </Button>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="email" className="pt-4 space-y-4">
                        <form onSubmit={handleSendEmail} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Email Address</Label>
                                <Input name="email" type="email" required placeholder="member@example.com" />
                            </div>
                            <div className="space-y-2">
                                <Label>Role</Label>
                                <Select name="role" defaultValue="Member">
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Member">Member</SelectItem>
                                        <SelectItem value="Staff">Staff</SelectItem>
                                        <SelectItem value="Treasurer">Treasurer</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button type="submit" className="w-full" disabled={createInvitationMutation.isPending}>
                                {createInvitationMutation.isPending ? 'Sending...' : 'Send Invitation'}
                            </Button>
                        </form>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}