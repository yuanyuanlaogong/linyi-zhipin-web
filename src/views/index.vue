<template>
  <div class="app-container dashboard">
    <!-- 欢迎横幅 -->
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

    <!-- 核心指标 -->
    <div class="section-head">
      <div class="section-head-left">
        <span class="section-bar"></span>
        <span class="section-name">核心指标</span>
      </div>
      <div class="section-head-right">
        <el-radio-group v-model="days" size="small" @change="loadOverview">
          <el-radio-button :value="7">近7天</el-radio-button>
          <el-radio-button :value="30">近30天</el-radio-button>
          <el-radio-button :value="90">近90天</el-radio-button>
        </el-radio-group>
        <el-button link type="primary" icon="Refresh" style="margin-left: 10px" @click="loadOverview">刷新</el-button>
      </div>
    </div>

    <el-skeleton v-if="loading" :rows="3" animated />
    <template v-else>
      <el-row :gutter="16" class="metric-row">
        <el-col v-for="card in metricCards" :key="card.key" :xs="24" :sm="12" :md="8">
          <div class="metric-card" :class="'theme-' + card.theme">
            <div class="metric-icon"><el-icon><component :is="card.icon" /></el-icon></div>
            <div class="metric-body">
              <div class="metric-label">{{ card.label }}</div>
              <div class="metric-value">{{ card.value ?? 0 }}</div>
              <div class="metric-sub">{{ card.sub }}</div>
            </div>
          </div>
        </el-col>
      </el-row>

      <el-row :gutter="16" class="content-row">
        <!-- 增长趋势 -->
        <el-col :xs="24" :lg="16">
          <div class="panel">
            <div class="panel-head">
              <span class="panel-title">用户 / 招聘增长趋势</span>
              <div class="chart-legend">
                <span><i class="dot dot-user"></i>新增用户</span>
                <span><i class="dot dot-job"></i>新增招聘</span>
              </div>
            </div>
            <div class="chart-body">
              <el-empty v-if="!trends.length" description="暂无趋势数据" :image-size="60" />
              <div v-else class="chart-bars">
                <div v-for="t in trends" :key="t.statDate" class="bar-group">
                  <div class="bars">
                    <el-tooltip :content="`新增用户 ${t.newUserCount ?? 0}`" placement="top">
                      <div class="bar bar-user" :style="{ height: barHeight(t.newUserCount) + '%' }"></div>
                    </el-tooltip>
                    <el-tooltip :content="`新增招聘 ${t.newJobCount ?? 0}`" placement="top">
                      <div class="bar bar-job" :style="{ height: barHeight(t.newJobCount) + '%' }"></div>
                    </el-tooltip>
                  </div>
                  <div class="bar-label">{{ shortDate(t.statDate) }}</div>
                </div>
              </div>
            </div>
          </div>
        </el-col>

        <!-- 右侧：招聘构成 + 最新公告 -->
        <el-col :xs="24" :lg="8">
          <div class="panel composition-panel">
            <div class="panel-head"><span class="panel-title">招聘构成</span></div>
            <div class="composition-list">
              <div v-for="card in breakdownCards" :key="card.key" class="composition-item">
                <div class="composition-icon" :class="'theme-' + card.theme"><el-icon><component :is="card.icon" /></el-icon></div>
                <span class="composition-label">{{ card.label }}</span>
                <span class="composition-value">{{ card.value ?? 0 }}</span>
              </div>
            </div>
          </div>

          <div class="panel notice-panel">
            <div class="panel-head">
              <span class="panel-title">最新公告</span>
              <el-button link type="primary" @click="$router.push('/recruit/notice')">查看全部</el-button>
            </div>
            <div class="notice-body">
              <el-empty v-if="!latestNotices.length" description="暂无公告" :image-size="50" />
              <div v-else class="notice-list">
                <div v-for="n in latestNotices" :key="n.noticeId" class="notice-item">
                  <span v-if="n.isPinned" class="pin-tag">置顶</span>
                  <span class="notice-title">{{ n.noticeTitle || n.title }}</span>
                  <span class="notice-time">{{ (n.noticeTime || n.createdAt || '').slice(0, 10) }}</span>
                </div>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>
    </template>

    <!-- 快捷入口 -->
    <div class="section-head shortcut-head">
      <div class="section-head-left">
        <span class="section-bar"></span>
        <span class="section-name">快捷入口</span>
      </div>
    </div>
    <el-row :gutter="16">
      <el-col v-for="item in shortcuts" :key="item.path" :xs="24" :sm="12" :md="8" :lg="8" style="margin-bottom: 16px">
        <div class="shortcut-card" :class="'theme-' + item.theme" @click="$router.push(item.path)">
          <div class="shortcut-icon"><el-icon><component :is="item.icon" /></el-icon></div>
          <div class="shortcut-text">
            <div class="shortcut-title">{{ item.title }}</div>
            <div class="shortcut-desc">{{ item.desc }}</div>
          </div>
          <el-icon class="shortcut-arrow"><ArrowRight /></el-icon>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup name="Index">
