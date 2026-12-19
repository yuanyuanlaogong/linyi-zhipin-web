/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { AppChatMessageVo } from './api/types';
import {
  AUTH_EXPIRED_EVENT,
  ApiError,
  clearToken,
  getToken,
} from './api/http';
import { logout as apiLogout } from './api/auth';
import {
  fetchSessionByJob,
  fetchSessionPage,
  fetchMessagePage,
  getChatReadMap,
  markMessageRead,
  pollMessages,
  sendMessage as apiSendMessage,
  setChatReadCursor,
  clearChatReadMap,
} from './api/chat';
import { fetchAdList, fetchNoticePage, fetchNoticeDetail, fetchSplashCurrent, fetchBigScreenPage } from './api/content';
import { fetchJobPage, fetchJobDetail } from './api/job';
import { adVoToBanner, noticeListVoToAnnouncement, noticeDetailVoToAnnouncement, jobListVoToJobListing, jobDetailVoToJobListing, bigScreenVoToSlide } from './api/transform';
import { FIND_TAB_TO_JOB_CATEGORY, FIND_TAB_TO_REGION_TYPE } from './api/mappings';
import { INITIAL_BIG_SCREEN_SLIDES } from './data/seedData';
import {
  AnnouncementItem,
  AppPage,
  BannerItem,
  BigScreenSlide,
  ChatMessage,
  ChatThread,
  FindTab,
  HireTab,
  JobListing,
} from './types/recruitment';

const USER_PHONE_STORAGE_KEY = 'linyi_zhipin_user_phone_v1';

/** 空闲自动登出时长（毫秒）。一体机公共终端多人共用，避免上一位用户的信息泄露。 */
const IDLE_LOGOUT_MS = 90_000;

