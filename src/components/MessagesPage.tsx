import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  LogOut,
  MessageSquare,
  Send,
  Smartphone,
} from 'lucide-react';
import { ChatThread } from '../types/recruitment';
import { maskPhoneMiddle } from '../utils/phone';

interface MessagesPageProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string | null) => void;
  onSendMessage: (threadId: string, text: string) => void;
  loggedInPhone: string | null;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const QUICK_INQUIRIES = [
  '请问这个岗位现在还招人吗？',
  '包吃住吗，具体怎么结薪？',
  '我在临沂本地，今天能过去看厂试工吗？',
];

export const MessagesPage: React.FC<MessagesPageProps> = ({
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  loggedInPhone,
  onOpenLogin,
  onLogout,
}) => {
  const [draft, setDraft] = useState('');
  const messageListRef = useRef<HTMLDivElement | null>(null);
  const messageCount =
    threads.find((t) => t.id === activeThreadId)?.messages.length ?? 0;

  // 新消息到达后自动滚到底部，始终看到最新对话
  useLayoutEffect(() => {
    const el = messageListRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeThreadId, messageCount]);

  if (!loggedInPhone) {
    return (
      <div className="px-4 @[720px]:px-8 pt-10 pb-8">
        <div className="rounded-2xl @[720px]:rounded-3xl bg-white border border-stone-200 p-7 @[720px]:p-10 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#1E40AF]/10 text-[#1E40AF] flex items-center justify-center mx-auto">
            <Smartphone className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base @[720px]:text-2xl font-bold text-zinc-900">
              请先登录手机号
            </h2>
            <p className="text-xs @[720px]:text-base text-stone-500">
              填写手机号并完成短信验证码验证后，即可查看沟通记录并与招工方在线联系
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="min-h-[48px] @[720px]:min-h-[56px] px-7 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] text-white text-sm @[720px]:text-lg font-semibold transition-colors"
          >
            立即验证登录
          </button>
        </div>
      </div>
    );
  }

  const maskedPhone = maskPhoneMiddle(loggedInPhone);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    onSendMessage(activeThread.id, draft.trim());
    setDraft('');
  };

  if (activeThread) {
    return (
      <div className="flex flex-col h-full">
        {/* Chat Thread Header */}
        <div className="px-4 py-3 @[720px]:px-6 @[720px]:py-4 bg-white border-b border-stone-200 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectThread(null)}
            aria-label="返回沟通列表"
            className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-stone-100 flex items-center justify-center text-zinc-700 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-sm @[720px]:text-lg font-bold text-zinc-900 truncate">
              {activeThread.employerName}
            </div>
            <div className="text-xs @[720px]:text-sm text-stone-500 truncate tabular-nums">
              {activeThread.jobTitle} · {activeThread.salary} · {maskPhoneMiddle(activeThread.contactPhone)}
            </div>
          </div>
        </div>

        {/* Message List */}
        <div
          ref={messageListRef}
          className="flex-1 overflow-y-auto px-4 py-4 @[720px]:px-6 @[720px]:py-6 space-y-3.5"
        >
          <div className="text-center text-xs text-stone-400">
            工作地点：{activeThread.location}
          </div>

          {activeThread.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.sender === 'worker' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 @[720px]:px-5 @[720px]:py-3.5 text-xs @[720px]:text-base leading-relaxed ${
                  msg.sender === 'worker'
                    ? 'bg-[#1E40AF] text-white rounded-br-sm'
                    : 'bg-white border border-stone-200 text-zinc-900 rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>
              <span
                className={`text-[11px] mt-1 tabular-nums px-1 ${
                  msg.failed ? 'text-red-500' : 'text-stone-400'
                }`}
              >
                {msg.failed ? '发送失败' : msg.sending ? '发送中…' : msg.timestamp}
              </span>
            </div>
          ))}
        </div>

        {/* Quick inquiry shortcuts + input bar */}
        <div className="bg-white border-t border-stone-200 p-3 @[720px]:p-5 space-y-2.5 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {QUICK_INQUIRIES.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSendMessage(activeThread.id, q)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-sm text-zinc-800 whitespace-nowrap shrink-0 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="输入想咨询的工作细节（如上岗时间、食宿）..."
              className="flex-1 h-12 @[720px]:h-14 px-4 rounded-xl bg-stone-50 border border-stone-200 text-sm @[720px]:text-base focus:outline-none focus:border-[#1E40AF]"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="发送消息"
              className="min-h-[48px] min-w-[48px] @[720px]:min-h-[56px] @[720px]:px-6 px-4 rounded-xl bg-[#1E40AF] disabled:bg-stone-300 text-white font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Send className="w-4 h-4 @[720px]:w-5 @[720px]:h-5" />
              <span className="hidden @[720px]:inline">发送</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 @[720px]:px-8 pt-4 @[720px]:pt-6 pb-8 space-y-4">
      <div className="rounded-xl bg-white border border-stone-200 px-3.5 py-2.5 @[720px]:px-5 @[720px]:py-3.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 text-xs @[720px]:text-base text-zinc-800 font-medium tabular-nums">
          <Smartphone className="w-4 h-4 text-[#1E40AF] shrink-0" />
          <span className="truncate">当前账号：{maskedPhone}</span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[36px] @[720px]:min-h-[42px] px-3 @[720px]:px-4 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs @[720px]:text-sm font-semibold text-zinc-700 flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>退出账号</span>
        </button>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-base @[720px]:text-xl font-bold text-zinc-900">
          在线沟通记录
        </h2>
        <span className="text-xs @[720px]:text-sm text-stone-500 tabular-nums">
          共 {threads.length} 条会话
        </span>
      </div>

      {threads.length === 0 ? (
        <div className="rounded-2xl bg-white border border-stone-200 p-8 text-center space-y-2">
          <MessageSquare className="w-8 h-8 text-stone-300 mx-auto" />
          <div className="text-sm font-semibold text-zinc-800">
            暂无在线沟通记录
          </div>
          <p className="text-xs text-stone-500">
            在“我找工作”页面点击岗位卡片的“在线沟通”，即可直接与招工方对话
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-stone-200 divide-y divide-stone-100 overflow-hidden">
          {threads.map((thread) => {
            const lastMsg = thread.messages[thread.messages.length - 1];
            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => onSelectThread(thread.id)}
                className="w-full text-left px-4 py-3.5 @[720px]:px-6 @[720px]:py-5 hover:bg-stone-50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm @[720px]:text-lg font-bold text-zinc-900 truncate">
                      {thread.employerName}
                    </span>
                    <span className="text-xs text-stone-400 tabular-nums shrink-0">
                      {lastMsg?.timestamp}
                    </span>
                  </div>
                  <div className="text-xs @[720px]:text-sm text-[#1E40AF] font-medium truncate mt-0.5">
                    {thread.jobTitle} · {thread.salary}
                  </div>
                  <p className="text-xs @[720px]:text-base text-stone-600 truncate mt-1">
                    {lastMsg?.text}
                  </p>
                </div>
                {thread.unreadCount > 0 && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#C2410C] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {thread.unreadCount > 99 ? '99+' : thread.unreadCount}
                  </span>
                )}
                <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