import { getDashboardOverview } from '@/api/recruit/dashboard'
import useUserStore from '@/store/modules/user'

const userStore = useUserStore()
const nickName = computed(() => userStore.nickName || '管理员')
const days = ref(7)
const loading = ref(true)
const overview = ref({})
const now = ref(new Date())

const trends = computed(() => Array.isArray(overview.value?.trends) ? overview.value.trends : [])
const latestNotices = computed(() => Array.isArray(overview.value?.latestNotices) ? overview.value.latestNotices : [])
const cutoff = computed(() => overview.value?.statisticsCutoff || '')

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

// 按后端实际返回字段展示（已与 /recruit/dashboard/overview 联调对齐）
const metricCards = computed(() => {
  const d = overview.value || {}
  return [
    { key: 'totalUserCount', label: 'C端用户总数', value: d.totalUserCount ?? d.totalUsers, icon: 'User', theme: 'blue', sub: '累计注册用户' },
    { key: 'todayNewUserCount', label: '今日新增用户', value: d.todayNewUserCount ?? d.todayNewUsers, icon: 'TrendCharts', theme: 'green', sub: '今日新注册' },
    { key: 'totalPublishedCount', label: '累计发布招聘', value: d.totalPublishedCount ?? d.totalJobs, icon: 'Briefcase', theme: 'orange', sub: '平台招聘信息' }
  ]
})
const breakdownCards = computed(() => {
  const d = overview.value || {}
  return [
    { key: 'domesticPublishedCount', label: '国内招聘', value: d.domesticPublishedCount, icon: 'OfficeBuilding', theme: 'blue' },
    { key: 'overseasPublishedCount', label: '出国招聘', value: d.overseasPublishedCount, icon: 'Promotion', theme: 'purple' },
    { key: 'tempPublishedCount', label: '零工招聘', value: d.tempPublishedCount, icon: 'Tools', theme: 'cyan' }
  ]
})

const chartMax = computed(() => {
  let m = 0
  trends.value.forEach(t => { m = Math.max(m, t.newUserCount || 0, t.newJobCount || 0) })
  return m || 1
})
const barHeight = (v) => Math.max(3, Math.round(((v || 0) / chartMax.value) * 100))
const shortDate = (d) => d ? String(d).slice(5) : ''

const shortcuts = [
  { path: '/recruit/job', icon: 'Briefcase', title: '招聘管理', desc: '审核、上下架与维护招聘信息', theme: 'blue' },
  { path: '/recruit/appUser', icon: 'User', title: 'C端用户', desc: '查看与管理求职用户', theme: 'green' },
  { path: '/recruit/chat', icon: 'ChatDotRound', title: '在线沟通', desc: '回复用户咨询消息', theme: 'orange' },
  { path: '/recruit/banner', icon: 'PictureFilled', title: '首页Banner', desc: '配置首页轮播图', theme: 'purple' },
  { path: '/recruit/notice', icon: 'Bell', title: 'C端公告', desc: '发布公告与招聘政策', theme: 'cyan' },
  { path: '/recruit/splash', icon: 'Monitor', title: 'App启动页', desc: '配置并发布启动页', theme: 'pink' }
]

