<template>
  <div class="app-container dashboard">
    <!-- 顶部欢迎横幅 -->
    <div class="welcome-banner">
      <div class="welcome-inner">
        <div class="welcome-left">
          <div class="welcome-title">{{ greeting }}，{{ nickName }}</div>
          <div class="welcome-desc">欢迎回来，一起看看直聘平台今天的运营情况吧</div>
        </div>
        <div class="welcome-right">
          <div class="welcome-date">{{ dateText }}</div>
          <div v-if="cutoff" class="welcome-update">数据更新于 {{ cutoff }}</div>
        </div>
      </div>
      <span class="banner-circle c1"></span>
      <span class="banner-circle c2"></span>
      <span class="banner-circle c3"></span>
    </div>

    <el-skeleton v-if="loading" :rows="5" animated />

    <template v-else>
      <!-- 第一行：2 列 KPI 汇总 -->
      <div class="kpi-row">
        <div class="kpi-card" @click="go('/member/list')">
          <div class="kpi-head">
            <span class="kpi-label">平台注册用户</span>
            <el-icon class="kpi-icon blue"><User /></el-icon>
          </div>
          <div class="kpi-value">{{ formatNum(overview.totalUserCount) }}</div>
          <div class="kpi-foot">
            <span>累计注册用户规模</span>
            <span class="kpi-up">日新增 +{{ overview.todayNewUserCount ?? 0 }}</span>
          </div>
        </div>

        <div class="kpi-card" @click="go('/recruit/job')">
          <div class="kpi-head">
            <span class="kpi-label">招工条数</span>
            <el-icon class="kpi-icon blue"><Briefcase /></el-icon>
          </div>
          <div class="kpi-value">
            {{ totalJobs }} <span class="kpi-unit">条</span>
          </div>
          <div class="kpi-foot kpi-split">
            <span>国内 {{ overview.domesticPublishedCount ?? 0 }} 条</span>
            <span aria-hidden="true">·</span>
            <span>国外 {{ overview.overseasPublishedCount ?? 0 }} 条</span>
            <span aria-hidden="true">·</span>
            <span>临时工 {{ overview.tempPublishedCount ?? 0 }} 条</span>
          </div>
        </div>
      </div>

      <!-- 第二行：趋势图 + 业务板块分布 -->
      <div class="chart-row">
        <div class="panel chart-panel">
          <div class="panel-head">
            <div>
              <div class="panel-title">新增招工条数与平台注册用户数量趋势</div>
              <div class="panel-sub">统计各周期新增招工条数（左轴）与平台累计注册用户数量（右轴）变化</div>
            </div>
            <div class="range-switch">
              <span class="range-btn" :class="{ active: days === 7 }" @click="setRange(7)">近 7 日</span>
              <span class="range-btn" :class="{ active: days === 30 }" @click="setRange(30)">近 30 日</span>
            </div>
          </div>

          <div class="chart-legend">
            <span><i class="lg lg-bar"></i>新增招工条数（条）</span>
            <span><i class="lg lg-line"></i>平台注册用户数量（人）</span>
          </div>

          <div ref="chartRef" class="trend-chart"></div>
        </div>

        <div class="panel mix-panel">
          <div class="panel-title">招工业务板块分布</div>
          <div class="panel-sub">点击对应模块快速进入管理列表</div>

          <div class="mix-list">
            <div
              v-for="item in mixCards"
              :key="item.key"
              class="mix-item"
              @click="go(item.target)"
            >
              <div class="mix-row">
                <span class="mix-label">
                  <el-icon class="mix-icon"><component :is="item.icon" /></el-icon>
                  {{ item.label }}
                </span>
                <span class="mix-count">{{ item.count }} 条</span>
              </div>
              <div class="mix-bar">
                <div class="mix-bar-fill" :class="'fill-' + item.theme" :style="{ width: item.pct + '%' }"></div>
              </div>
            </div>
          </div>

          <div class="mix-quick">
            <div class="quick-btn" @click="go('/comm/messages')">
              <span>历史沟通记录</span>
              <el-icon><TopRight /></el-icon>
            </div>
            <div class="quick-btn" @click="go('/marketing/splash')">
              <span>启动页配置</span>
              <el-icon><TopRight /></el-icon>
            </div>
          </div>
        </div>
      </div>

      <!-- 第三行：最新消息 + 最新公告 -->
      <div class="list-row">
        <div class="panel list-panel">
          <div class="panel-head">
            <span class="panel-title">最新在线沟通消息</span>
            <el-button link type="primary" @click="go('/comm/messages')">查看全部消息</el-button>
          </div>
          <div class="list-body">
            <el-empty v-if="!latestMessages.length" description="暂无消息" :image-size="50" />
            <div v-else class="msg-list">
              <div v-for="m in latestMessages" :key="m.messageId" class="msg-item" @click="go('/comm/messages')">
                <div class="msg-main">
                  <div class="msg-top">
                    <span class="msg-name">{{ m.userNickname || '用户' }}</span>
                    <span class="msg-phone">{{ m.userPhone }}</span>
                    <span class="msg-dot">·</span>
                    <span class="msg-job">{{ m.jobTitle || labelOfJobCategory(m.jobCategory) }}</span>
                  </div>
                  <div class="msg-content">{{ m.content }}</div>
                </div>
                <div class="msg-time">{{ (m.sentAt || '').slice(5, 16) }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="panel list-panel">
          <div class="panel-head">
            <span class="panel-title">公告栏最新动态</span>
            <el-button link type="primary" @click="go('/notice/list')">管理公告栏</el-button>
          </div>
          <div class="list-body">
            <el-empty v-if="!latestNotices.length" description="暂无公告" :image-size="50" />
            <div v-else class="notice-list">
              <div v-for="n in latestNotices" :key="n.noticeId" class="notice-item" @click="go('/notice/list')">
                <div class="notice-main">
                  <div class="notice-top">
                    <el-icon class="notice-icon"><Bell /></el-icon>
                    <span class="notice-title">{{ n.noticeTitle }}</span>
                  </div>
                  <div class="notice-meta">
                    <span>{{ labelOfNoticeType(n.noticeType) }}</span>
                    <span class="msg-dot">·</span>
                    <span class="notice-time">{{ (n.noticeTime || '').slice(0, 10) }}</span>
                    <template v-if="n.isPinned">
                      <span class="msg-dot">·</span>
                      <span class="notice-pin">置顶</span>
                    </template>
                  </div>
                </div>
                <span class="notice-status">展示中</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup name="Index">
import { getDashboardOverview } from '@/api/recruit/dashboard'
import useUserStore from '@/store/modules/user'
import * as echarts from 'echarts'
import { useRouter } from 'vue-router'
import { User, Briefcase, OfficeBuilding, MapLocation, Clock, Bell, TopRight } from '@element-plus/icons-vue'

const { proxy } = getCurrentInstance()
const router = useRouter()
const userStore = useUserStore()

const nickName = computed(() => userStore.nickName || '管理员')
const days = ref(7)
const loading = ref(true)
const overview = ref({})
const now = ref(new Date())
const chartRef = ref(null)
let chartInstance = null

const trends = computed(() => Array.isArray(overview.value?.trends) ? overview.value.trends : [])
const latestNotices = computed(() => Array.isArray(overview.value?.latestNotices) ? overview.value.latestNotices : [])
const cutoff = computed(() => overview.value?.statisticsCutoff || '')

// 最新消息：按 sessionId 去重，每个会话取最新一条
const latestMessages = computed(() => {
  const list = Array.isArray(overview.value?.latestMessages) ? overview.value.latestMessages : []
  const seen = new Map()
  list.forEach(m => { if (!seen.has(m.sessionId)) seen.set(m.sessionId, m) })
  return Array.from(seen.values()).slice(0, 4)
})

const totalJobs = computed(() =>
  (overview.value?.domesticPublishedCount ?? 0) +
  (overview.value?.overseasPublishedCount ?? 0) +
  (overview.value?.tempPublishedCount ?? 0)
)

const greeting = computed(() => {
  const h = now.value.getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})
const dateText = computed(() => {
  const d = now.value
  const week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()]
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 ${week}`
})

const mixCards = computed(() => {
  const d = overview.value || {}
  const total = totalJobs.value || 1
  return [
    { key: 'domestic', label: '国内招聘信息', count: d.domesticPublishedCount ?? 0, theme: 'blue', icon: 'OfficeBuilding', target: '/recruit/job' },
    { key: 'overseas', label: '国外劳务项目', count: d.overseasPublishedCount ?? 0, theme: 'indigo', icon: 'MapLocation', target: '/recruit/job' },
    { key: 'temp', label: '临时工 / 日结零工', count: d.tempPublishedCount ?? 0, theme: 'green', icon: 'Clock', target: '/recruit/job' }
  ].map(item => ({ ...item, pct: Math.round((item.count / total) * 100) }))
})

const labelOfJobCategory = (v) => ({ 1: '国内招聘', 2: '出国劳务', 3: '临时工' })[v] || ''
const labelOfNoticeType = (v) => ({ 1: '系统通知', 2: '招工政策', 3: '重要公告' })[v] || '公告'
const formatNum = (v) => (v ?? 0).toLocaleString()
const go = (path) => router.push(path)

function setRange(d) {
  if (d === days.value) return
  days.value = d
  // 切换范围会重新 loading，v-if 会卸载图表 DOM，先销毁旧实例
  if (chartInstance) { chartInstance.dispose(); chartInstance = null }
  loadOverview()
}

function loadOverview() {
  loading.value = true
  getDashboardOverview(days.value).then(res => {
    overview.value = res.data || {}
    now.value = new Date()
    loading.value = false
    nextTick(() => renderChart())
  }).catch(() => { overview.value = {}; loading.value = false; nextTick(() => renderChart()) })
}

function renderChart() {
  if (!chartRef.value) return
  if (!chartInstance) {
    chartInstance = echarts.init(chartRef.value)
  }
  const list = trends.value
  const dates = list.map(t => String(t.statDate || '').slice(5))
  const jobs = list.map(t => t.newJobCount ?? 0)
  const users = list.map(t => t.newUserCount ?? 0)

  chartInstance.setOption({
    grid: { left: 48, right: 56, top: 30, bottom: 28 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { show: false },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: { lineStyle: { color: '#c0c4cc' } },
      axisLabel: { color: '#909399', fontSize: 11 }
    },
    yAxis: [
      {
        type: 'value',
        name: '招工条数',
        nameTextStyle: { color: '#909399', fontSize: 11 },
        minInterval: 1,
        axisLabel: { color: '#909399', fontSize: 11 },
        splitLine: { lineStyle: { type: 'dashed', color: '#e4e7ed' } }
      },
      {
        type: 'value',
        name: '注册用户',
        nameTextStyle: { color: '#909399', fontSize: 11 },
        minInterval: 1,
        axisLabel: { color: '#909399', fontSize: 11 },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '新增招工条数',
        type: 'bar',
        barWidth: 24,
        itemStyle: { color: '#409eff', borderRadius: [3, 3, 0, 0] },
        data: jobs
      },
      {
        name: '新增注册用户',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 7,
        lineStyle: { width: 2, color: '#67c23a' },
        itemStyle: { color: '#67c23a' },
        data: users
      }
    ]
  })
}

function handleResize() {
  if (chartInstance) chartInstance.resize()
}

onMounted(() => {
  loadOverview()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (chartInstance) { chartInstance.dispose(); chartInstance = null }
})
</script>

<style scoped>
.dashboard { padding-bottom: 8px; }

/* 欢迎横幅 */
.welcome-banner {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  background: linear-gradient(120deg, #2b6cb0 0%, #3b5bdb 45%, #7048a8 100%);
  color: #fff;
  padding: 28px 32px;
  margin-bottom: 20px;
}
.welcome-inner { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px; }
.welcome-title { font-size: 24px; font-weight: 700; letter-spacing: 0.5px; }
.welcome-desc { margin-top: 10px; font-size: 14px; opacity: 0.85; }
.welcome-right { text-align: right; }
.welcome-date { font-size: 16px; font-weight: 600; }
.welcome-update { margin-top: 8px; font-size: 12px; opacity: 0.8; }
.banner-circle { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, 0.1); }
.banner-circle.c1 { width: 220px; height: 220px; right: -40px; top: -90px; }
.banner-circle.c2 { width: 140px; height: 140px; right: 120px; bottom: -80px; }
.banner-circle.c3 { width: 80px; height: 80px; left: 42%; top: -40px; }

/* KPI 卡片 */
.kpi-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 16px; }
.kpi-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
  padding: 20px;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.kpi-card:hover { border-color: var(--el-color-primary-light-5); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06); }
.kpi-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.kpi-label { font-size: 13px; color: var(--el-text-color-regular); }
.kpi-icon { font-size: 20px; }
.kpi-icon.blue { color: var(--el-color-primary); }
.kpi-value { font-size: 32px; font-weight: 700; line-height: 1.2; color: var(--el-text-color-primary); }
.kpi-unit { font-size: 14px; font-weight: 400; color: var(--el-text-color-secondary); }
.kpi-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 8px; font-size: 12px; color: var(--el-text-color-secondary); }
.kpi-split { justify-content: flex-start; gap: 8px; }
.kpi-up { color: var(--el-color-success); font-weight: 600; }

/* 面板 */
.panel {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
  margin-bottom: 16px;
  overflow: hidden;
}
.panel-head { display: flex; align-items: flex-start; justify-content: space-between; padding: 16px 20px; border-bottom: 1px solid var(--el-border-color-lighter); flex-wrap: wrap; gap: 12px; }
.panel-title { font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); }
.panel-sub { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 4px; }

/* 趋势图 */
.chart-row { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; }
.chart-panel { min-width: 0; }
.range-switch { display: flex; gap: 4px; background: var(--el-fill-color-light); border-radius: 6px; padding: 3px; }
.range-btn { padding: 4px 14px; font-size: 12px; border-radius: 4px; cursor: pointer; color: var(--el-text-color-regular); transition: all 0.2s; }
.range-btn.active { background: var(--el-bg-color); color: var(--el-text-color-primary); box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); }
.chart-legend { display: flex; gap: 20px; padding: 14px 20px 0; font-size: 12px; color: var(--el-text-color-regular); }
.chart-legend span { display: flex; align-items: center; gap: 6px; }
.lg { display: inline-block; }
.lg-bar { width: 10px; height: 10px; border-radius: 2px; background: #409eff; }
.lg-line { width: 16px; height: 3px; background: #67c23a; }
.trend-chart { width: 100%; height: 300px; padding: 4px 8px 8px; }

/* 板块分布 */
.mix-panel { padding: 20px; }
.mix-panel .panel-sub { margin-bottom: 20px; }
.mix-list { display: flex; flex-direction: column; gap: 20px; }
.mix-item { cursor: pointer; }
.mix-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
.mix-label { display: flex; align-items: center; gap: 8px; font-weight: 500; color: var(--el-text-color-primary); }
.mix-icon { font-size: 15px; color: var(--el-text-color-secondary); }
.mix-count { color: var(--el-text-color-regular); }
.mix-bar { height: 8px; background: var(--el-fill-color-light); border-radius: 4px; overflow: hidden; }
.mix-bar-fill { height: 100%; border-radius: 4px; transition: width 0.4s ease; }
.fill-blue { background: #409eff; }
.fill-indigo { background: #6366f1; }
.fill-green { background: #67c23a; }

.mix-quick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--el-border-color-lighter); }
.quick-btn { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; font-size: 12px; color: var(--el-text-color-regular); background: var(--el-fill-color-light); border-radius: 6px; cursor: pointer; transition: background 0.2s; }
.quick-btn:hover { background: var(--el-fill-color); }

/* 列表 */
.list-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.list-body { padding: 6px 20px 14px; }
.msg-list, .notice-list { max-height: 320px; overflow-y: auto; }
.msg-item, .notice-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 0; cursor: pointer; border-bottom: 1px solid var(--el-border-color-lighter); }
.msg-item:last-child, .notice-item:last-child { border-bottom: none; }
.msg-item:hover, .notice-item:hover { background: var(--el-fill-color-lighter); }
.msg-main, .notice-main { min-width: 0; flex: 1; }
.msg-top { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.msg-name { font-weight: 600; color: var(--el-text-color-primary); }
.msg-phone { font-family: monospace; color: var(--el-text-color-regular); }
.msg-dot { color: var(--el-text-color-placeholder); }
.msg-job { color: var(--el-text-color-regular); }
.msg-content { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.msg-time { flex-shrink: 0; font-family: monospace; font-size: 12px; color: var(--el-text-color-placeholder); }
.notice-top { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.notice-icon { color: var(--el-text-color-secondary); flex-shrink: 0; }
.notice-title { font-weight: 500; color: var(--el-text-color-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.notice-meta { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--el-text-color-secondary); margin-top: 4px; padding-left: 24px; }
.notice-pin { color: var(--el-color-primary); font-weight: 500; }
.notice-status { flex-shrink: 0; font-size: 12px; color: var(--el-color-success); }

/* 响应式 */
@media (max-width: 992px) {
  .kpi-row, .chart-row, .list-row { grid-template-columns: 1fr; }
}
</style>
