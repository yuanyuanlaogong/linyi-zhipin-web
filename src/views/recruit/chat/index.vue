<template>
  <div class="app-container">
    <el-row :gutter="16">
      <el-col :span="10">
        <el-card shadow="never">
          <template #header>
            <div class="clearfix">
              <span>沟通会话<span v-if="totalUnread > 0" style="color:#f56c6c;margin-left:6px">（{{ totalUnread > 99 ? '99+' : totalUnread }} 条未读）</span></span>
              <div style="float: right">
                <el-button link type="primary" icon="Download" @click="handleExport">导出</el-button>
                <el-button link type="primary" icon="Refresh" @click="getSessions">刷新</el-button>
              </div>
            </div>
          </template>
          <el-form :model="queryParams" :inline="true">
            <el-form-item><el-input v-model="queryParams.keyword" placeholder="标题/用工方/用户" clearable style="width: 180px" @keyup.enter="getSessions" /></el-form-item>
            <el-form-item><el-button type="primary" icon="Search" @click="getSessions">搜索</el-button></el-form-item>
          </el-form>
          <el-table v-loading="sessionLoading" :data="sessions" highlight-current-row height="520" @row-click="selectSession">
            <el-table-column label="招聘信息" prop="jobTitle" min-width="140" show-overflow-tooltip />
            <el-table-column label="用工方" prop="employerName" width="120" show-overflow-tooltip />
            <el-table-column label="最新消息" prop="latestMessageContent" min-width="150" show-overflow-tooltip />
            <el-table-column label="未读" width="76" align="center">
              <template #default="{ row }">
                <span v-if="unreadMap[row.sessionId] > 0" class="unread-badge">{{ unreadMap[row.sessionId] > 99 ? '99+' : unreadMap[row.sessionId] }}</span>
              </template>
            </el-table-column>
            <el-table-column label="时间" prop="latestMessageAt" width="150" align="center" />
          </el-table>
          <pagination v-show="sessionTotal > 0" :total="sessionTotal" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getSessions" />
        </el-card>
      </el-col>

      <el-col :span="14">
        <el-card shadow="never">
          <template #header>
            <div class="clearfix">
              <span>{{ currentSession ? '会话 #' + currentSession.sessionId + ' · ' + (currentSession.jobTitle || '') : '请选择左侧会话' }}</span>
              <el-tag v-if="currentSession" size="small" style="float:right">{{ labelOf(jobCategoryOptions, currentSession.jobCategory) }}</el-tag>
            </div>
          </template>
          <div ref="messageBox" class="message-box" v-loading="messageLoading">
            <div v-for="m in messages" :key="m._uid" class="message-item" :class="{ 'message-mine': m.senderType === 2 }">
              <div class="message-meta">{{ m.senderName || (m.senderType === 2 ? '客服' : '用户') }} · {{ formatTime(m.sentAt || m.createTime) }}</div>
              <div class="message-content">{{ m.content }}</div>
              <div v-if="m.status === 'sending'" class="message-status">发送中…</div>
              <div v-else-if="m.status === 'failed'" class="message-status message-failed">
                发送失败
                <el-button link type="primary" size="small" @click="retryMessage(m)">重试</el-button>
              </div>
            </div>
            <el-empty v-if="!messages.length && currentSession" description="暂无消息" :image-size="60" />
            <el-empty v-if="!currentSession" description="请选择一个会话查看消息" :image-size="80" />
          </div>
          <div class="message-send">
            <el-input v-model="sendContent" type="textarea" :rows="3" placeholder="输入客服消息，Ctrl+Enter 发送" :disabled="!currentSession" @keydown.ctrl.enter.prevent="sendMessage" />
            <div class="send-footer">
              <span class="send-hint">Ctrl + Enter 快捷发送</span>
              <el-button type="primary" :loading="sending" :disabled="!currentSession || !sendContent.trim()" @click="sendMessage">发送</el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="RecruitChat">
import { saveAs } from 'file-saver'
import { listChatSession, exportChatSession, listChatMessage, pollChatMessage, sendChatMessage } from '@/api/recruit/chat'

const { proxy } = getCurrentInstance()

