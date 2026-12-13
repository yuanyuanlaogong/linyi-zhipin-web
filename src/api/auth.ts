/**
 * 认证相关接口
 */
import { http } from './http';
import {
  AppLoginResult,
  SmsLoginRequest,
  SmsSendRequest,
} from './types';

/** 发送登录验证码 */
export function sendSmsCode(phone: string) {
  const body: SmsSendRequest = { phone };
  return http.post<void>('/app/auth/sms/send', body);
}

/** 短信验证码登录 */
export function smsLogin(phone: string, code: string, clientType = 1) {
  const body: SmsLoginRequest = { phone, code, clientType };
  return http.post<AppLoginResult>('/app/auth/sms/login', body);
}

/** 退出登录 */
export function logout() {
  return http.post<void>('/app/auth/logout');
}
