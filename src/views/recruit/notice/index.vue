<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="标题" prop="keyword"><el-input v-model="queryParams.keyword" placeholder="请输入标题关键词" clearable style="width: 200px" @keyup.enter="handleQuery" /></el-form-item>
      <el-form-item label="类型" prop="noticeType">
        <el-select v-model="queryParams.noticeType" placeholder="全部" clearable style="width: 150px">
          <el-option v-for="i in typeOptions" :key="i.value" :label="i.label" :value="i.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px"><el-option label="正常" :value="0" /><el-option label="关闭" :value="1" /></el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button><el-button icon="Refresh" @click="resetQuery">重置</el-button></el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5"><el-button type="primary" plain icon="Plus" @click="handleAdd">新增</el-button></el-col>
      <el-col :span="1.5"><el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate">修改</el-button></el-col>
      <el-col :span="1.5"><el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete">删除</el-button></el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="noticeList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="ID" prop="noticeId" width="80" align="center" />
      <el-table-column label="公告标题" prop="noticeTitle" min-width="180" show-overflow-tooltip />
      <el-table-column label="类型" prop="noticeType" width="110" align="center"><template #default="s">{{ labelOf(typeOptions, s.row.noticeType) }}</template></el-table-column>
      <el-table-column label="置顶" width="80" align="center"><template #default="s"><el-tag v-if="s.row.isPinned" type="danger" size="small">置顶</el-tag><span v-else>-</span></template></el-table-column>
      <el-table-column label="发布者" prop="publisherName" width="120" />
      <el-table-column label="公告时间" prop="noticeTime" width="160" align="center" />
      <el-table-column label="状态" width="90" align="center"><template #default="s"><el-tag :type="s.row.status === 0 ? 'success' : 'info'">{{ s.row.status === 0 ? '正常' : '关闭' }}</el-tag></template></el-table-column>
      <el-table-column label="操作" width="230" align="center" fixed="right">
        <template #default="s">
          <el-button link type="primary" icon="View" @click="handleDetail(s.row)">查看</el-button>
          <el-button link type="primary" icon="Edit" @click="handleUpdate(s.row)">修改</el-button>
          <el-button link :type="s.row.isPinned ? 'warning' : 'primary'" @click="handlePin(s.row)">{{ s.row.isPinned ? '取消置顶' : '置顶' }}</el-button>
          <el-button link :type="s.row.status === 0 ? 'warning' : 'success'" @click="handleStatus(s.row)">{{ s.row.status === 0 ? '关闭' : '启用' }}</el-button>
          <el-button link type="danger" icon="Delete" @click="handleDelete(s.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="detailNotice?.noticeTitle || '公告详情'" v-model="detailOpen" width="560px" append-to-body>
      <div v-if="detailNotice" class="notice-detail">
        <div class="notice-detail-meta">
          <el-tag size="small">{{ labelOf(typeOptions, detailNotice.noticeType) }}</el-tag>
          <span>发布者：{{ detailNotice.publisherName || '-' }}</span>
          <span>公告时间：{{ detailNotice.noticeTime || '-' }}</span>
        </div>
        <div class="notice-detail-content" v-html="detailNotice.noticeContent || '暂无正文'"></div>
      </div>
    </el-dialog>

    <el-dialog :title="title" v-model="open" width="760px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-row>
          <el-col :span="12"><el-form-item label="公告标题" prop="noticeTitle"><el-input v-model="form.noticeTitle" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="公告类型" prop="noticeType"><el-select v-model="form.noticeType" style="width:100%"><el-option v-for="i in typeOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="发布者"><el-input v-model="form.publisherName" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="公告时间"><el-date-picker v-model="form.noticeTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="状态"><el-radio-group v-model="form.status"><el-radio :value="0">正常</el-radio><el-radio :value="1">关闭</el-radio></el-radio-group></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="置顶"><el-switch v-model="form.isPinned" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="公告正文"><editor v-model="form.noticeContent" :min-height="180" /></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer><el-button type="primary" @click="submitForm">确 定</el-button><el-button @click="open = false">取 消</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="RecruitNotice">
