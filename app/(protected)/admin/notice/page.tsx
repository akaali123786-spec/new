"use client";

import React, { useState, useEffect } from "react";
import { 
  Search, 
  Megaphone, 
  AlertTriangle, 
  Users, 
  Trash2, 
  CheckCircle2,
  Mail,
  Smartphone,
  MessageCircle, // Using as WhatsApp icon substitute
  Loader2,
  Pin,
  MoreHorizontal,
  Clock,
  Calendar,
  Filter,
  BarChart3,
  Zap,
  Eye,
  X,
  BadgeCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";

// --- Types ---

type NoticeCategory = "Academic" | "Event" | "Admin" | "Holiday" | "Emergency";
type AudienceType = "All" | "Staff" | "Students" | "Parents";

interface Notice {
  id: string;
  title: string;
  content: string;
  category: NoticeCategory;
  audience: AudienceType;
  author: string;
  date: string;
  time: string;
  isPinned: boolean;
  channels: {
    web: boolean;
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
  };
  stats: {
    views: number;
    emailSent?: number;
    smsSent?: number;
    whatsappSent?: number;
  };
}

// --- Mock Data ---

const INITIAL_NOTICES: Notice[] = [
  {
    id: "NOT-001",
    title: "URGENT: School Closure Alert",
    content: "Due to heavy rainfall warnings, the school will remain closed tomorrow, Nov 20th. Online classes will be conducted as per schedule.",
    category: "Emergency",
    audience: "All",
    author: "Principal's Office",
    date: "2025-11-19",
    time: "10:30 AM",
    isPinned: true,
    channels: { web: true, email: true, sms: true, whatsapp: true },
    stats: { views: 1240, emailSent: 2400, smsSent: 2350, whatsappSent: 2450 }
  },
  {
    id: "NOT-002",
    title: "Grade 10 Exam Date Sheet",
    content: "The finalized date sheet for the upcoming Term 2 examinations is attached below. Please ensure students arrive 15 mins early.",
    category: "Academic",
    audience: "Students",
    author: "Exam Cell",
    date: "2025-11-18",
    time: "02:15 PM",
    isPinned: true,
    channels: { web: true, email: true, sms: false, whatsapp: true },
    stats: { views: 850, emailSent: 450, whatsappSent: 480 }
  },
  {
    id: "NOT-003",
    title: "Annual Sports Day Registrations",
    content: "Registration for track and field events is now open. House captains to submit lists by Friday.",
    category: "Event",
    audience: "Students",
    author: "Sports Dept",
    date: "2025-11-18",
    time: "09:00 AM",
    isPinned: false,
    channels: { web: true, email: false, sms: false, whatsapp: false },
    stats: { views: 420 }
  },
];

// --- Helper Components ---

const CategoryBadge = ({ category }: { category: NoticeCategory }) => {
  const styles = {
    Emergency: "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800 animate-pulse",
    Academic: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800",
    Event: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800",
    Holiday: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800",
    Admin: "bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  };
  return (
    <Badge variant="outline" className={`${styles[category]} border flex items-center gap-1.5`}>
      {category === 'Emergency' && <AlertTriangle className="w-3 h-3" />}
      {category}
    </Badge>
  );
};

const Toast = ({ message, visible, type = 'success' }: { message: string, visible: boolean, type?: 'success' | 'alert' }) => {
  if (!visible) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[100] animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className={`px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 ${type === 'alert' ? 'bg-red-600 text-white' : 'bg-gray-900 dark:bg-white text-white dark:text-gray-900'}`}>
        {type === 'alert' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
        <span className="text-sm font-medium">{message}</span>
      </div>
    </div>
  );
};

// --- Main Component ---

export default function CommunicationHub() {
  // UI State
  const [toast, setToast] = useState({ show: false, msg: "", type: 'success' as 'success' | 'alert' });
  
  // Application State
  const [notices, setNotices] = useState<Notice[]>(INITIAL_NOTICES);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [smsCredits, setSmsCredits] = useState(4500); 

  // Create Wizard State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newNotice, setNewNotice] = useState<{
    title: string;
    content: string;
    category: NoticeCategory;
    audience: AudienceType;
    author: string;
    isPinned: boolean;
    channels: { email: boolean; sms: boolean; whatsapp: boolean };
  }>({
    title: "",
    content: "",
    category: "Academic",
    audience: "All",
    author: "Principal's Office",
    isPinned: false,
    channels: { email: false, sms: false, whatsapp: false }
  });

  // --- Effects ---
  useEffect(() => {
    if (toast.show) {
      const timer = setTimeout(() => setToast({ ...toast, show: false }), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // --- Handlers ---

  const showToast = (msg: string, type: 'success' | 'alert' = 'success') => setToast({ show: true, msg, type });

  // Auto-set channels based on urgency
  const handleCategoryChange = (category: NoticeCategory) => {
    if (category === "Emergency") {
      setNewNotice(prev => ({
        ...prev,
        category,
        isPinned: true,
        channels: { email: true, sms: true, whatsapp: true } // Max reach for emergency
      }));
    } else {
      setNewNotice(prev => ({ ...prev, category }));
    }
  };

  const handlePublish = () => {
    if (!newNotice.title || !newNotice.content) return;

    setIsSubmitting(true);
    
    const audienceSize = 850; 
    const processingTime = newNotice.channels.sms || newNotice.channels.whatsapp ? 2000 : 1000;

    setTimeout(() => {
      const createdNotice: Notice = {
        id: `NOT-${Date.now()}`,
        title: newNotice.title,
        content: newNotice.content,
        category: newNotice.category,
        audience: newNotice.audience,
        author: newNotice.author,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isPinned: newNotice.isPinned,
        channels: { 
          web: true, 
          email: newNotice.channels.email, 
          sms: newNotice.channels.sms,
          whatsapp: newNotice.channels.whatsapp
        },
        stats: { 
          views: 0,
          emailSent: newNotice.channels.email ? audienceSize : 0,
          smsSent: newNotice.channels.sms ? audienceSize : 0,
          whatsappSent: newNotice.channels.whatsapp ? audienceSize : 0
        }
      };

      // Deduct credits only for SMS
      if (newNotice.channels.sms) {
        setSmsCredits(prev => prev - audienceSize);
      }

      setNotices(prev => [createdNotice, ...prev]);
      setIsSubmitting(false);
      setIsCreateOpen(false);
      
      // Reset Form
      setNewNotice({
        title: "", content: "", category: "Academic", audience: "All", author: "Principal's Office", isPinned: false, channels: { email: false, sms: false, whatsapp: false }
      });

      const msg = newNotice.category === 'Emergency' 
        ? "Emergency Alert Broadcasted Successfully!" 
        : "Notice published successfully.";
      
      showToast(msg, newNotice.category === 'Emergency' ? 'alert' : 'success');
    }, processingTime);
  };

  const handleDelete = (id: string) => {
    setNotices(prev => prev.filter(n => n.id !== id));
    showToast("Notice removed from board");
  };

  // Filtering
  const filteredNotices = notices.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === 'all' ? true : (activeTab === 'pinned' ? n.isPinned : true);
    return matchesSearch && matchesTab;
  });

  const pinnedNotices = filteredNotices.filter(n => n.isPinned);
  const recentNotices = filteredNotices.filter(n => !n.isPinned);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans transition-colors duration-300">
      <Toast message={toast.msg} visible={toast.show} type={toast.type} />

      {/* --- Header --- */}
      <header className="sticky top-0 z-30 bg-background border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              Notice Board
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Unified broadcast system for Schools
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* SMS Credit Counter */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-800 rounded-full mr-2">
              <Smartphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-medium text-indigo-900 dark:text-indigo-200">
                {smsCredits.toLocaleString()} SMS Credits
              </span>
            </div>
          
            <Button 
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm"
              onClick={() => setIsCreateOpen(true)}
            >
              <Megaphone className="w-4 h-4 mr-2" /> New Broadcast
            </Button>
          </div>
        </div>
      </header>

      {/* --- Create Broadcast Sheet --- */}
      <Sheet open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <SheetContent side="right" className="w-full sm:max-w-[600px] p-0 bg-background overflow-y-auto">
          <div className="h-full flex flex-col">
            {/* Sheet Header */}
            <div className="bg-card border-b dark:border-gray-800 px-6 py-5 sticky top-0 z-10">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <SheetTitle className="text-xl font-semibold text-gray-900 dark:text-white">Create Broadcast</SheetTitle>
                  <SheetDescription className="text-sm text-gray-500 dark:text-gray-400 mt-1">Compose message & select delivery channels.</SheetDescription>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => setIsCreateOpen(false)}
                  className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="grid gap-5">
                  {/* Title Input */}
                  <div className="grid gap-2">
                    <Label>Subject / Title</Label>
                    <Input 
                      placeholder={newNotice.category === 'Emergency' ? "E.g. URGENT: SCHOOL CLOSURE" : "E.g. Annual Day Registration"}
                      value={newNotice.title}
                      onChange={e => setNewNotice({ ...newNotice, title: e.target.value })}
                      className={`bg-background ${newNotice.category === 'Emergency' ? "border-red-300 focus-visible:ring-red-400" : ""}`}
                    />
                  </div>

                  {/* Config Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="grid gap-2">
                      <Label>Category</Label>
                      <Select value={newNotice.category} onValueChange={v => handleCategoryChange(v as NoticeCategory)}>
                        <SelectTrigger className="bg-background">
                           <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          <SelectItem value="Academic">Academic</SelectItem>
                          <SelectItem value="Event">Event</SelectItem>
                          <SelectItem value="Admin">Administrative</SelectItem>
                          <SelectItem value="Emergency" className="text-red-600 font-medium">Emergency Alert</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label>Target Audience</Label>
                      <Select value={newNotice.audience} onValueChange={v => setNewNotice({ ...newNotice, audience: v as AudienceType })}>
                        <SelectTrigger className="bg-background">
                           <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          <SelectItem value="All">Everyone (School-wide)</SelectItem>
                          <SelectItem value="Students">Students Only</SelectItem>
                          <SelectItem value="Parents">Parents Only</SelectItem>
                          <SelectItem value="Staff">Staff Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Author/Sender Field */}
                  <div className="grid gap-2">
                    <Label>From / Sender</Label>
                    <Select value={newNotice.author} onValueChange={v => setNewNotice({ ...newNotice, author: v })}>
                      <SelectTrigger className="bg-background">
                         <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-popover">
                        <SelectItem value="Principal's Office">Principal's Office</SelectItem>
                        <SelectItem value="Admin Administrator">Admin Administrator</SelectItem>
                        <SelectItem value="Exam Cell">Exam Cell</SelectItem>
                        <SelectItem value="Sports Dept">Sports Dept</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Content Area */}
                  <div className="grid gap-2">
                    <Label>Message Body</Label>
                    <Textarea 
                      placeholder="Type your detailed message here..."
                      className="min-h-[120px]"
                      value={newNotice.content}
                      onChange={e => setNewNotice({ ...newNotice, content: e.target.value })}
                    />
                  </div>

                  <Separator />

                  {/* Channel Selection */}
                  <div className="bg-muted p-4 rounded-lg border border-gray-100 dark:border-gray-700">
                    <Label className="mb-4 block text-xs uppercase text-gray-500 font-semibold tracking-wider">Delivery Channels</Label>
                    <div className="space-y-4">
                      {/* Email */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-full">
                            <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex flex-col">
                            <Label className="font-medium">Email Blast</Label>
                            <span className="text-xs text-gray-500">Unlimited free sends</span>
                          </div>
                        </div>
                        <Switch 
                          checked={newNotice.channels.email} 
                          onCheckedChange={b => setNewNotice(prev => ({ ...prev, channels: { ...prev.channels, email: b } }))}
                          disabled={newNotice.category === 'Emergency'}
                        />
                      </div>

                      {/* WhatsApp - NEW FEATURE */}
                      <div className="flex items-center justify-between p-3 -mx-3 rounded-lg border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/20">
                        <div className="flex items-center space-x-3">
                          <div className="bg-green-100 dark:bg-green-900/50 p-2 rounded-full">
                            <MessageCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                          </div>
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                               <Label className="font-medium text-green-900 dark:text-green-100">WhatsApp</Label>
                               <Badge variant="secondary" className="h-5 text-[10px] bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200">Best Value</Badge>
                            </div>
                            <span className="text-xs text-green-700 dark:text-green-300">Official Business API (High Read Rate)</span>
                          </div>
                        </div>
                        <Switch 
                          checked={newNotice.channels.whatsapp} 
                          onCheckedChange={b => setNewNotice(prev => ({ ...prev, channels: { ...prev.channels, whatsapp: b } }))}
                          className="data-[state=checked]:bg-green-600"
                          disabled={newNotice.category === 'Emergency'}
                        />
                      </div>

                      {/* SMS */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-full">
                            <Smartphone className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                          </div>
                          <div className="flex flex-col">
                            <Label className="font-medium">SMS Alert</Label>
                            <span className="text-xs text-gray-500">Costs 1 credit/user (Use sparingly)</span>
                          </div>
                        </div>
                        <Switch 
                          checked={newNotice.channels.sms} 
                          onCheckedChange={b => setNewNotice(prev => ({ ...prev, channels: { ...prev.channels, sms: b } }))}
                          disabled={newNotice.category === 'Emergency'}
                        />
                      </div>
                    </div>
                  </div>
              </div>
            </div>

            {/* Sheet Footer */}
            <div className="bg-card border-t dark:border-gray-800 px-6 py-4 sticky bottom-0 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button 
                onClick={handlePublish} 
                disabled={isSubmitting || !newNotice.title}
                className={newNotice.category === 'Emergency' ? "bg-red-600 hover:bg-red-700 text-white dark:bg-red-500 dark:hover:bg-red-600" : "bg-indigo-600 hover:bg-indigo-700 text-white dark:bg-indigo-500 dark:hover:bg-indigo-600"}
              >
                {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : (newNotice.category === 'Emergency' ? <AlertTriangle className="w-4 h-4 mr-2" /> : <Megaphone className="w-4 h-4 mr-2" />)}
                {newNotice.category === 'Emergency' ? "Broadcast Emergency Alert" : "Publish Notice"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* --- Main Content --- */}
      <main className="max-w-7xl mx-auto p-6 space-y-8">
        
        {/* Controls */}
        <div className="flex flex-col sm:flex-row justify-between gap-4 bg-card p-4 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center gap-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="bg-gray-100 dark:bg-gray-800">
                <TabsTrigger value="all">All Notices</TabsTrigger>
                <TabsTrigger value="pinned" className="data-[state=active]:text-indigo-600">Pinned / Urgent</TabsTrigger>
              </TabsList>
            </Tabs>
            <Separator orientation="vertical" className="h-6 hidden sm:block" />
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Filter className="w-4 h-4" />
              <span>Filter</span>
            </div>
          </div>
          <div className="relative w-full sm:w-[300px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search announcements..." 
              className="pl-9 bg-background"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Pinned / Urgent Grid */}
        {(pinnedNotices.length > 0 && activeTab !== 'unpinned') && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-500 uppercase tracking-wider">
              <Pin className="w-4 h-4" /> Priority Announcements
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pinnedNotices.map(notice => (
                <div 
                  key={notice.id} 
                  className={`relative bg-card border rounded-xl p-6 shadow-sm transition-all hover:shadow-md ${notice.category === 'Emergency' ? 'border-red-200 dark:border-red-900/50 ring-1 ring-red-50 dark:ring-red-900/20' : 'border-gray-200 dark:border-gray-800'}`}
                >
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CategoryBadge category={notice.category} />
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {notice.time}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 leading-tight">
                        {notice.title}
                      </h3>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-popover">
                        <DropdownMenuItem onClick={() => handleDelete(notice.id)} className="text-red-600 focus:text-red-600">
                          <Trash2 className="w-4 h-4 mr-2" /> Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Content */}
                  <p className="text-gray-600 dark:text-gray-300 text-sm mb-6 line-clamp-3">
                    {notice.content}
                  </p>

                  {/* Footer / Stats */}
                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                      <Users className="w-3.5 h-3.5" />
                      <span>{notice.audience}</span>
                      <span className="mx-1">•</span>
                      <span>{notice.author}</span>
                    </div>

                    {/* Delivery Status Icons */}
                    <div className="flex items-center gap-3">
                      {notice.channels.email && (
                        <div className="flex items-center text-xs text-blue-600 dark:text-blue-400" title={`${notice.stats.emailSent} Emails Sent`}>
                          <Mail className="w-3.5 h-3.5 mr-1" /> 
                          <span className="hidden sm:inline">{notice.stats.emailSent}</span>
                        </div>
                      )}
                      {notice.channels.whatsapp && (
                         <div className="flex items-center text-xs text-green-600 dark:text-green-400" title={`${notice.stats.whatsappSent} WhatsApp Sent`}>
                           <MessageCircle className="w-3.5 h-3.5 mr-1" /> 
                           <span className="hidden sm:inline">{notice.stats.whatsappSent}</span>
                         </div>
                      )}
                      {notice.channels.sms && (
                        <div className="flex items-center text-xs text-orange-600 dark:text-orange-400" title={`${notice.stats.smsSent} SMS Sent`}>
                          <Smartphone className="w-3.5 h-3.5 mr-1" /> 
                          <span className="hidden sm:inline">{notice.stats.smsSent}</span>
                        </div>
                      )}
                      <div className="flex items-center text-xs text-gray-400" title={`${notice.stats.views} Web Views`}>
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        <span>{notice.stats.views}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Recent Updates List */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4" /> Recent Timeline
            </h2>
            <span className="text-xs text-gray-400">{recentNotices.length} updates</span>
          </div>

          <div className="bg-card rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm divide-y divide-gray-100 dark:divide-gray-800">
            {recentNotices.length === 0 ? (
              <div className="p-12 text-center flex flex-col items-center justify-center text-gray-400">
                <div className="bg-muted p-4 rounded-full mb-3">
                  <Zap className="w-6 h-6 opacity-50" />
                </div>
                <p>No recent notices found matching your filters.</p>
              </div>
            ) : (
              recentNotices.map(notice => (
                <div key={notice.id} className="p-5 hover:bg-muted/50 transition-colors group flex flex-col sm:flex-row sm:items-center gap-4">
                  
                  {/* Date Block */}
                  <div className="shrink-0 hidden sm:flex flex-col items-center justify-center w-16 h-16 bg-muted rounded-lg border border-gray-100 dark:border-gray-700">
                    <span className="text-xs text-gray-500 font-medium uppercase">{new Date(notice.date).toLocaleString('default', { month: 'short' })}</span>
                    <span className="text-xl font-bold text-gray-900 dark:text-gray-100">{new Date(notice.date).getDate()}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                     <div className="flex items-center gap-2 mb-1">
                        <CategoryBadge category={notice.category} />
                        <span className="text-xs text-gray-400 sm:hidden">{notice.date}</span>
                     </div>
                     <h4 className="font-semibold text-gray-900 dark:text-gray-100 truncate pr-4">{notice.title}</h4>
                     <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">{notice.content}</p>
                     
                     <div className="flex items-center gap-3 mt-2">
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                           <Users className="w-3 h-3" /> {notice.audience}
                        </span>
                        <span className="text-gray-300 dark:text-gray-700">•</span>
                        <span className="text-xs text-gray-400">{notice.author}</span>
                     </div>
                  </div>

                  {/* Stats & Actions */}
                  <div className="flex items-center gap-4">
                    {/* Channel Indicators (Mini) */}
                    <div className="hidden md:flex items-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                       <div className={`p-1 rounded ${notice.channels.web ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30' : 'text-gray-300'}`} title="Web"><BarChart3 className="w-3 h-3" /></div>
                       <div className={`p-1 rounded ${notice.channels.email ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/30' : 'text-gray-300'}`} title="Email"><Mail className="w-3 h-3" /></div>
                       <div className={`p-1 rounded ${notice.channels.whatsapp ? 'text-green-600 bg-green-50 dark:bg-green-900/30' : 'text-gray-300'}`} title="WhatsApp"><MessageCircle className="w-3 h-3" /></div>
                       <div className={`p-1 rounded ${notice.channels.sms ? 'text-orange-600 bg-orange-50 dark:bg-orange-900/30' : 'text-gray-300'}`} title="SMS"><Smartphone className="w-3 h-3" /></div>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-gray-900 dark:hover:text-white">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-popover">
                        <DropdownMenuItem onClick={() => handleDelete(notice.id)} className="text-red-600 focus:text-red-600">
                          <Trash2 className="w-4 h-4 mr-2" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

      </main>
    </div>
  );
}