function loadOverview() {
  loading.value = true
  getDashboardOverview(days.value).then(res => {
    overview.value = res.data || {}
    now.value = new Date()
    loading.value = false
  }).catch(() => { overview.value = {}; loading.value = false })
}
loadOverview()
</script>

<style scoped>
/* 内容区边距由全局 .app-container 提供（padding: 20px），这里不再覆盖 */

/* 欢迎横幅 */
.welcome-banner {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  background: linear-gradient(120deg, #2b6cb0 0%, #3b5bdb 45%, #7048a8 100%);
  color: #fff;
  padding: 28px 32px;
  margin-bottom: 24px;
}
.welcome-inner {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}
.welcome-title { font-size: 24px; font-weight: 700; letter-spacing: 0.5px; }
.welcome-desc { margin-top: 10px; font-size: 14px; opacity: 0.85; }
.welcome-right { text-align: right; }
.welcome-date { font-size: 16px; font-weight: 600; }
.welcome-update { margin-top: 8px; font-size: 12px; opacity: 0.8; }
.banner-circle { position: absolute; border-radius: 50%; background: rgba(255, 255, 255, 0.1); }
.banner-circle.c1 { width: 220px; height: 220px; right: -40px; top: -90px; }
.banner-circle.c2 { width: 140px; height: 140px; right: 120px; bottom: -80px; }
.banner-circle.c3 { width: 80px; height: 80px; left: 42%; top: -40px; }

/* 区块标题 */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.section-head-left { display: flex; align-items: center; gap: 10px; }
.section-bar { width: 4px; height: 18px; border-radius: 2px; background: var(--el-color-primary); }
.section-name { font-size: 17px; font-weight: 600; color: var(--el-text-color-primary); }

/* 指标卡片 */
.metric-row { margin-bottom: 4px; }
.metric-card {
  display: flex;
  align-items: center;
  gap: 18px;
  height: 128px;
  padding: 0 22px;
  border-radius: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  margin-bottom: 16px;
}
.metric-card:hover { transform: translateY(-3px); box-shadow: 0 8px 22px rgba(0, 0, 0, 0.1); }
.metric-icon {
  flex: 0 0 60px;
  height: 60px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff;
}
.metric-label { font-size: 13px; color: var(--el-text-color-regular); }
.metric-value { font-size: 32px; font-weight: 700; line-height: 1.2; margin: 4px 0; color: var(--el-text-color-primary); }
.metric-sub { font-size: 12px; color: var(--el-text-color-secondary); }

/* 主题渐变（装饰色，兼容明暗主题） */
.theme-blue .metric-icon, .theme-blue .composition-icon, .theme-blue .shortcut-icon { background: linear-gradient(135deg, #409eff, #1e6fff); }
.theme-green .metric-icon, .theme-green .composition-icon, .theme-green .shortcut-icon { background: linear-gradient(135deg, #5ddc9c, #1a9e63); }
.theme-orange .metric-icon, .theme-orange .composition-icon, .theme-orange .shortcut-icon { background: linear-gradient(135deg, #f7a83e, #e06a1c); }
.theme-purple .metric-icon, .theme-purple .composition-icon, .theme-purple .shortcut-icon { background: linear-gradient(135deg, #a06fd6, #6f42c1); }
.theme-cyan .metric-icon, .theme-cyan .composition-icon, .theme-cyan .shortcut-icon { background: linear-gradient(135deg, #3fc3d6, #0d8a9e); }
.theme-pink .metric-icon, .theme-pink .composition-icon, .theme-pink .shortcut-icon { background: linear-gradient(135deg, #f07fb0, #d63a79); }

/* 通用面板 */
.panel {
  border-radius: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  margin-bottom: 16px;
  overflow: hidden;
}
.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.panel-title { font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); }
.chart-legend { display: flex; gap: 18px; font-size: 12px; color: var(--el-text-color-regular); }
.chart-legend span { display: flex; align-items: center; gap: 6px; }
.dot { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }
.dot-user { background: #409eff; }
.dot-job { background: #5ddc9c; }

/* 柱状图 */
.chart-body { padding: 22px 20px 16px; height: 280px; }
.chart-bars {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 100%;
  gap: 10px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  padding: 0 6px;
}
.bar-group { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; min-width: 24px; }
.bars { display: flex; align-items: flex-end; justify-content: center; gap: 4px; flex: 1; width: 100%; }
.bar { width: 16px; max-width: 40%; border-radius: 4px 4px 0 0; transition: height 0.4s ease; cursor: pointer; min-height: 3px; }
.bar-user { background: linear-gradient(180deg, #69b1ff, #409eff); }
.bar-job { background: linear-gradient(180deg, #7ee0ae, #1a9e63); }
.bar-label { font-size: 11px; color: var(--el-text-color-secondary); padding-top: 8px; white-space: nowrap; }

/* 招聘构成 */
.composition-list { padding: 10px 20px 16px; }
.composition-item { display: flex; align-items: center; gap: 12px; padding: 11px 0; }
.composition-item + .composition-item { border-top: 1px dashed var(--el-border-color-lighter); }
.composition-icon {
  flex: 0 0 38px;
  height: 38px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: #fff;
}
.composition-label { flex: 1; font-size: 14px; color: var(--el-text-color-regular); }
.composition-value { font-size: 20px; font-weight: 700; color: var(--el-text-color-primary); }

/* 最新公告 */
.notice-body { padding: 6px 20px 14px; max-height: 220px; overflow-y: auto; }
.notice-item { display: flex; align-items: center; gap: 8px; padding: 10px 0; }
.notice-item + .notice-item { border-top: 1px dashed var(--el-border-color-lighter); }
.pin-tag { flex: 0 0 auto; font-size: 11px; color: #fff; background: var(--el-color-danger); padding: 1px 6px; border-radius: 4px; }
.notice-title { flex: 1; font-size: 13px; color: var(--el-text-color-primary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.notice-time { flex: 0 0 auto; font-size: 12px; color: var(--el-text-color-secondary); }

/* 快捷入口 */
.shortcut-head { margin-top: 8px; }
.shortcut-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  height: 96px;
  padding: 0 18px;
  border-radius: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  overflow: hidden;
}
.shortcut-card::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; opacity: 0.85; }
.shortcut-card.theme-blue::before { background: linear-gradient(#409eff, #1e6fff); }
.shortcut-card.theme-green::before { background: linear-gradient(#5ddc9c, #1a9e63); }
.shortcut-card.theme-orange::before { background: linear-gradient(#f7a83e, #e06a1c); }
.shortcut-card.theme-purple::before { background: linear-gradient(#a06fd6, #6f42c1); }
.shortcut-card.theme-cyan::before { background: linear-gradient(#3fc3d6, #0d8a9e); }
.shortcut-card.theme-pink::before { background: linear-gradient(#f07fb0, #d63a79); }
.shortcut-card:hover { transform: translateY(-3px); box-shadow: 0 8px 22px rgba(0, 0, 0, 0.12); border-color: var(--el-color-primary-light-7); }
.shortcut-icon {
  flex: 0 0 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: #fff;
}
.shortcut-text { flex: 1; min-width: 0; }
.shortcut-title { font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); }
.shortcut-desc { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.shortcut-arrow { color: var(--el-text-color-placeholder); font-size: 16px; transition: transform 0.2s ease; }
.shortcut-card:hover .shortcut-arrow { transform: translateX(4px); color: var(--el-color-primary); }
</style>
