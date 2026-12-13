<template>
  <div class="app-container">
    <el-row :gutter="16">
      <el-col :span="10">
        <el-card shadow="never">
          <template #header>
            <div class="clearfix">
              <span>沟通会话</span>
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
            <div v-for="m in messages" :key="m.messageId" class="message-item" :class="{ 'message-mine': m.senderType === 2 }">
              <div class="message-meta">{{ m.senderName || (m.senderType === 2 ? '客服' : '用户') }} · {{ m.sentAt || m.createTime || '' }}</div>
              <div class="message-content">{{ m.content }}</div>
            </div>
            <el-empty v-if="!messages.length && currentSession" description="暂无消息" :image-size="60" />
            <el-empty v-if="!currentSession" description="请选择一个会话查看消息" :image-size="80" />
          </div>
          <div class="message-send">
            <el-input v-model="sendContent" type="textarea" :rows="3" placeholder="输入客服消息，Ctrl+Enter 发送" :disabled="!currentSession" @keydown.ctrl.enter.prevent="sendMessage" />
            <el-button type="primary" style="margin-top:8px" :loading="sending" :disabled="!currentSession || !sendContent" @click="sendMessage">发送</el-button>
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
const jobCategoryOptions = [{ label: '国内', value: 1 }, { label: '出国', value: 2 }, { label: '零工', value: 3 }]
const labelOf = (list, v) => list.find(i => i.value === v)?.label ?? '-'

const sessions = ref([])
const sessionTotal = ref(0)
const sessionLoading = ref(true)
const queryParams = ref({ pageNum: 1, pageSize: 10, keyword: undefined, jobCategory: undefined })
const currentSession = ref(null)
const messages = ref([])
const messageLoading = ref(false)
const sendContent = ref('')
const sending = ref(false)
const lastMessageId = ref(0)
const messageBox = ref(null)
let pollTimer = null

function getSessions() {
  sessionLoading.value = true
  // 后端仅支持 jobCategory 过滤，关键词在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.jobCategory !== undefined && queryParams.value.jobCategory !== '') params.jobCategory = queryParams.value.jobCategory
  listChatSession(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) rows = rows.filter(r => [r.jobTitle, r.employerName, r.latestMessageContent].some(v => String(v ?? '').includes(kw)))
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
  messages.value = []
  lastMessageId.value = 0
  loadMessages()
}
function loadMessages() {
  if (!currentSession.value) return
  messageLoading.value = true
  listChatMessage({ sessionId: currentSession.value.sessionId, pageSize: 100 }).then(res => {
    const data = res.data || {}
    const list = data.records || data.rows || []
    messages.value = Array.isArray(list) ? list.slice().reverse() : []
    lastMessageId.value = data.lastMessageId || (messages.value.at(-1)?.messageId || 0)
    messageLoading.value = false
    scrollToBottom()
  }).catch(() => { messageLoading.value = false })
}
function pollMessages() {
  if (!currentSession.value) return
  pollChatMessage(currentSession.value.sessionId, lastMessageId.value).then(res => {
    const data = res.data || {}
    const list = data.records || []
    if (list.length) {
      messages.value = messages.value.concat(list)
      lastMessageId.value = data.lastMessageId || list.at(-1).messageId
      scrollToBottom()
    }
  }).catch(() => {})
}
function scrollToBottom() {
  nextTick(() => { if (messageBox.value) messageBox.value.scrollTop = messageBox.value.scrollHeight })
}
function sendMessage() {
  if (!currentSession.value || !sendContent.value || sending.value) return
  sending.value = true
  sendChatMessage(currentSession.value.sessionId, sendContent.value).then(() => {
    sendContent.value = ''
    sending.value = false
    loadMessages()
    getSessions()
  }).catch(() => { sending.value = false })
}

onMounted(() => { getSessions(); pollTimer = setInterval(pollMessages, 5000) })
onUnmounted(() => { if (pollTimer) clearInterval(pollTimer) })
</script>

<style scoped>
.message-box { height: 480px; overflow-y: auto; padding: 10px 14px; background: #f7f8fa; border-radius: 4px; }
.message-item { margin-bottom: 14px; display: flex; flex-direction: column; align-items: flex-start; }
.message-mine { align-items: flex-end; }
.message-meta { font-size: 12px; color: #909399; margin-bottom: 4px; }
.message-content { max-width: 85%; padding: 8px 12px; background: #fff; border-radius: 6px; line-height: 1.5; word-break: break-all; }
.message-mine .message-content { background: var(--el-color-primary-light-9); }
.message-send { margin-top: 12px; }
</style>