import { listAppNotice, getAppNotice, addAppNotice, updateAppNotice, changeAppNoticeStatus, changeAppNoticePin, delAppNotice } from '@/api/recruit/notice'

const { proxy } = getCurrentInstance()
const noticeList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const open = ref(false)
const title = ref('')
const detailOpen = ref(false)
const detailNotice = ref(null)
const queryParams = ref({ pageNum: 1, pageSize: 10, noticeType: undefined, status: undefined, keyword: undefined })
const form = ref({ noticeType: 1, status: 0, isPinned: false })
const typeOptions = [{ label: '系统通知', value: 1 }, { label: '招工政策', value: 2 }, { label: '重要公告', value: 3 }]
const rules = { noticeTitle: [{ required: true, message: '请输入公告标题', trigger: 'blur' }] }
const labelOf = (list, v) => list.find(i => i.value === v)?.label ?? '-'

function getList() {
  loading.value = true
  // 后端仅支持 noticeType 过滤，标题关键词 / 状态在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.noticeType !== undefined && queryParams.value.noticeType !== '') params.noticeType = queryParams.value.noticeType
  listAppNotice(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) rows = rows.filter(r => String(r.noticeTitle ?? '').includes(kw))
    if (queryParams.value.status !== undefined && queryParams.value.status !== '') rows = rows.filter(r => r.status === queryParams.value.status)
    total.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    noticeList.value = rows.slice(start, start + queryParams.value.pageSize)
    loading.value = false
  }).catch(() => { loading.value = false })
}
function handleQuery() { queryParams.value.pageNum = 1; getList() }
function resetQuery() { queryParams.value = { pageNum: 1, pageSize: 10, noticeType: undefined, status: undefined, keyword: undefined }; getList() }
function handleSelectionChange(s) { ids.value = s.map(i => i.noticeId); single.value = s.length !== 1; multiple.value = !s.length }
function handleAdd() { form.value = { noticeType: 1, status: 0, isPinned: false }; proxy.resetForm('formRef'); open.value = true; title.value = '新增C端公告' }
function handleUpdate(row) {
  getAppNotice(row?.noticeId || ids.value[0]).then(res => { form.value = { noticeType: 1, status: 0, isPinned: false, ...(res.data || {}) }; open.value = true; title.value = '修改C端公告' })
}
function submitForm() {
  proxy.$refs.formRef.validate(valid => {
    if (!valid) return
    const req = form.value.noticeId ? updateAppNotice(form.value) : addAppNotice(form.value)
    req.then(() => { proxy.$modal.msgSuccess('保存成功'); open.value = false; getList() })
  })
}
function handleDetail(row) { detailNotice.value = row; detailOpen.value = true }
function handleStatus(row) { changeAppNoticeStatus(row.noticeId, row.status === 0 ? 1 : 0).then(() => { proxy.$modal.msgSuccess('状态已更新'); getList() }) }
function handlePin(row) { changeAppNoticePin(row.noticeId, !row.isPinned).then(() => { proxy.$modal.msgSuccess('置顶状态已更新'); getList() }) }
function handleDelete(row) {
  const noticeIds = row?.noticeId || ids.value.join(',')
  proxy.$modal.confirm('确认删除该公告？').then(() => delAppNotice(noticeIds)).then(() => { proxy.$modal.msgSuccess('删除成功'); getList() }).catch(() => {})
}
getList()
</script>

<style scoped>
.notice-detail-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 13px; color: #909399; margin-bottom: 12px; }
.notice-detail-content { padding: 16px; background: #f7f8fa; border: 1px solid #ebeef5; border-radius: 4px; line-height: 1.7; color: #303133; word-break: break-word; }
</style>