// 后端会话 VO 没有未读数字段，前端用本地已读游标自行计算
const READ_MAP_KEY = 'linyi:admin:chat:read-map'
function getReadMap() {
  try {
    const raw = localStorage.getItem(READ_MAP_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result = {}
    for (const [k, v] of Object.entries(parsed)) {
      const n = Number(v)
      if (Number.isFinite(n) && n > 0) result[k] = n
    }
    return result
  } catch { return {} }
}
function setReadCursor(sessionId, messageId) {
  if (!sessionId || !messageId || messageId <= 0) return
  try {
    const map = getReadMap()
    const key = String(sessionId)
    if ((map[key] ?? 0) >= messageId) return
    map[key] = messageId
    localStorage.setItem(READ_MAP_KEY, JSON.stringify(map))
  } catch { /* ignore storage errors */ }
}

const jobCategoryOptions = [{ label: '国内', value: 1 }, { label: '出国', value: 2 }, { label: '零工', value: 3 }]
const labelOf = (list, v) => list.find(i => i.value === v)?.label ?? '-'

const sessions = ref([])
const sessionTotal = ref(0)
const sessionLoading = ref(true)
const unreadMap = ref({})
const totalUnread = computed(() => Object.values(unreadMap.value).reduce((sum, n) => sum + (Number(n) || 0), 0))
const queryParams = ref({ pageNum: 1, pageSize: 10, keyword: undefined, jobCategory: undefined })
const currentSession = ref(null)
const messages = ref([])
const messageLoading = ref(false)
const sendContent = ref('')
const sending = ref(false)
const lastMessageId = ref(0)
const messageBox = ref(null)
let pollTimer = null
let unreadTimer = null
const baseTitle = document.title.replace(/^\(\d+(\+)?\)\s*/, '')
watch(totalUnread, (n) => {
  document.title = n > 0 ? `(${n > 99 ? '99+' : n}) ${baseTitle}` : baseTitle
})

// 后端返回顺序不稳定，统一按 messageId 升序：旧消息在上、最新消息在下
function normalizeMessages(list) {
  return (Array.isArray(list) ? list : [])
    .slice()
    .sort((a, b) => Number(a.messageId) - Number(b.messageId))
    .map(m => ({ ...m, _uid: `srv-${m.messageId}` }))
}

function formatTime(value) {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
}

function getSessions() {
  sessionLoading.value = true
  // 后端仅支持 jobCategory 过滤，关键词在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.jobCategory !== undefined && queryParams.value.jobCategory !== '') params.jobCategory = queryParams.value.jobCategory
  listChatSession(params).then(res => {
    let rows = [...(res.rows || [])]
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) rows = rows.filter(r => [r.jobTitle, r.employerName, r.latestMessageContent].some(v => String(v ?? '').includes(kw)))
    // 有新消息的会话置顶，对齐主流客服工作台
    rows.sort((a, b) => new Date(b.latestMessageAt || 0) - new Date(a.latestMessageAt || 0))
    sessionTotal.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    sessions.value = rows.slice(start, start + queryParams.value.pageSize)
    sessionLoading.value = false
  }).catch(() => { sessionLoading.value = false })
}
function handleExport() {
  exportChatSession(queryParams.value).then(data => {
    saveAs(new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), '沟通会话.xlsx')
  }).catch(() => proxy.$modal.msgError('导出失败'))
}
function selectSession(row) {
  if (currentSession.value?.sessionId === row.sessionId) return
  currentSession.value = row
  const sid = Number(row.sessionId)
  const cursor = getReadMap()[String(sid)] ?? 0
  const latest = Number(row.latestMessageId) || 0
  if (latest) setReadCursor(sid, Math.max(latest, cursor))
  unreadMap.value = { ...unreadMap.value, [sid]: 0 }
  messages.value = []
  lastMessageId.value = 0
  loadMessages()
}
function loadMessages() {
  if (!currentSession.value) return
  messageLoading.value = true
  listChatMessage({ sessionId: currentSession.value.sessionId, pageSize: 100 }).then(res => {
    const data = res.data || {}
    const list = normalizeMessages(data.records || data.rows || [])
    messages.value = list
    lastMessageId.value = data.lastMessageId || list.at(-1)?.messageId || 0
    messageLoading.value = false
    scrollToBottom()
  }).catch(() => { messageLoading.value = false })
}
function pollMessages() {
  // 加载中或没有当前会话时跳过，避免与全量加载竞态
  if (!currentSession.value || messageLoading.value) return
  pollChatMessage(currentSession.value.sessionId, lastMessageId.value).then(res => {
    const data = res.data || {}
    const list = normalizeMessages(data.records || [])
    if (!list.length) return
    const existing = new Set(messages.value.map(m => m.messageId).filter(Boolean))
    const added = list.filter(m => !existing.has(m.messageId))
    if (added.length) {
      messages.value = [...messages.value, ...added]
      lastMessageId.value = data.lastMessageId || Math.max(lastMessageId.value, ...list.map(m => Number(m.messageId)))
      // 正在查看这个会话，收到的消息视为已读
      const sid = Number(currentSession.value?.sessionId) || 0
      const maxId = Math.max(lastMessageId.value, ...added.map(m => Number(m.messageId) || 0))
      if (sid && maxId) setReadCursor(sid, maxId)
      scrollToBottom()
    }
  }).catch(() => {})
}
// 全局未读扫描：管理员不在沟通页时也能发现用户新消息
function pollUnread() {
  listChatSession({ pageNum: 1, pageSize: 100 }).then(async res => {
    const rows = res.rows || res.data?.records || res.data?.rows || []
    if (!rows.length) return
    const readMap = getReadMap()
    const currentId = Number(currentSession.value?.sessionId) || 0
    const next = {}
    const tasks = []
    for (const s of rows) {
      const sid = Number(s.sessionId)
      if (!sid) continue
      const cursor = readMap[String(sid)] ?? 0
      const latest = Number(s.latestMessageId) || 0
      if (sid === currentId) {
        // 正在查看的会话收到即已读，推进游标避免退出后误报
        if (latest) setReadCursor(sid, latest)
        next[sid] = 0
        continue
      }
      // 只统计用户（senderType=1）发来的消息；会话 VO 缺字段时交给消息详情判断
      const senderType = Number(s.latestSenderType)
      const fromUser = Number.isNaN(senderType) || senderType === 1
      if (!fromUser || latest <= cursor) {
        next[sid] = 0
        continue
      }
      tasks.push(
        listChatMessage({ sessionId: sid, pageSize: 50 })
          .then(msgRes => {
            const d = msgRes.data || {}
            const list = d.records || d.rows || []
            const count = list.filter(m => Number(m.messageId) > cursor && Number(m.senderType) === 1).length
            next[sid] = Math.max(count, 1)
          })
          .catch(() => { next[sid] = 1 })
      )
    }
    await Promise.all(tasks)
    unreadMap.value = next
  }).catch(() => {})
}
function scrollToBottom() {
  nextTick(() => { if (messageBox.value) messageBox.value.scrollTop = messageBox.value.scrollHeight })
}
function sendMessage() {
  const content = sendContent.value.trim()
  if (!currentSession.value || !content || sending.value) return

  // 乐观上屏：先显示自己的消息，避免等待接口时界面无反馈
  const tempUid = `local-${Date.now()}`
  messages.value = [...messages.value, {
    _uid: tempUid,
    senderType: 2,
    senderName: '客服',
    content,
    sentAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }),
    status: 'sending'
  }]
  sendContent.value = ''
  sending.value = true
  scrollToBottom()

  sendChatMessage(currentSession.value.sessionId, content).then(res => {
    const data = res.data || res || {}
    const messageId = data.messageId
    messages.value = messages.value.map(m => m._uid === tempUid ? {
      ...m,
      ...(messageId ? { messageId, _uid: `srv-${messageId}` } : {}),
      status: 'sent'
    } : m)
    if (messageId) {
      lastMessageId.value = Math.max(lastMessageId.value, Number(messageId))
      if (currentSession.value?.sessionId) setReadCursor(currentSession.value.sessionId, Number(messageId))
    }
    sending.value = false
    // 只刷新会话列表的最新消息摘要，不重载消息框，避免闪烁
    getSessions()
  }).catch(() => {
    messages.value = messages.value.map(m => m._uid === tempUid ? { ...m, status: 'failed' } : m)
    sending.value = false
    proxy.$modal.msgError('发送失败，请重试')
  })
}
function retryMessage(msg) {
  messages.value = messages.value.filter(m => m._uid !== msg._uid)
  sendContent.value = msg.content
  nextTick(() => sendMessage())
}

