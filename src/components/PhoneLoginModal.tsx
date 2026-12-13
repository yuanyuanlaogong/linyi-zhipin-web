import React, { useEffect, useState } from 'react';
import { LockKeyhole, Smartphone, X } from 'lucide-react';
import { maskPhoneMiddle } from '../utils/phone';
import { sendSmsCode, smsLogin } from '../api/auth';
import { setToken } from '../api/http';

interface PhoneLoginModalProps {
  open: boolean;
  onClose: () => void;
  onLoginSuccess: (phone: string) => void;
}

export const PhoneLoginModal: React.FC<PhoneLoginModalProps> = ({
  open,
  onClose,
  onLoginSuccess,
}) => {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setError(null);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  if (!open) return null;

  const handleSendCode = async () => {
    setError(null);
    const trimmed = phone.trim();
    if (!/^1[3-9]\d{9}$/.test(trimmed)) {
      setError('请输入正确的 11 位手机号码');
      return;
    }

    setSending(true);
    try {
      await sendSmsCode(trimmed);
      setCodeSent(true);
      setCountdown(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : '验证码发送失败，请稍后重试');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedPhone = phone.trim();
    const trimmedCode = code.trim();

    if (!/^1[3-9]\d{9}$/.test(trimmedPhone)) {
      setError('请输入正确的 11 位手机号码');
      return;
    }
    if (!codeSent) {
      setError('请先点击获取短信验证码');
      return;
    }
    if (!/^\d{6}$/.test(trimmedCode)) {
      setError('请输入 6 位数字验证码');
      return;
    }

    setSubmitting(true);
    try {
      const result = await smsLogin(trimmedPhone, trimmedCode, 1);
      if (result.token) {
        setToken(result.token);
      }
      setPhone('');
      setCode('');
      setCodeSent(false);
      setCountdown(0);
      onLoginSuccess(result.phone || trimmedPhone);
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5 @[720px]:p-10"
      role="dialog"
      aria-modal="true"
      aria-label="手机号验证登录"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[92%] @[720px]:max-w-[680px] bg-white rounded-2xl @[720px]:rounded-3xl shadow-2xl border border-stone-200/80 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 @[720px]:px-8 @[720px]:py-6 border-b border-stone-100 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base @[720px]:text-2xl font-bold text-zinc-900">
              手机号验证登录
            </h3>
            <p className="text-xs @[720px]:text-base text-stone-500 mt-1">
              为保障招工双方沟通真实有效，请先验证手机号后开始在线沟通
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭登录弹窗"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 rounded-full hover:bg-stone-100 flex items-center justify-center text-stone-500 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="p-5 @[720px]:p-8 space-y-4 @[720px]:space-y-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs @[720px]:text-base text-red-700 font-medium"
            >
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs @[720px]:text-base font-semibold text-zinc-800">
              手机号码
            </label>
            <div className="relative">
              <Smartphone className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                maxLength={11}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="请输入 11 位手机号码"
                className="w-full h-12 @[720px]:h-14 pl-10 @[720px]:pl-12 pr-4 rounded-xl border border-stone-200 text-sm @[720px]:text-lg tabular-nums focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs @[720px]:text-base font-semibold text-zinc-800">
              短信验证码
            </label>
            <div className="flex items-center gap-2.5">
              <div className="relative flex-1">
                <LockKeyhole className="w-4 h-4 @[720px]:w-5 @[720px]:h-5 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6 位数字验证码"
                  className="w-full h-12 @[720px]:h-14 pl-10 @[720px]:pl-12 pr-3 rounded-xl border border-stone-200 text-sm @[720px]:text-lg tabular-nums focus:outline-none focus:border-[#1E40AF]"
                />
              </div>
              <button
                type="button"
                disabled={countdown > 0 || sending}
                onClick={handleSendCode}
                className="min-h-[48px] @[720px]:min-h-[56px] px-4 @[720px]:px-6 rounded-xl bg-stone-100 hover:bg-stone-200 disabled:bg-stone-100 disabled:text-stone-400 text-xs @[720px]:text-base font-semibold text-[#1E40AF] whitespace-nowrap shrink-0 transition-colors tabular-nums"
              >
                {sending
                  ? '发送中...'
                  : countdown > 0
                    ? `${countdown}s 后重发`
                    : '获取验证码'}
              </button>
            </div>
          </div>

          {codeSent && (
            <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs @[720px]:text-sm text-[#1E40AF]">
              <span>验证码已发送至 {maskPhoneMiddle(phone)}，请查收短信</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 @[720px]:h-14 rounded-xl bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:bg-[#1E40AF]/60 text-white font-bold text-sm @[720px]:text-lg transition-colors"
          >
            {submitting ? '登录中...' : '登录并继续沟通'}
          </button>
        </form>
      </div>
    </div>
  );
};
