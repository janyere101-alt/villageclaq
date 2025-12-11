import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Send, Pin, FileText, Download, Upload, Trash2, Megaphone, MessageSquare, Bell, FileIcon, Search } from "lucide-react";
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import EmptyState from "@/components/ui/EmptyState";

export default function Communication() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const [activeTab, setActiveTab] = useState("chat");

  const { data: user } = useQuery({
    queryKey: ['me'],
    queryFn: () => base44.auth.me(),
  });

  const { data: membership } = useQuery({
    queryKey: ['my-membership', groupId, user?.id],
    queryFn: async () => {
       if (!groupId || !user?.id) return null;
       const res = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
       return res?.[0];
    },
    enabled: !!groupId && !!user?.id
  });

  if (!groupId) {
    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <EmptyState 
                icon={MessageSquare}
                title="Select a Group"
                description="Please select a group to view communications."
            />
        </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-neutral-dark">Communication Hub</h1>
        <p className="text-slate-500">Connect with your community, share documents, and stay updated.</p>
      </div>

      <Tabs defaultValue="chat" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full md:w-[600px] grid-cols-3 bg-slate-100 p-1 rounded-xl">
          <TabsTrigger value="chat" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
             <MessageSquare className="w-4 h-4 mr-2" />
             Chat & Updates
          </TabsTrigger>
          <TabsTrigger value="documents" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
             <FileText className="w-4 h-4 mr-2" />
             Documents
          </TabsTrigger>
          <TabsTrigger value="settings" className="rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
             <Bell className="w-4 h-4 mr-2" />
             Preferences
          </TabsTrigger>
        </TabsList>

        <TabsContent value="chat" className="mt-6">
           <ChatInterface groupId={groupId} membership={membership} user={user} />
        </TabsContent>

        <TabsContent value="documents" className="mt-6">
           <DocumentLibrary groupId={groupId} membership={membership} />
        </TabsContent>

        <TabsContent value="settings" className="mt-6">
           <NotificationPreferences membership={membership} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ChatInterface({ groupId, membership, user }) {
    const [newMessage, setNewMessage] = useState("");
    const [filter, setFilter] = useState("all");
    const scrollRef = useRef(null);
    const queryClient = useQueryClient();

    const { data: messages, isLoading } = useQuery({
        queryKey: ['group-messages', groupId],
        queryFn: () => base44.entities.GroupMessage.filter({ group_id: groupId }, { created_date: 1 }, 100), // Sort ascending for chat
        refetchInterval: 5000,
        enabled: !!groupId
    });

    // Also fetch members to map names to sender IDs
    const { data: members } = useQuery({
        queryKey: ['group-members-map', groupId],
        queryFn: async () => {
            const res = await base44.entities.Membership.filter({ group_id: groupId });
            // Since we don't have user table join, we might only have membership IDs.
            // In a real app we'd fetch user details. For now we assume Membership has some identity or we fetch user.
            // Wait, Membership links to User. We need User names. 
            // This is a common pattern: fetch all memberships, then fetch users? Or just rely on what we have.
            // Let's try to get User entities for these memberships if possible, or just show 'Member'
            // Actually, we can't easily fetch all users. 
            // We'll just display "Member" if we can't resolve, or maybe `full_name` is on User entity.
            // Let's assume we can fetch the current user's name easily, but for others...
            // Optimization: Membership usually doesn't have name. User has name.
            // Let's just use "Member [ID]" or try to resolve from a local cache if we had one.
            // For this demo, let's assume we can't easily resolve names without a heavy fetch loop.
            // I'll skip name resolution for others and just use "Member" unless it's me.
            // Actually, I can fetch users for the group if the list is small.
            return res;
        },
        enabled: !!groupId
    });
    
    // Quick hack map for names - In production we'd have a better way
    // Assuming we can't easily get names without joined queries. 
    // I'll just use "Community Member" for others for now to be safe and fast.

    const sendMessageMutation = useMutation({
        mutationFn: (messageData) => base44.entities.GroupMessage.create(messageData),
        onSuccess: () => {
            setNewMessage("");
            queryClient.invalidateQueries(['group-messages', groupId]);
            setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
        }
    });

    const handleSend = (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        sendMessageMutation.mutate({
            group_id: groupId,
            sender_membership_id: membership?.id,
            content: newMessage,
            type: "chat", // Default to chat
            is_pinned: false
        });
    };

    const announceMutation = useMutation({
        mutationFn: async (data) => {
             // 1. Create the message
             await base44.entities.GroupMessage.create(data);
             // 2. Trigger notification broadcast
             await base44.functions.invoke('sendAnnouncement', {
                 group_id: groupId,
                 sender_membership_id: membership?.id,
                 title: "New Announcement",
                 body: data.content,
                 link_url: `/Communication?groupId=${groupId}&tab=chat`
             });
        },
        onSuccess: () => {
            setNewMessage("");
            queryClient.invalidateQueries(['group-messages', groupId]);
            toast.success("Announcement posted and notifications sent");
        }
    });

    const handleAnnounce = () => {
        if (!newMessage.trim()) return;
        if (!membership?.is_group_admin) return;

        announceMutation.mutate({
            group_id: groupId,
            sender_membership_id: membership?.id,
            content: newMessage,
            type: "announcement",
            is_pinned: true
        });
    };

    useEffect(() => {
        if (messages) {
            scrollRef.current?.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages]);

    const filteredMessages = messages?.filter(m => {
        if (filter === 'announcements') return m.type === 'announcement';
        return true;
    }) || [];

    return (
        <div className="grid lg:grid-cols-4 gap-6 h-[calc(100vh-250px)] min-h-[500px]">
            {/* Sidebar / Filters */}
            <div className="hidden lg:flex flex-col gap-2">
                <Button 
                    variant={filter === 'all' ? 'default' : 'ghost'} 
                    className="justify-start" 
                    onClick={() => setFilter('all')}
                >
                    <MessageSquare className="w-4 h-4 mr-2" /> All Messages
                </Button>
                <Button 
                    variant={filter === 'announcements' ? 'default' : 'ghost'} 
                    className="justify-start" 
                    onClick={() => setFilter('announcements')}
                >
                    <Megaphone className="w-4 h-4 mr-2" /> Announcements
                </Button>
                
                <Card className="mt-4 border-slate-100 bg-slate-50 shadow-none">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm">Group Info</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-slate-500">
                        Messages in this group are visible to all {members?.length || ''} members.
                        Admin announcements are pinned and highlighted.
                    </CardContent>
                </Card>
            </div>

            {/* Chat Area */}
            <Card className="lg:col-span-3 flex flex-col h-full shadow-md border-slate-200">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white rounded-t-xl">
                    <div className="font-semibold flex items-center gap-2">
                        {filter === 'announcements' ? 'Announcements' : 'Group Chat'}
                        <Badge variant="secondary" className="text-xs font-normal">
                            {messages?.length || 0} messages
                        </Badge>
                    </div>
                    {/* Mobile Filter Toggle could go here */}
                </div>

                <ScrollArea className="flex-1 p-4 bg-slate-50/50">
                    <div className="space-y-4">
                        {isLoading ? (
                            <div className="flex justify-center p-4"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div></div>
                        ) : filteredMessages.length === 0 ? (
                            <div className="text-center text-slate-400 py-10">No messages yet. Start the conversation!</div>
                        ) : (
                            filteredMessages.map((msg) => {
                                const isMe = msg.sender_membership_id === membership?.id;
                                const isAnnouncement = msg.type === 'announcement';
                                
                                return (
                                    <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : ''}`}>
                                        <Avatar className="w-8 h-8 border border-white shadow-sm">
                                            <AvatarFallback className={isAnnouncement ? "bg-accent text-white" : "bg-primary/10 text-primary"}>
                                                {isAnnouncement ? <Megaphone className="w-4 h-4" /> : "M"}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className={`flex flex-col max-w-[80%] ${isMe ? 'items-end' : 'items-start'}`}>
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="text-xs font-semibold text-slate-600">
                                                    {isMe ? 'You' : (isAnnouncement ? 'Admin Announcement' : 'Member')}
                                                </span>
                                                <span className="text-[10px] text-slate-400">
                                                    {format(new Date(msg.created_date || new Date()), 'MMM d, h:mm a')}
                                                </span>
                                            </div>
                                            <div className={`
                                                p-3 rounded-2xl text-sm shadow-sm
                                                ${isAnnouncement 
                                                    ? 'bg-amber-50 border border-amber-100 text-amber-900 rounded-tl-none' 
                                                    : isMe 
                                                        ? 'bg-primary text-white rounded-tr-none' 
                                                        : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none'
                                                }
                                            `}>
                                                {isAnnouncement && <div className="flex items-center gap-1 mb-1 text-xs font-bold uppercase tracking-wider opacity-70"><Pin className="w-3 h-3" /> Announcement</div>}
                                                {msg.content}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                        <div ref={scrollRef} />
                    </div>
                </ScrollArea>

                <div className="p-4 bg-white border-t border-slate-100 rounded-b-xl">
                    <form onSubmit={handleSend} className="flex gap-2">
                        <Input 
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder={membership?.is_group_admin ? "Type a message or announcement..." : "Type a message..."}
                            className="flex-1"
                        />
                        {membership?.is_group_admin && (
                            <Button 
                                type="button" 
                                variant="outline" 
                                size="icon"
                                title="Post as Announcement"
                                onClick={handleAnnounce}
                                className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            >
                                <Megaphone className="w-4 h-4" />
                            </Button>
                        )}
                        <Button type="submit" disabled={!newMessage.trim()} size="icon" className="bg-primary hover:bg-primary/90">
                            <Send className="w-4 h-4" />
                        </Button>
                    </form>
                </div>
            </Card>
        </div>
    );
}

function DocumentLibrary({ groupId, membership }) {
    const [isUploadOpen, setIsUploadOpen] = useState(false);
    const queryClient = useQueryClient();

    const { data: documents, isLoading } = useQuery({
        queryKey: ['group-documents', groupId],
        queryFn: () => base44.entities.GroupDocument.filter({ group_id: groupId }),
        enabled: !!groupId
    });

    const deleteMutation = useMutation({
        mutationFn: (docId) => base44.entities.GroupDocument.delete(docId),
        onSuccess: () => {
            toast.success("Document deleted");
            queryClient.invalidateQueries(['group-documents', groupId]);
        }
    });

    const handleDelete = (docId) => {
        if (window.confirm("Are you sure you want to delete this document?")) {
            deleteMutation.mutate(docId);
        }
    };

    const categories = {
        rules: "Rules & Bylaws",
        minutes: "Meeting Minutes",
        financial: "Financial Reports",
        official: "Official Documents",
        other: "Other"
    };

    const groupedDocs = documents?.reduce((acc, doc) => {
        const cat = doc.category || 'other';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(doc);
        return acc;
    }, {});

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-lg font-bold text-neutral-dark">Document Repository</h2>
                    <p className="text-sm text-slate-500">Shared files, minutes, and rules for the group.</p>
                </div>
                {membership?.is_group_admin && (
                    <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                        <DialogTrigger asChild>
                            <Button>
                                <Upload className="w-4 h-4 mr-2" /> Upload Document
                            </Button>
                        </DialogTrigger>
                        <UploadDocumentDialog 
                            groupId={groupId} 
                            membershipId={membership?.id} 
                            onSuccess={() => setIsUploadOpen(false)} 
                        />
                    </Dialog>
                )}
            </div>

            {isLoading ? (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1,2,3].map(i => <div key={i} className="h-32 bg-slate-100 rounded-xl animate-pulse"></div>)}
                </div>
            ) : !documents?.length ? (
                <EmptyState
                    icon={FileText}
                    title="No documents yet"
                    description="Upload meeting minutes, bylaws, or reports to share with the group."
                    actionLabel={membership?.is_group_admin ? "Upload First Document" : null}
                    onAction={() => setIsUploadOpen(true)}
                />
            ) : (
                <div className="grid gap-8">
                    {Object.entries(categories).map(([key, label]) => {
                        const docs = groupedDocs?.[key];
                        if (!docs?.length) return null;

                        return (
                            <div key={key}>
                                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                    {label} <Badge variant="secondary" className="text-[10px]">{docs.length}</Badge>
                                </h3>
                                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {docs.map(doc => (
                                        <Card key={doc.id} className="group hover:shadow-md transition-all border-slate-200">
                                            <CardContent className="p-4 flex items-start gap-3">
                                                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                                    <FileText className="w-5 h-5" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="font-semibold text-neutral-dark truncate" title={doc.title}>{doc.title}</h4>
                                                    <p className="text-xs text-slate-500 truncate mb-2">{doc.description || "No description"}</p>
                                                    <div className="flex items-center gap-2">
                                                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                                                            <Button variant="outline" size="xs" className="h-7 text-xs">
                                                                <Download className="w-3 h-3 mr-1" /> View
                                                            </Button>
                                                        </a>
                                                        {membership?.is_group_admin && (
                                                            <Button 
                                                                variant="ghost" 
                                                                size="icon" 
                                                                className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50"
                                                                onClick={() => handleDelete(doc.id)}
                                                            >
                                                                <Trash2 className="w-3 h-3" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function UploadDocumentDialog({ groupId, membershipId, onSuccess }) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("other");
    const [fileUrl, setFileUrl] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const queryClient = useQueryClient();

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        try {
            // Using the base44 upload integration
            const result = await base44.integrations.Core.UploadFile({ file: file });
            if (result && result.file_url) {
                setFileUrl(result.file_url);
                toast.success("File uploaded successfully");
            }
        } catch (error) {
            console.error("Upload failed", error);
            toast.error("Failed to upload file");
        } finally {
            setIsUploading(false);
        }
    };

    const createMutation = useMutation({
        mutationFn: (data) => base44.entities.GroupDocument.create(data),
        onSuccess: () => {
            toast.success("Document added to library");
            queryClient.invalidateQueries(['group-documents', groupId]);
            onSuccess();
        }
    });

    const handleSubmit = () => {
        if (!title || !fileUrl) {
            toast.error("Title and file are required");
            return;
        }

        createMutation.mutate({
            group_id: groupId,
            title,
            description,
            category,
            file_url: fileUrl,
            uploaded_by_membership_id: membershipId
        });
    };

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Upload Document</DialogTitle>
                <DialogDescription>Share a file with the entire group.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
                <div className="space-y-2">
                    <Label>Document Title</Label>
                    <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Meeting Minutes Jan 2024" />
                </div>
                <div className="space-y-2">
                    <Label>Category</Label>
                    <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="rules">Rules & Bylaws</SelectItem>
                            <SelectItem value="minutes">Meeting Minutes</SelectItem>
                            <SelectItem value="financial">Financial Reports</SelectItem>
                            <SelectItem value="official">Official Documents</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Description (Optional)</Label>
                    <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief description of the content..." />
                </div>
                <div className="space-y-2">
                    <Label>File</Label>
                    <div className="flex items-center gap-2">
                        <Input type="file" onChange={handleFileUpload} disabled={isUploading} />
                    </div>
                    {isUploading && <p className="text-xs text-muted-foreground animate-pulse">Uploading...</p>}
                    {fileUrl && <p className="text-xs text-emerald-600 font-medium">✓ File ready</p>}
                </div>
            </div>
            <DialogFooter>
                <Button onClick={handleSubmit} disabled={!fileUrl || createMutation.isPending}>
                    {createMutation.isPending ? "Saving..." : "Save Document"}
                </Button>
            </DialogFooter>
        </DialogContent>
    );
}

import NotificationPreferences from "@/components/notifications/NotificationPreferences";