// 消息数量变化时自动滚动，覆盖对方消息到达与本地发送两种场景
watch(() => messages.value.length, () => scrollToBottom())

onMounted(() => {
  getSessions()
  pollUnread()
  pollTimer = setInterval(pollMessages, 5000)
  unreadTimer = setInterval(pollUnread, 8000)
})
onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  if (unreadTimer) clearInterval(unreadTimer)
})
</script>

<style scoped>
.unread-badge { display: inline-block; min-width: 18px; height: 18px; line-height: 18px; padding: 0 5px; border-radius: 9px; background: #f56c6c; color: #fff; font-size: 11px; font-weight: 700; }
.message-box { height: 480px; overflow-y: auto; padding: 10px 14px; background: #f7f8fa; border-radius: 4px; }
.message-item { margin-bottom: 14px; display: flex; flex-direction: column; align-items: flex-start; }
.message-mine { align-items: flex-end; }
.message-meta { font-size: 12px; color: #909399; margin-bottom: 4px; }
.message-content { max-width: 85%; padding: 8px 12px; background: #fff; border-radius: 6px; line-height: 1.5; word-break: break-all; }
.message-mine .message-content { background: var(--el-color-primary-light-9); }
.message-status { font-size: 12px; color: #909399; margin-top: 4px; }
.message-failed { color: #f56c6c; }
.message-send { margin-top: 12px; }
.send-footer { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; }
.send-hint { font-size: 12px; color: #a8abb2; }
</style>