function formatMsgTime(sentAt: string | undefined | null): string {
  if (!sentAt) return '';
  const d = new Date(sentAt);
  if (Number.isNaN(d.getTime())) return sentAt;
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/** 后端 VO -> 前端消息；显式按 messageId 升序，保证旧消息在上、新消息在下 */
function toChatMessages(records: AppChatMessageVo[] = []): ChatThread['messages'] {
  return records
    .slice()
    .sort((a, b) => Number(a.messageId) - Number(b.messageId))
    .map((m) => ({
      id: `m-${m.messageId}`,
      sender: m.senderType === 1 ? ('worker' as const) : ('employer' as const),
      text: m.content,
      timestamp: formatMsgTime(m.sentAt),
    }));
}

/** 取消息列表中的最大 messageId，作为增量轮询游标 */
function maxMessageId(records: AppChatMessageVo[] = []): number {
  return records.reduce((max, m) => Math.max(max, Number(m.messageId) || 0), 0);
}

export default function App() {
  const [page, setPage] = useState<AppPage>('home');
  const [hireTab, setHireTab] = useState<HireTab>('quick_local');
  const [findTab, setFindTab] = useState<FindTab>('local');
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<AnnouncementItem | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  // 登录态由启动探活决定，不直接信任 localStorage，避免 token 已失效却显示已登录
  const [loggedInPhone, setLoggedInPhone] = useState<string | null>(null);
  // 有本地 token 时先校验再放行操作，避免校验期间误判为未登录
  const [authChecking, setAuthChecking] = useState(() => !!getToken());
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingChatJob, setPendingChatJob] = useState<JobListing | null>(null);
  const [bigScreenOpen, setBigScreenOpen] = useState(false);
  const [splash, setSplash] = useState<{ imageUrl: string; durationSec: number; allowSkip: boolean } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [chats, setChats] = useState<ChatThread[]>([]);
  // 轮询回调读取最新会话数据，避免把 chats 放进依赖导致定时器反复重建
  const chatsRef = useRef<ChatThread[]>([]);
  useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);
  // 全局轮询读取当前会话，避免把 activeThreadId 放进依赖导致定时器反复重建
  const activeThreadRef = useRef<string | null>(null);
  useEffect(() => {
    activeThreadRef.current = activeThreadId;
  }, [activeThreadId]);
  // Banner 完全由后台数据驱动，不再使用前端写死的图片
  const [banners, setBanners] = useState<BannerItem[]>([]);
  // 公告完全由后台数据驱动；后台无公告时展示空态，不再回退到前端写死的默认值
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  // 大屏展示数据由后台接口驱动，后端不可用时回退到本地示例
  const [bigScreenSlides, setBigScreenSlides] = useState<BigScreenSlide[]>(
    INITIAL_BIG_SCREEN_SLIDES
  );

  // 从后端加载 Banner 与公告（首次进入）
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ads = await fetchAdList();
        // 完全按后台返回的广告展示（含空数组），不再回退到前端写死的 Banner
        if (!cancelled && Array.isArray(ads)) {
          setBanners(ads.map(adVoToBanner));
        }
      } catch {
        // 后端不可用时保持空数组，首页展示"暂无广告位"空态
      }
      try {
        const noticePage = await fetchNoticePage({ pageNum: 1, pageSize: 10 });
        if (!cancelled && Array.isArray(noticePage.records)) {
          // 含空数组：后台清空公告后，前端同步清空，不展示旧默认值
          setAnnouncements(noticePage.records.map(noticeListVoToAnnouncement));
        }
      } catch {
        // 后端不可用时保持空数组，展示“暂无公告”
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 从后端加载启动页（首次进入）
  useEffect(() => {
    let cancelled = false;
    fetchSplashCurrent()
      .then((splashVo) => {
        if (!cancelled && splashVo && splashVo.imageUrl) {
          setSplash({
            imageUrl: splashVo.imageUrl,
            durationSec: splashVo.durationSec || 3,
            allowSkip: splashVo.allowSkip !== false,
          });
        }
      })
      .catch(() => {
        // 无启动页或后端不可用时忽略
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 从后端加载大屏展示数据（首次进入）
  useEffect(() => {
    let cancelled = false;
    fetchBigScreenPage({ pageNum: 1, pageSize: 20 })
      .then((pageResult) => {
        if (cancelled) return;
        const records = pageResult?.records ?? [];
        if (records.length > 0) {
          // 仅保留「展示中」的记录（status=0），隐藏（status=1）过滤；按 sortOrder 升序
          const slides = records
            .filter((vo) => vo.status !== 1)
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map(bigScreenVoToSlide);
          if (slides.length > 0) {
            setBigScreenSlides(slides);
          }
        }
      })
      .catch(() => {
        // 后端不可用时保持本地示例大屏数据
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 启动页自动关闭计时
  useEffect(() => {
    if (!splash) return;
    const sec = Math.max(1, Math.min(splash.durationSec, 15));
    const timer = window.setTimeout(() => {
      setSplash(null);
    }, sec * 1000);
    return () => window.clearTimeout(timer);
  }, [splash]);

  // 从后端加载招聘岗位（每次进入 find / hire 前或首次）
  const loadJobs = async (tab?: FindTab) => {
    setJobsLoading(true);
    try {
      const allJobs: JobListing[] = [];
      const tabs: FindTab[] = ['local', 'out_of_town', 'overseas', 'temporary'];
      for (const t of tabs) {
        if (tab && t !== tab) continue;
        const params: Record<string, unknown> = {
          pageNum: 1,
          pageSize: 50,
          jobCategory: FIND_TAB_TO_JOB_CATEGORY[t],
        };
        const regionType = FIND_TAB_TO_REGION_TYPE[t];
        if (regionType !== undefined) {
          params.regionType = regionType;
        }
        try {
          const page = await fetchJobPage(params as never);
          allJobs.push(...page.records.map(jobListVoToJobListing));
        } catch {
          // 单个分类失败不影响其他分类
        }
      }
      setJobs(allJobs);
      // 列表接口不返回后台配置项，异步补拉详情里的在线沟通/隐私标记，
      // 不阻塞首屏；拿到后仅覆盖这两个字段，卡片按钮随即与后台一致。
      void patchJobFlags(allJobs);
    } finally {
      setJobsLoading(false);
    }
  };

  /** 用详情接口补齐列表未返回的后台开关（在线沟通、手机号脱敏） */
  const patchJobFlags = async (list: JobListing[]) => {
    if (list.length === 0) return;
    let cursor = 0;
    const patches: Record<string, Partial<JobListing>> = {};
    const workers = Array.from({ length: 4 }, async () => {
      while (cursor < list.length) {
        const job = list[cursor++];
        const id = Number(job.id);
        if (!Number.isFinite(id) || id <= 0) continue;
        try {
          const detail = await fetchJobDetail(id);
          const full = jobDetailVoToJobListing(detail);
          patches[job.id] = {
            onlineChatEnabled: full.onlineChatEnabled,
            hidePhonePartial: full.hidePhonePartial,
          };
        } catch {
          // 单条详情失败不影响其他岗位
        }
      }
    });
    await Promise.all(workers);
    if (Object.keys(patches).length === 0) return;
    setJobs((prev) =>
      prev.map((j) => (patches[j.id] ? { ...j, ...patches[j.id] } : j))
    );
  };

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // 发布成功后重新从后端拉取对应分类列表
  const handlePublishSuccess = (tab: FindTab) => {
    loadJobs(tab);
  };

  const handleViewPublishedJob = (job: JobListing, targetTab: FindTab) => {
    setFindTab(targetTab);
    setPage('find');
    setSelectedJob(job);
  };

  // 点击公告时拉取详情（列表接口不含正文）
  const handleSelectNotice = (notice: AnnouncementItem) => {
    setSelectedNotice(notice);
    const numericId = Number(notice.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    fetchNoticeDetail(numericId)
      .then((detail) => {
        setSelectedNotice(noticeDetailVoToAnnouncement(detail));
      })
      .catch(() => {
        // 详情拉取失败时保留列表数据
      });
  };

  // 点击岗位时拉取详情（列表接口不含正文）
  const handleSelectJob = (job: JobListing) => {
    setSelectedJob(job);
    const numericId = Number(job.id);
    if (!Number.isFinite(numericId) || numericId <= 0) return;
    fetchJobDetail(numericId)
      .then((detail) => {
        setSelectedJob(jobDetailVoToJobListing(detail));
      })
      .catch(() => {
        // 详情拉取失败时保留列表数据
      });
  };

  const openChatForJob = async (job: JobListing) => {
    // 同一岗位只允许一条会话，重复点击或刷新后重新进入都复用已有记录，
    // 避免列表里出现两条重复会话（刷新后才被后端数据合并成一条）。
    const matched = chatsRef.current.find((c) => c.jobId === job.id);
    if (matched) {
      setActiveThreadId(matched.id);
      setPage('messages');
      return;
    }

    const numericJobId = Number(job.id);
    if (!Number.isFinite(numericJobId) || numericJobId <= 0) {
      return;
    }

    try {
      // 1. 获取/创建会话
      const session = await fetchSessionByJob(numericJobId);
      // 后端该接口是「按岗位查询会话」，新岗位可能返回 data:null。
      // 此时先建本地会话，首次发消息时由 /message/send 真正创建并回传 sessionId。
      const sessionId =
        session && Number.isFinite(Number(session.sessionId))
          ? Number(session.sessionId)
          : 0;

      // 2. 拉取历史消息（本地新会话无需拉取）
      let messages: ChatThread['messages'] = [];
      let lastMessageId = 0;
      if (sessionId > 0) {
        try {
          const msgPage = await fetchMessagePage({
            sessionId,
            pageSize: 50,
          });
          messages = toChatMessages(msgPage.records);
          lastMessageId = maxMessageId(msgPage.records);
        } catch {
          // 无历史消息
        }
      }

      const targetId = `chat-${sessionId > 0 ? sessionId : `local-${numericJobId}`}`;
      // 后端会话可能已被全局轮询先加载进来，命中时直接复用，不再追加重复条目
      const alreadyLoaded = chatsRef.current.find(
        (c) => c.id === targetId || (sessionId > 0 && c.sessionId === sessionId)
      );
      if (alreadyLoaded) {
        setActiveThreadId(alreadyLoaded.id);
        setPage('messages');
        return;
      }

      const newThread: ChatThread = {
        id: targetId,
        jobId: job.id,
        sessionId,
        lastMessageId,
        jobTitle: session?.jobTitle || job.title,
        employerName: session?.employerName || `${job.contactName} · ${job.companyName}`,
        contactPhone: job.contactPhone,
        salary: job.salary,
        location: job.location,
        unreadCount: 0,
        messages,
      };

      setChats((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
      setPage('messages');
    } catch (err) {
      console.error('[chat] 打开沟通会话失败:', err);
      if (err instanceof ApiError && err.code === 401) {
        // 401 已由 http 层清 token 并广播，这里只负责引导重新登录
        setPendingChatJob(job);
        setShowLoginModal(true);
        showToast('登录状态已失效，请重新验证手机号');
        return;
      }
      showToast(
        err instanceof Error && err.message
          ? err.message
          : '沟通通道暂不可用，请稍后重试'
      );
    }
  };

  const handleStartChat = (job: JobListing) => {
    if (authChecking) {
      showToast('正在验证登录状态，请稍后再试');
      return;
    }
    if (!loggedInPhone) {
      setPendingChatJob(job);
      setShowLoginModal(true);
      return;
    }
    openChatForJob(job);
  };

  const handleLoginSuccess = (phone: string) => {
    setAuthChecking(false);
    setLoggedInPhone(phone);
    try {
      localStorage.setItem(USER_PHONE_STORAGE_KEY, phone);
    } catch {
      // Ignore storage write errors
    }
    setShowLoginModal(false);
    // 登录后加载会话列表
    loadSessions();
    if (pendingChatJob) {
      const targetJob = pendingChatJob;
      setPendingChatJob(null);
      openChatForJob(targetJob);
    }
  };

  // 从后端加载会话列表
  const loadSessions = async () => {
    try {
      const page = await fetchSessionPage({ pageNum: 1, pageSize: 50 });
      const readMap = getChatReadMap();
      const threads: ChatThread[] = (page.records ?? []).map((s) => ({
        id: `chat-${s.sessionId}`,
        jobId: String(s.jobId),
        sessionId: s.sessionId,
        lastMessageId: Number(s.latestMessageId) || 0,
        jobTitle: s.jobTitle,
        employerName: s.employerName,
        contactPhone: '',
        salary: '',
        location: '',
        // 优先用后端 unreadCount；老后端无该字段时回退本地已读游标估算
        unreadCount:
          typeof s.unreadCount === 'number'
            ? s.unreadCount
            : (Number.isNaN(Number(s.latestSenderType)) ||
                Number(s.latestSenderType) === 2) &&
              Number(s.latestMessageId) > (readMap[String(s.sessionId)] ?? 0)
              ? 1
              : 0,
        messages: [],
      }));
      if (threads.length > 0) {
        setChats(threads);
      }
    } catch {
      // 忽略会话加载失败
    }
  };

  // 启动校验：有本地 token 时先探活，失效则由请求层清 token 并广播
  useEffect(() => {
    if (!getToken()) {
      setAuthChecking(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        await fetchSessionPage({ pageNum: 1, pageSize: 1 });
        if (cancelled) return;
        const cachedPhone = localStorage.getItem(USER_PHONE_STORAGE_KEY);
        if (cachedPhone) setLoggedInPhone(cachedPhone);
        await loadSessions();
      } catch {
        // 401 已由 http 层清理并广播；其他网络错误保留本地登录态
        if (!cancelled) setLoggedInPhone(null);
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 任意请求 401 时统一重置登录态并清空本地敏感数据
  useEffect(() => {
    const handleExpired = () => {
      clearToken();
      clearChatReadMap();
      try {
        localStorage.removeItem(USER_PHONE_STORAGE_KEY);
      } catch {
        // Ignore storage remove errors
      }
      setLoggedInPhone(null);
      setPendingChatJob(null);
      setAuthChecking(false);
      setChats([]);
      setActiveThreadId(null);
      setSelectedJob(null);
      setSelectedNotice(null);
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, []);

  // 会话打开期间增量轮询，让对方消息自动到达（主流 IM 的标准体验）
  const activeSessionId =
    chats.find((c) => c.id === activeThreadId)?.sessionId ?? 0;
  useEffect(() => {
    if (!activeThreadId || !loggedInPhone || !activeSessionId) return;

    const timer = window.setInterval(async () => {
      const current = chatsRef.current.find((c) => c.id === activeThreadId);
      if (!current?.sessionId) return;
      try {
        const result = await pollMessages({
          sessionId: current.sessionId,
          afterMessageId: current.lastMessageId ?? 0,
        });
        const records = result.records ?? [];
        if (!records.length) return;
        setChats((prev) =>
          prev.map((c) => {
            if (c.id !== activeThreadId) return c;
            const existing = new Set(c.messages.map((m) => m.id));
            const added = toChatMessages(records).filter(
              (m) => !existing.has(m.id)
            );
            return {
              ...c,
              messages: added.length ? [...c.messages, ...added] : c.messages,
              lastMessageId: Math.max(
                c.lastMessageId ?? 0,
                Number(result.lastMessageId) || maxMessageId(records)
              ),
            };
          })
        );
        // 正在看这个会话，收到的消息视为已读，避免退出后又被算成未读
        const latest = Math.max(
          Number(result.lastMessageId) || 0,
          maxMessageId(records)
        );
        if (latest > 0 && current.sessionId) {
          setChatReadCursor(current.sessionId, latest);
          void markMessageRead(current.sessionId, latest).catch(() => {
            // 已读上报失败不影响本地展示
          });
        }
      } catch {
        // 轮询失败静默重试，不打断用户
      }
    }, 5000);

    return () => window.clearInterval(timer);
  }, [activeThreadId, loggedInPhone, activeSessionId]);

  // 全局未读提醒：不在对话页时也扫描全部会话，发现对方新消息就亮角标
  useEffect(() => {
    if (!loggedInPhone || authChecking) return;
    let stopped = false;
    let inFlight = false;

    const tick = async () => {
      if (stopped || inFlight) return;
      inFlight = true;
      try {
        const page = await fetchSessionPage({ pageNum: 1, pageSize: 50 });
        if (stopped) return;
        const sessions = page.records ?? [];
        if (!sessions.length) return;

        const readMap = getChatReadMap();
        const activeId = activeThreadRef.current;
        const unreadByKey: Record<string, number> = {};

        for (const s of sessions) {
          const key = `chat-${s.sessionId}`;
          const latest = Number(s.latestMessageId) || 0;

          if (key === activeId) {
            // 正在看这个会话：收到即已读，推进游标避免退出后误报
            setChatReadCursor(s.sessionId, latest);
            void markMessageRead(s.sessionId, latest).catch(() => {
              // 已读上报失败不影响本地展示
            });
            unreadByKey[key] = 0;
            continue;
          }
          // 优先使用后端返回的真实未读数；老后端无该字段时回退本地游标估算
          if (typeof s.unreadCount === 'number') {
            unreadByKey[key] = s.unreadCount;
            continue;
          }
          const cursor = readMap[String(s.sessionId)] ?? 0;
          const senderType = Number(s.latestSenderType);
          const fromOther = Number.isNaN(senderType) || senderType === 2;
          if (!fromOther || latest <= cursor) {
            unreadByKey[key] = 0;
            continue;
          }
          unreadByKey[key] = 1;
          if (stopped) return;
        }

        // 本地占位会话在首次发消息后已拿到真实 sessionId：后端会话接管它，
        // 同时把当前打开的会话 id 切过去，避免列表里留下两条相同会话
        const backendSessionIds = new Set(
          sessions.map((s) => Number(s.sessionId))
        );
        const staleLocalIds = new Set(
          chatsRef.current
            .filter(
              (c) =>
                c.id.startsWith('chat-local-') &&
                c.sessionId &&
                backendSessionIds.has(Number(c.sessionId))
            )
            .map((c) => c.id)
        );
        if (staleLocalIds.size > 0) {
          const activeLocal = chatsRef.current.find(
            (c) => staleLocalIds.has(c.id) && c.id === activeThreadRef.current
          );
          if (activeLocal?.sessionId) {
            setActiveThreadId(`chat-${activeLocal.sessionId}`);
          }
        }

        setChats((prev) => {
          const byId = new Map(prev.map((c) => [c.id, c]));
          const merged: ChatThread[] = sessions.map((s) => {
            const key = `chat-${s.sessionId}`;
            // 兼容本地占位会话：首次发消息后才拿到 sessionId，消息要带到后端会话上
            const old =
              byId.get(key) ||
              prev.find((c) => c.sessionId && c.sessionId === s.sessionId);
            return {
              id: key,
              jobId: String(s.jobId),
              sessionId: s.sessionId,
              lastMessageId: Math.max(
                old?.lastMessageId ?? 0,
                Number(s.latestMessageId) || 0
              ),
              jobTitle: s.jobTitle || old?.jobTitle || '',
              employerName: s.employerName || old?.employerName || '',
              contactPhone: old?.contactPhone || '',
              salary: old?.salary || '',
              location: old?.location || '',
              unreadCount: unreadByKey[key] ?? 0,
              messages: old?.messages ?? [],
            };
          });
          // 保留本地新建、后端尚未创建会话的条目
          for (const c of prev) {
            if (staleLocalIds.has(c.id)) continue;
            if (!(c.id in unreadByKey)) merged.push(c);
          }
          return merged;
        });
      } catch {
        // 全局轮询失败静默重试，不打断用户
      } finally {
        inFlight = false;
      }
    };

    void tick();
    const timer = window.setInterval(tick, 8000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [loggedInPhone, authChecking]);

  // 清空本地持久化数据（token、手机号、聊天已读游标），登出 / 空闲退出统一入口
  const clearAllLocalData = useCallback(() => {
    clearToken();
    clearChatReadMap();
    try {
      localStorage.removeItem(USER_PHONE_STORAGE_KEY);
    } catch {
      // Ignore storage remove errors
    }
  }, []);

  // 清空内存中的用户态，回到未登录的首页
  const resetUserState = useCallback(() => {
    setLoggedInPhone(null);
    setActiveThreadId(null);
    setPendingChatJob(null);
    setSelectedJob(null);
    setSelectedNotice(null);
    setChats([]);
    setShowLoginModal(false);
    setBigScreenOpen(false);
    setPage('home');
  }, []);

  const performLogout = useCallback(
    (opts?: { silent?: boolean }) => {
      // 调用后端登出（尽力而为，失败不阻塞）
      apiLogout().catch(() => {});
      clearAllLocalData();
      resetUserState();
      if (!opts?.silent) {
        showToast('已安全退出，本地信息已清除');
      }
    },
    [clearAllLocalData, resetUserState, showToast]
  );

  // 供 onClick / onLogout 直接使用的无参登出函数
  const handleLogout = useCallback(() => {
    performLogout();
  }, [performLogout]);

  // 空闲自动登出：监听用户交互，超时无操作则登出并清空本地数据
  // 仅已登录时生效；大屏展示 / 启动页期间不触发（这些是无人值守的自动轮播画面）
  useEffect(() => {
    if (!loggedInPhone || authChecking) return;
    if (bigScreenOpen || splash) return;

    let timer = window.setTimeout(() => {
      performLogout({ silent: true });
      showToast('长时间未操作，已自动退出并清除本地信息');
    }, IDLE_LOGOUT_MS);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        performLogout({ silent: true });
        showToast('长时间未操作，已自动退出并清除本地信息');
      }, IDLE_LOGOUT_MS);
    };

    // 覆盖点击、触摸、键盘、滚轮等所有交互
    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'keydown',
      'wheel',
      'touchstart',
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, resetTimer, { passive: true })
    );

    return () => {
      window.clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [loggedInPhone, authChecking, bigScreenOpen, splash, performLogout, showToast]);

  const handleSendMessage = async (threadId: string, text: string) => {
    const thread = chats.find((t) => t.id === threadId);
    if (!thread) return;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    // 本地乐观消息：真实 id 由后端返回后替换，避免轮询重复拉取自己刚发的消息
    const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const userMsg: ChatMessage = {
      id: localId,
      sender: 'worker',
      text,
      timestamp: timeStr,
      sending: true,
    };

    setChats((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, messages: [...t.messages, userMsg] }
          : t
      )
    );

    // 本地 mock 岗位无后端会话，直接标记为已发送
    const numericJobId = Number(thread.jobId);
    if (!Number.isFinite(numericJobId) || numericJobId <= 0) {
      setChats((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === localId ? { ...m, sending: false } : m
                ),
              }
            : t
        )
      );
      return;
    }

    try {
      const result = await apiSendMessage(numericJobId, text);
      if (result?.messageId && thread.sessionId) {
        setChatReadCursor(thread.sessionId, result.messageId);
      }
      setChats((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t;
          const realId = result?.messageId ? `m-${result.messageId}` : null;
          // 轮询可能抢在发送响应之前把同一条消息按真实 id 追加进来。
          // 这里按 id 去重后再替换乐观消息，避免一条消息显示成两条（刷新后才合并）。
          const base = t.messages.filter(
            (m) => m.id !== localId && (!realId || m.id !== realId)
          );
          const optimistic = t.messages.find((m) => m.id === localId);
          const polled = realId
            ? t.messages.find((m) => m.id === realId)
            : undefined;
          const messages = optimistic
            ? [
                ...base,
                {
                  ...optimistic,
                  ...(polled ? { timestamp: polled.timestamp } : {}),
                  id: realId ?? optimistic.id,
                  sending: false,
                },
              ]
            : base;
          return {
            ...t,
            // 首次发消息时后端可能才创建会话，回填 sessionId
            sessionId: result?.sessionId || t.sessionId,
            lastMessageId: Math.max(
              t.lastMessageId ?? 0,
              Number(result?.messageId) || 0
            ),
            messages,
          };
        })
      );
    } catch (err) {
      console.error('[chat] 发送消息失败:', err);
      setChats((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === localId
                    ? { ...m, sending: false, failed: true }
                    : m
                ),
              }
            : t
        )
      );
      showToast(
        err instanceof Error && err.message
          ? err.message
          : '消息发送失败，请稍后重试'
      );
    }
  };

  const pageTitleMap: Record<AppPage, string> = {
    home: '临沂直聘',
    hire: '我要招工',
    find: '我找工作',
    messages: '在线沟通',
  };

  const totalUnread = chats.reduce((sum, c) => sum + c.unreadCount, 0);

  // 标签页标题也带未读提示，切到别的标签也能看到
  const baseTitleRef = useRef(
    typeof document !== 'undefined'
      ? document.title.replace(/^\(\d+(\+)?\)\s*/, '')
      : '临沂直聘'
  );
  useEffect(() => {
    document.title =
      totalUnread > 0
        ? `(${totalUnread > 99 ? '99+' : totalUnread}) ${baseTitleRef.current}`
        : baseTitleRef.current;
  }, [totalUnread]);

  return (
    <div className="min-h-dvh w-full bg-[#E6E1D6] flex items-center justify-center overflow-hidden">
      {/* Responsive canvas: fills the viewport on tablets / kiosk screens.
          Container queries (@[720px]) inside scale typography and spacing up
          automatically once the canvas is wide enough. */}
      <div className="@container relative w-full h-dvh bg-[#F7F6F2] flex flex-col overflow-hidden">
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

          <div className="shrink-0 flex items-center gap-2">
            {page !== 'home' && totalUnread > 0 && (
              <button
                type="button"
                onClick={() => setPage('messages')}
                aria-label={`在线沟通，${totalUnread} 条未读消息`}
                className="relative min-h-[40px] min-w-[40px] rounded-xl bg-[#1E40AF] text-white flex items-center justify-center hover:bg-[#1E3A8A] transition-colors"
              >
                <MessageSquare className="w-4 h-4 @[720px]:w-5 @[720px]:h-5" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C2410C] text-white text-[10px] leading-[18px] text-center tabular-nums">
                  {totalUnread > 99 ? '99+' : totalUnread}
                </span>
              </button>
            )}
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
                      {totalUnread > 99 ? '99+' : totalUnread}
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
              banners={banners}
              announcements={announcements}
              jobs={jobs}
              bigScreenCount={bigScreenSlides.length}
              onNavigateHire={handleNavigateHire}
              onNavigateFind={handleNavigateFind}
              onSelectNotice={handleSelectNotice}
              onOpenBigScreen={() => setBigScreenOpen(true)}
            />
          )}

          {page === 'hire' && (
            <HirePage
              activeTab={hireTab}
              onChangeTab={setHireTab}
              jobs={jobs}
              onPublishJob={handlePublishJob}
              onPublishSuccess={handlePublishSuccess}
              onViewPublishedJob={handleViewPublishedJob}
            />
          )}

          {page === 'find' && (
            <FindJobPage
              activeTab={findTab}
              onChangeTab={setFindTab}
              jobs={jobs}
              jobsLoading={jobsLoading}
              onSelectJob={handleSelectJob}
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
                  const thread = chatsRef.current.find((c) => c.id === id);
                  if (thread?.sessionId) {
                    setChatReadCursor(thread.sessionId, thread.lastMessageId ?? 0);
                    void markMessageRead(
                      thread.sessionId,
                      thread.lastMessageId ?? 0
                    ).catch(() => {
                      // 已读上报失败不影响本地展示
                    });
                  }
                  // 每次进入会话都拉取最新消息（含历史 + 增量），避免「消息已加载过」后
                  // 对方新发的消息在列表页只亮角标、进入会话却看不到最新内容的 bug
                  if (thread && thread.sessionId) {
                    fetchMessagePage({
                      sessionId: thread.sessionId,
                      pageSize: 50,
                    })
                      .then((msgPage) => {
                        const fresh = toChatMessages(msgPage.records);
                        const cursor = maxMessageId(msgPage.records);
                        setChats((prev) =>
                          prev.map((c) => {
                            if (c.id !== id) return c;
                            // 按 id 去重合并，保留本地乐观消息（如刚发送、发送中）
                            const existing = new Set(c.messages.map((m) => m.id));
                            const added = fresh.filter((m) => !existing.has(m.id));
                            return {
                              ...c,
                              messages: added.length
                                ? [...c.messages, ...added].sort((a, b) => {
                                    const ia = Number(a.id.replace(/^m-/, ''));
                                    const ib = Number(b.id.replace(/^m-/, ''));
                                    // 本地乐观消息无数字 id，排在已落库消息之前
                                    if (Number.isNaN(ia)) return -1;
                                    if (Number.isNaN(ib)) return 1;
                                    return ia - ib;
                                  })
                                : c.messages,
                              lastMessageId: cursor,
                            };
                          })
                        );
                      })
                      .catch(() => {
                        // 忽略加载失败
                      });
                  }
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
                {(selectedNotice.content.length > 0
                  ? selectedNotice.content
                  : [selectedNotice.summary]
                ).map((para, idx) => (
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
          slides={bigScreenSlides}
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

        {/* 启动页遮罩（如有配置） */}
        {splash && (
          <div
            onClick={() => splash.allowSkip && setSplash(null)}
            className="absolute inset-0 z-[70] bg-zinc-900 flex items-center justify-center"
            role="presentation"
          >
            <img
              src={splash.imageUrl}
              alt="启动页"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            {splash.allowSkip && (
              <button
                type="button"
                onClick={() => setSplash(null)}
                className="absolute top-8 right-6 @[720px]:top-12 @[720px]:right-10 min-h-[40px] px-4 rounded-full bg-black/45 text-white text-xs @[720px]:text-sm font-semibold backdrop-blur-sm hover:bg-black/60 transition-colors"
              >
                跳过
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
