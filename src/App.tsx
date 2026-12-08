/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Home,
  LogOut,
  MessageSquare,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import { BigScreenDisplay } from './components/BigScreenDisplay';
import { FindJobPage } from './components/FindJobPage';
import { HirePage } from './components/HirePage';
import { HomePage } from './components/HomePage';
import { JobDetailSheet } from './components/JobDetailSheet';
import { MessagesPage } from './components/MessagesPage';
import { PhoneLoginModal } from './components/PhoneLoginModal';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_BANNERS,
  INITIAL_BIG_SCREEN_SLIDES,
  INITIAL_CHATS,
  INITIAL_JOBS,
} from './data/seedData';
import {
  AnnouncementItem,
  AppPage,
  ChatThread,
  FindTab,
  HireTab,
  JobListing,
} from './types/recruitment';

const JOBS_STORAGE_KEY = 'linyi_zhipin_jobs_v1';
const CHATS_STORAGE_KEY = 'linyi_zhipin_chats_v1';
const USER_PHONE_STORAGE_KEY = 'linyi_zhipin_user_phone_v1';

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [hireTab, setHireTab] = useState<HireTab>('quick_local');
  const [findTab, setFindTab] = useState<FindTab>('local');
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<AnnouncementItem | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [loggedInPhone, setLoggedInPhone] = useState<string | null>(() => {
    try {
      return localStorage.getItem(USER_PHONE_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingChatJob, setPendingChatJob] = useState<JobListing | null>(null);
  const [bigScreenOpen, setBigScreenOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2400);
  };

  const [jobs, setJobs] = useState<JobListing[]>(() => {
    try {
      const saved = localStorage.getItem(JOBS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_JOBS;
  });

  const [chats, setChats] = useState<ChatThread[]>(() => {
    try {
      const saved = localStorage.getItem(CHATS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage read errors
    }
    return INITIAL_CHATS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(JOBS_STORAGE_KEY, JSON.stringify(jobs));
    } catch {
      // Ignore storage write errors
    }
  }, [jobs]);

  useEffect(() => {
    try {
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
    } catch {
      // Ignore storage write errors
    }
  }, [chats]);

  const handleNavigateHire = (tab: HireTab = 'quick_local') => {
    setHireTab(tab);
    setPage('hire');
  };

  const handleNavigateFind = (tab: FindTab = 'local') => {
    setFindTab(tab);
    setPage('find');
  };

  const handlePublishJob = (newJob: JobListing) => {
    setJobs((prev) => [newJob, ...prev]);
  };

  const handleViewPublishedJob = (job: JobListing, targetTab: FindTab) => {
    setFindTab(targetTab);
    setPage('find');
    setSelectedJob(job);
  };

  const openChatForJob = (job: JobListing) => {
    const existing = chats.find((c) => c.jobId === job.id);
    if (existing) {
      setActiveThreadId(existing.id);
      setPage('messages');
      return;
    }

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const newThread: ChatThread = {
      id: `chat-${Date.now()}`,
      jobId: job.id,
      jobTitle: job.title,
      employerName: `${job.contactName} · ${job.companyName}`,
      contactPhone: job.contactPhone,
      salary: job.salary,
      location: job.location,
      unreadCount: 0,
      messages: [
        {
          id: `msg-${Date.now()}`,
          sender: 'employer',
          text: `您好！我是${job.contactName}，目前“${job.title}”正在招聘中，${job.salary}（${job.settlementMethod}），请问您方便什么时候上岗或沟通细节？`,
          timestamp: timeStr,
        },
      ],
    };

    setChats((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setPage('messages');
  };

  const handleStartChat = (job: JobListing) => {
    if (!loggedInPhone) {
      setPendingChatJob(job);
      setShowLoginModal(true);
      return;
    }
    openChatForJob(job);
  };

  const handleLoginSuccess = (phone: string) => {
    setLoggedInPhone(phone);
    try {
      localStorage.setItem(USER_PHONE_STORAGE_KEY, phone);
    } catch {
      // Ignore storage write errors
    }
    setShowLoginModal(false);
    if (pendingChatJob) {
      const targetJob = pendingChatJob;
      setPendingChatJob(null);
      openChatForJob(targetJob);
    }
  };

  const handleLogout = () => {
    setLoggedInPhone(null);
    setActiveThreadId(null);
    try {
      localStorage.removeItem(USER_PHONE_STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }
    if (page === 'messages') {
      setPage('find');
    }
    showToast('退出成功');
  };

  const handleSendMessage = (threadId: string, text: string) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const userMsg = {
      id: `msg-${Date.now()}`,
      sender: 'worker' as const,
      text,
      timestamp: timeStr,
    };

    setChats((prev) =>
      prev.map((thread) =>
        thread.id === threadId
          ? { ...thread, messages: [...thread.messages, userMsg] }
          : thread
      )
    );

    window.setTimeout(() => {
      const replyTime = new Date();
      const replyTimeStr = `${String(replyTime.getHours()).padStart(
        2,
        '0'
      )}:${String(replyTime.getMinutes()).padStart(2, '0')}`;

      let replyText =
        '收到，我们这边目前名额充足，您可以先核对岗位地点和薪资，也可以直接拨打电话联系报到。';
      if (text.includes('吃') || text.includes('住') || text.includes('结薪')) {
        replyText =
          '待遇和结薪方式均按岗位详情执行，准时结算不压工资，面试或上岗现场确认即可。';
      } else if (text.includes('今天') || text.includes('试工') || text.includes('面试')) {
        replyText =
          '今天白天随时可以过来，带好身份证原件到门口联系我带您参观车间/集合点。';
      }

      setChats((prev) =>
        prev.map((thread) =>
          thread.id === threadId
            ? {
                ...thread,
                messages: [
                  ...thread.messages,
                  {
                    id: `reply-${Date.now()}`,
                    sender: 'employer',
                    text: replyText,
                    timestamp: replyTimeStr,
                  },
                ],
              }
            : thread
        )
      );
    }, 550);
  };

  const pageTitleMap: Record<AppPage, string> = {
    home: '临沂直聘',
    hire: '我要招工',
    find: '我找工作',
    messages: '在线沟通',
  };

  const totalUnread = chats.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div className="min-h-dvh w-full bg-[#E6E1D6] flex items-center justify-center overflow-hidden">
      {/* 1080 * 1920 (9:16) Portrait Vertical Canvas */}
      <div className="@container relative w-full h-dvh sm:w-auto sm:h-dvh sm:aspect-[9/16] max-w-[1080px] max-h-[1920px] bg-[#F7F6F2] flex flex-col overflow-hidden sm:shadow-2xl sm:border-x sm:border-stone-300/80">
        {/* Top App Bar (<= 6.5% height) */}
        <header className="h-14 @[720px]:h-20 px-4 @[720px]:px-7 bg-white/95 backdrop-blur-md border-b border-stone-200 flex items-center justify-between gap-4 shrink-0 z-30">
          <div className="flex items-center gap-2 min-w-0">
            {page !== 'home' && page !== 'messages' ? (
              <button
                type="button"
                onClick={() => {
                  setActiveThreadId(null);
                  setPage('home');
                }}
                aria-label="返回首页"
                className="min-h-[44px] min-w-[44px] -ml-2 rounded-xl hover:bg-stone-100 flex items-center justify-center text-zinc-800 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 @[720px]:w-6 @[720px]:h-6" />
              </button>
            ) : null}
            <h1 className="text-base @[720px]:text-2xl font-bold tracking-tight text-zinc-900 whitespace-nowrap truncate">
              {pageTitleMap[page]}
            </h1>
          </div>

          <div className="shrink-0">
            {page === 'home' && (
              <div className="flex items-center gap-2">
                {loggedInPhone && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="min-h-[40px] @[720px]:min-h-[48px] px-3 @[720px]:px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs @[720px]:text-base font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4" />
                    <span>退出</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPage('messages')}
                  className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-[#1E40AF] text-white text-xs @[720px]:text-base font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5 @[720px]:w-4 @[720px]:h-4" />
                  <span>在线沟通</span>
                  {totalUnread > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#C2410C] text-[10px] @[720px]:text-xs leading-none tabular-nums">
                      {totalUnread}
                    </span>
                  )}
                </button>
              </div>
            )}
            {page === 'hire' && (
              <button
                type="button"
                onClick={() => handleNavigateFind('local')}
                className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-stone-100 text-zinc-800 text-xs @[720px]:text-base font-semibold hover:bg-stone-200 transition-colors whitespace-nowrap"
              >
                查看岗位
              </button>
            )}
            {page === 'find' && (
              <button
                type="button"
                onClick={() => handleNavigateHire('quick_local')}
                className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-[#1E40AF] text-white text-xs @[720px]:text-base font-semibold hover:bg-[#1E3A8A] transition-colors whitespace-nowrap"
              >
                去发布
              </button>
            )}
            {page === 'messages' && (
              <button
                type="button"
                onClick={() => handleNavigateFind('local')}
                className="min-h-[40px] @[720px]:min-h-[48px] px-3.5 @[720px]:px-5 rounded-xl bg-stone-100 text-zinc-800 text-xs @[720px]:text-base font-semibold hover:bg-stone-200 transition-colors whitespace-nowrap"
              >
                继续找活
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Viewport Content */}
        <main className="flex-1 overflow-y-auto vertical-scroll">
          {page === 'home' && (
            <HomePage
              banners={INITIAL_BANNERS}
              announcements={INITIAL_ANNOUNCEMENTS}
              jobs={jobs}
              bigScreenCount={INITIAL_BIG_SCREEN_SLIDES.length}
              onNavigateHire={handleNavigateHire}
              onNavigateFind={handleNavigateFind}
              onSelectNotice={setSelectedNotice}
              onOpenBigScreen={() => setBigScreenOpen(true)}
            />
          )}

          {page === 'hire' && (
            <HirePage
              activeTab={hireTab}
              onChangeTab={setHireTab}
              jobs={jobs}
              onPublishJob={handlePublishJob}
              onViewPublishedJob={handleViewPublishedJob}
            />
          )}

          {page === 'find' && (
            <FindJobPage
              activeTab={findTab}
              onChangeTab={setFindTab}
              jobs={jobs}
              onSelectJob={setSelectedJob}
              onStartChat={handleStartChat}
              loggedInPhone={loggedInPhone}
              onOpenLogin={() => {
                setPendingChatJob(null);
                setShowLoginModal(true);
              }}
              onLogout={handleLogout}
            />
          )}

          {page === 'messages' && (
            <MessagesPage
              threads={chats}
              activeThreadId={activeThreadId}
              onSelectThread={(id) => {
                setActiveThreadId(id);
                if (id) {
                  setChats((prev) =>
                    prev.map((c) =>
                      c.id === id ? { ...c, unreadCount: 0 } : c
                    )
                  );
                }
              }}
              onSendMessage={handleSendMessage}
              loggedInPhone={loggedInPhone}
              onOpenLogin={() => {
                setPendingChatJob(null);
                setShowLoginModal(true);
              }}
              onLogout={handleLogout}
            />
          )}
        </main>

        {/* Bottom Quick Navigation Bar: 首页 / 我要招工 / 我找工作 */}
        <nav
          aria-label="底部快捷导航栏"
          className="h-16 @[720px]:h-22 bg-white/95 backdrop-blur-md border-t border-stone-200 grid grid-cols-3 items-center shrink-0 z-30"
        >
          <button
            type="button"
            onClick={() => {
              setActiveThreadId(null);
              setPage('home');
            }}
            className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
              page === 'home'
                ? 'text-[#1E40AF] font-bold'
                : 'text-stone-500 hover:text-zinc-800 font-medium'
            }`}
          >
            <Home className="w-5 h-5 @[720px]:w-6 @[720px]:h-6" />
            <span className="text-[11px] @[720px]:text-sm whitespace-nowrap">
              首页
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigateHire(hireTab)}
            className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
              page === 'hire'
                ? 'text-[#1E40AF] font-bold'
                : 'text-stone-500 hover:text-zinc-800 font-medium'
            }`}
          >
            <PlusCircle className="w-5 h-5 @[720px]:w-6 @[720px]:h-6" />
            <span className="text-[11px] @[720px]:text-sm whitespace-nowrap">
              我要招工
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleNavigateFind(findTab)}
            className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
              page === 'find'
                ? 'text-[#1E40AF] font-bold'
                : 'text-stone-500 hover:text-zinc-800 font-medium'
            }`}
          >
            <Search className="w-5 h-5 @[720px]:w-6 @[720px]:h-6" />
            <span className="text-[11px] @[720px]:text-sm whitespace-nowrap">
              我找工作
            </span>
          </button>
        </nav>

        {/* Job Detail Modal Sheet scoped inside 1080x1920 frame */}
        <JobDetailSheet
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onStartChat={handleStartChat}
        />

        {/* Announcement Detail Centered Modal scoped inside 1080x1920 frame */}
        {selectedNotice && (
          <div
            onClick={() => setSelectedNotice(null)}
            className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 @[720px]:p-10"
            role="dialog"
            aria-modal="true"
            aria-label="公告详情"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[92%] @[720px]:max-w-[820px] bg-white rounded-2xl @[720px]:rounded-3xl max-h-[76%] flex flex-col shadow-2xl border border-stone-200/80 overflow-hidden"
            >
              <div className="px-5 py-4 @[720px]:px-8 @[720px]:py-6 border-b border-stone-100 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <div className="flex items-center gap-2 text-xs @[720px]:text-sm text-stone-500 mb-1.5">
                    <span className="font-semibold text-[#C2410C]">
                      {selectedNotice.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedNotice.department}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{selectedNotice.publishedAt}</span>
                  </div>
                  <h3 className="text-base @[720px]:text-2xl font-bold text-zinc-900 leading-snug">
                    {selectedNotice.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  aria-label="关闭公告"
                  className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 @[720px]:p-8 overflow-y-auto space-y-4 text-sm @[720px]:text-lg text-stone-700 leading-relaxed">
                {selectedNotice.content.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="p-4 @[720px]:p-6 border-t border-stone-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  className="w-full h-12 @[720px]:h-14 rounded-xl bg-zinc-900 text-white font-semibold text-sm @[720px]:text-lg hover:bg-zinc-800 transition-colors"
                >
                  我知道了
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Phone Verification Login Modal scoped inside 1080x1920 frame */}
        <PhoneLoginModal
          open={showLoginModal}
          onClose={() => {
            setShowLoginModal(false);
            setPendingChatJob(null);
          }}
          onLoginSuccess={handleLoginSuccess}
        />

        {/* Big Screen Display scoped strictly inside the 1080x1920 frame */}
        <BigScreenDisplay
          open={bigScreenOpen}
          slides={INITIAL_BIG_SCREEN_SLIDES}
          onExit={() => {
            setBigScreenOpen(false);
            setPage('home');
          }}
        />

        {/* Toast Notification scoped inside 1080x1920 frame */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="absolute top-20 @[720px]:top-24 left-1/2 -translate-x-1/2 z-[60] pointer-events-none px-4 py-2.5 @[720px]:px-6 @[720px]:py-3.5 rounded-xl bg-zinc-900/95 text-white shadow-xl border border-white/10 flex items-center gap-2 whitespace-nowrap backdrop-blur-md"
          >
            <CheckCircle2 className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-emerald-400 shrink-0" />
            <span className="text-xs @[720px]:text-base font-semibold">
              {toastMessage}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
