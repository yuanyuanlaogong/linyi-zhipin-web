<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="关键词" prop="keyword">
        <el-input v-model="queryParams.keyword" placeholder="标题/用工方/联系人" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="招聘类别" prop="jobCategory">
        <el-select v-model="queryParams.jobCategory" placeholder="全部" clearable style="width: 160px">
          <el-option v-for="item in jobCategoryOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="发布类型" prop="publishType">
        <el-select v-model="queryParams.publishType" placeholder="全部" clearable style="width: 130px">
          <el-option v-for="item in publishOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 150px">
          <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="发布时间">
        <el-date-picker v-model="dateRange" type="daterange" value-format="YYYY-MM-DD" range-separator="-" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5"><el-button type="primary" plain icon="Plus" @click="handleAdd">快捷发布招聘</el-button></el-col>
      <el-col :span="1.5"><el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate">修改</el-button></el-col>
      <el-col :span="1.5"><el-button type="warning" plain icon="Check" :disabled="single" @click="handleAudit()">审核</el-button></el-col>
      <el-col :span="1.5"><el-button type="info" plain icon="Bottom" :disabled="single" @click="handleOffline()">下架</el-button></el-col>
      <el-col :span="1.5"><el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete">删除</el-button></el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="jobList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="发布类型" width="90" align="center">
        <template #default="scope">
          <el-tag :type="{ 1: 'info', 2: 'success', 3: 'warning' }[scope.row.publishType] || 'info'" effect="plain">{{ labelOf(publishOptions, scope.row.publishType) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="工作内容" min-width="220" show-overflow-tooltip>
        <template #default="scope">
          <div class="job-cell-title">{{ scope.row.jobTitle }}</div>
          <div class="job-cell-sub">{{ scope.row.employerName ? scope.row.employerName + ' · ' : '' }}{{ scope.row.workContent || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="工作时间" width="130" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.workTime || '-' }}</template>
      </el-table-column>
      <el-table-column label="工作地点" min-width="180" show-overflow-tooltip>
        <template #default="scope">
          <div class="job-cell-main">{{ labelOf(regionOptions, scope.row.regionType) }} · {{ scope.row.districtName || scope.row.countryName || '-' }}</div>
          <div class="job-cell-sub">{{ scope.row.detailAddress || scope.row.countryName || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="薪酬+结薪方式" width="150" align="center">
        <template #default="scope">
          <div class="job-cell-main">{{ salaryText(scope.row) }}</div>
          <div class="job-cell-settlement">{{ labelOf(settlementOptions, scope.row.settlementMethod) }}</div>
        </template>
      </el-table-column>
      <el-table-column label="任职要求" min-width="140" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.requirements || '-' }}</template>
      </el-table-column>
      <el-table-column label="福利" min-width="130" show-overflow-tooltip>
        <template #default="scope">{{ welfareText(scope.row.welfareCodes) || '-' }}</template>
      </el-table-column>
      <el-table-column label="联系方式" width="150" show-overflow-tooltip>
        <template #default="scope">
          <div class="job-cell-main">{{ scope.row.contactPerson || '-' }} · {{ scope.row.contactPhone || '-' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="scope">
          <el-tag :type="statusTagType(scope.row.status)">{{ labelOf(statusOptions, scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布时间" width="160" align="center">
        <template #default="scope">{{ scope.row.publishedAt || scope.row.createTime || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="240" fixed="right" class-name="job-action-col">
        <template #default="scope">
          <div class="job-actions">
            <el-button link type="info" icon="View" @click="handleDetail(scope.row)">详情</el-button>
            <el-button v-if="scope.row.status === 0" link type="warning" @click="handleAudit(scope.row)">审核</el-button>
            <el-button v-if="scope.row.status === 1" link type="warning" @click="handleOffline(scope.row)">下架</el-button>
            <el-button link type="primary" @click="handleUpdate(scope.row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="900px" append-to-body>
      <el-form ref="jobRef" :model="form" :rules="rules" label-width="100px">
        <el-row>
          <el-col :span="12"><el-form-item label="招聘类别" prop="jobCategory"><el-select v-model="form.jobCategory" style="width:100%"><el-option v-for="i in jobCategoryOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="区域类型" prop="regionType"><el-select v-model="form.regionType" style="width:100%"><el-option v-for="i in regionOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="发布类型" prop="publishType"><el-select v-model="form.publishType" style="width:100%"><el-option v-for="i in publishOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="结算方式" prop="settlementMethod"><el-select v-model="form.settlementMethod" style="width:100%"><el-option v-for="i in settlementOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="招聘标题" prop="jobTitle"><el-input v-model="form.jobTitle" placeholder="请输入招聘标题" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="用工方" prop="employerName"><el-input v-model="form.employerName" placeholder="用工方名称" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="招聘人数" prop="recruitCount"><el-input-number v-model="form.recruitCount" :min="0" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="最低薪资"><el-input-number v-model="form.salaryMin" :min="0" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="最高薪资"><el-input-number v-model="form.salaryMax" :min="0" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="薪资单位"><el-select v-model="form.salaryUnit" style="width:100%"><el-option v-for="i in salaryUnitOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="工作日期"><el-input v-model="form.workDateText" placeholder="如 周一至周五" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="工作内容"><el-input v-model="form.workContent" type="textarea" :rows="2" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="工作时间"><el-input v-model="form.workTime" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="岗位要求"><el-input v-model="form.requirements" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="岗位福利"><el-select v-model="form.welfareCodes" multiple style="width:100%"><el-option v-for="i in welfareOptions" :key="i.value" :label="i.label" :value="i.value" /></el-select></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="其他备注"><el-input v-model="form.otherNotes" type="textarea" :rows="2" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="省编码"><el-input-number v-model="form.provinceCode" :min="0" :controls="false" style="width:100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="市编码"><el-input-number v-model="form.cityCode" :min="0" :controls="false" style="width:100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="区编码"><el-input-number v-model="form.districtCode" :min="0" :controls="false" style="width:100%" /></el-form-item></el-col>
          <el-col :span="24"><el-form-item label="详细地址"><el-input v-model="form.detailAddress" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="国家名称"><el-input v-model="form.countryName" placeholder="出国岗位填写" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="合同期限"><el-input v-model="form.contractTerm" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="办理周期"><el-input v-model="form.processingCycle" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系人"><el-input v-model="form.contactPerson" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系电话"><el-input v-model="form.contactPhone" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="联系微信"><el-input v-model="form.contactWechat" /></el-form-item></el-col>
          <el-col :span="24">
            <el-form-item label="媒体文件">
              <el-upload :action="uploadAction" :headers="uploadHeaders" :show-file-list="false" :before-upload="beforeUpload" :on-success="handleUploadSuccess">
                <el-button type="primary" plain icon="Upload">上传{{ form.publishType === 3 ? '视频' : '图片' }}</el-button>
              </el-upload>
              <div v-if="form.mediaUrl || form.mediaFileUrl" class="mt8">
                <el-image :src="form.mediaUrl || form.mediaFileUrl" style="width:120px;height:90px" fit="cover" />
                <span class="ml8">fileId: {{ form.mediaFileId }}</span>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitForm">保存提交</el-button>
        <el-button @click="cancel">取 消</el-button>
      </template>
    </el-dialog>

    <el-dialog title="招聘信息详情" v-model="detailOpen" width="720px" append-to-body>
      <el-descriptions v-if="detailRow" :column="2" border>
        <el-descriptions-item label="发布类型">{{ labelOf(publishOptions, detailRow.publishType) }}</el-descriptions-item>
        <el-descriptions-item label="状态"><el-tag :type="statusTagType(detailRow.status)">{{ labelOf(statusOptions, detailRow.status) }}</el-tag></el-descriptions-item>
        <el-descriptions-item label="招聘标题" :span="2">{{ detailRow.jobTitle }}</el-descriptions-item>
        <el-descriptions-item label="用工方">{{ detailRow.employerName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="招聘人数">{{ detailRow.recruitCount ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="薪酬">{{ salaryText(detailRow) }}</el-descriptions-item>
        <el-descriptions-item label="结薪方式">{{ labelOf(settlementOptions, detailRow.settlementMethod) }}</el-descriptions-item>
        <el-descriptions-item label="工作时间">{{ detailRow.workTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工作日期">{{ detailRow.workDateText || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工作内容" :span="2">{{ detailRow.workContent || '-' }}</el-descriptions-item>
        <el-descriptions-item label="任职要求" :span="2">{{ detailRow.requirements || '-' }}</el-descriptions-item>
        <el-descriptions-item label="岗位福利" :span="2">{{ welfareText(detailRow.welfareCodes) || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工作地点" :span="2">{{ [detailRow.provinceName, detailRow.cityName, detailRow.districtName, detailRow.detailAddress].filter(Boolean).join(' ') || detailRow.countryName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="合同期限">{{ detailRow.contractTerm || '-' }}</el-descriptions-item>
        <el-descriptions-item label="办理周期">{{ detailRow.processingCycle || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系人">{{ detailRow.contactPerson || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ detailRow.contactPhone || '-' }}</el-descriptions-item>
        <el-descriptions-item label="联系微信">{{ detailRow.contactWechat || '-' }}</el-descriptions-item>
        <el-descriptions-item label="其他备注" :span="2">{{ detailRow.otherNotes || '-' }}</el-descriptions-item>
      </el-descriptions>
      <template #footer><el-button @click="detailOpen = false">关 闭</el-button></template>
    </el-dialog>

    <el-dialog title="招聘审核" v-model="auditOpen" width="460px" append-to-body>
      <el-form :model="auditForm" label-width="90px">
        <el-form-item label="审核决定">
          <el-radio-group v-model="auditForm.decision">
            <el-radio value="APPROVE">审核通过</el-radio>
            <el-radio value="REJECT">审核拒绝</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="auditForm.decision === 'REJECT'" label="拒绝原因">
          <el-input v-model="auditForm.rejectReason" type="textarea" :rows="3" placeholder="拒绝原因（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitAudit">确 定</el-button>
        <el-button @click="auditOpen = false">取 消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="RecruitJob">
import { listJob, getJob, addJob, updateJob, auditJob, offlineJob, delJob } from '@/api/recruit/job'
import { uploadRecruitFile } from '@/api/recruit/file'
import { getToken } from '@/utils/auth'
import { useRoute } from 'vue-router'

const { proxy } = getCurrentInstance()
const route = useRoute()
const jobList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const title = ref('')
const open = ref(false)
const auditOpen = ref(false)
const detailOpen = ref(false)
const detailRow = ref(null)
const dateRange = ref([])
const scopeRow = ref(null)
// 通过路由 query 预筛：国内招聘/国外劳务/临时工/审核列表 4 个入口复用本页面
// 后端菜单 query 传 jobCategory(1国内/2出国/3零工) 或 status(0待审核) 实现进入即筛选
const routeCategory = computed(() => route.query.jobCategory !== undefined ? Number(route.query.jobCategory) : undefined)
const routeStatus = computed(() => route.query.status !== undefined ? Number(route.query.status) : undefined)
const queryParams = ref({ pageNum: 1, pageSize: 10, keyword: undefined, jobCategory: routeCategory.value, publishType: undefined, status: routeStatus.value })
const form = ref({})
const auditForm = ref({ jobId: undefined, decision: 'APPROVE', rejectReason: '' })
const rules = {
  jobTitle: [{ required: true, message: '请输入招聘标题', trigger: 'blur' }],
  jobCategory: [{ required: true, message: '请选择招聘类别', trigger: 'change' }],
  publishType: [{ required: true, message: '请选择发布类型', trigger: 'change' }],
  settlementMethod: [{ required: true, message: '请选择结算方式', trigger: 'change' }],
  contactPhone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }]
}

const jobCategoryOptions = [{ label: '国内', value: 1 }, { label: '出国', value: 2 }, { label: '零工', value: 3 }]
const regionOptions = [{ label: '本地', value: 1 }, { label: '外地', value: 2 }]
const publishOptions = [{ label: '文字', value: 1 }, { label: '图片', value: 2 }, { label: '视频', value: 3 }]
const settlementOptions = [{ label: '日结', value: 1 }, { label: '周结', value: 2 }, { label: '月结', value: 3 }, { label: '完工结', value: 4 }, { label: '面议', value: 5 }]
const salaryUnitOptions = [{ label: '不适用', value: 0 }, { label: '月', value: 1 }, { label: '天', value: 2 }, { label: '小时', value: 3 }, { label: '班', value: 4 }]
const statusOptions = [{ label: '待审核', value: 0 }, { label: '已发布', value: 1 }, { label: '已驳回', value: 2 }, { label: '已下架', value: 3 }]
const welfareOptions = [1,2,3,4,5,6,7,8].map((v, i) => ({ label: ['包吃','包住','社保','白班','空调车间','交通补贴','按时发薪','带薪培训'][i], value: v }))
const uploadAction = import.meta.env.VITE_APP_BASE_API + '/recruit/file/upload'
const uploadHeaders = computed(() => ({ Authorization: 'Bearer ' + getToken() }))

const labelOf = (options, value) => options.find(i => i.value === value)?.label ?? (value ?? '-')
const statusTagType = (status) => ({ 0: 'warning', 1: 'success', 2: 'danger', 3: 'info' })[status] || 'info'
const salaryText = (row) => {
  if (row.salaryMin == null && row.salaryMax == null) return '-'
  const unit = labelOf(salaryUnitOptions, row.salaryUnit)
  return `${row.salaryMin ?? 0}-${row.salaryMax ?? 0} ${unit === '不适用' ? '' : '/' + unit}`
}
const welfareText = (codes) => {
  if (!Array.isArray(codes) || codes.length === 0) return ''
  return codes.map(c => labelOf(welfareOptions, c)).filter(Boolean).join(' · ')
}

function getList() {
  loading.value = true
  // 后端仅支持 jobCategory 过滤，keyword / status / 时间范围在前端过滤，保证搜索与分页一致
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.jobCategory !== undefined && queryParams.value.jobCategory !== '') params.jobCategory = queryParams.value.jobCategory
  listJob(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) {
      rows = rows.filter(r => [r.jobTitle, r.employerName, r.contactPerson].some(v => String(v ?? '').includes(kw)))
    }
    if (queryParams.value.publishType !== undefined && queryParams.value.publishType !== '') {
      rows = rows.filter(r => r.publishType === queryParams.value.publishType)
    }
    if (queryParams.value.status !== undefined && queryParams.value.status !== '') {
      rows = rows.filter(r => r.status === queryParams.value.status)
    }
    if (dateRange.value?.length === 2) {
      const [s, e] = dateRange.value
      rows = rows.filter(r => {
        const d = (r.publishedAt || r.createdAt || '').slice(0, 10)
        return d >= s && d <= e
      })
    }
    total.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    jobList.value = rows.slice(start, start + queryParams.value.pageSize)
    loading.value = false
  }).catch(() => { loading.value = false })
}
function handleQuery() { queryParams.value.pageNum = 1; getList() }
function resetQuery() {
  dateRange.value = []
  queryParams.value = { pageNum: 1, pageSize: 10, keyword: undefined, jobCategory: routeCategory.value, publishType: undefined, status: routeStatus.value }
  getList()
}
function handleSelectionChange(selection) {
  ids.value = selection.map(i => i.jobId)
  scopeRow.value = selection[0] || null
  single.value = selection.length !== 1
  multiple.value = !selection.length
}
function reset() {
  form.value = {
    jobCategory: 1, regionType: 1, publishType: 1, settlementMethod: 5, salaryUnit: 1,
    recruitCount: 1, welfareCodes: [], provinceCode: 370000, cityCode: 371300
  }
  proxy.resetForm('jobRef')
}
function handleAdd() { reset(); open.value = true; title.value = '新增招聘信息' }
function handleUpdate(row) {
  const jobId = row?.jobId || ids.value[0]
  reset()
  getJob(jobId).then(res => {
    form.value = { ...form.value, ...(res.data || {}) }
    open.value = true
    title.value = '修改招聘信息'
  })
}
function beforeUpload(file) {
  const scene = form.value.publishType === 3 ? 2 : 1
  uploadRecruitFile(file, scene).then(res => {
    form.value.mediaFileId = res.data?.fileId
    form.value.mediaUrl = res.data?.fileUrl || res.data?.url
    proxy.$modal.msgSuccess('上传成功')
  }).catch(() => {})
  return false
}
function handleUploadSuccess() {}
function submitForm() {
  proxy.$refs.jobRef.validate(valid => {
    if (!valid) return
    const data = { ...form.value }
    if (data.mediaFileId == null) delete data.mediaFileId
    const request = data.jobId ? updateJob(data) : addJob(data)
    request.then(() => {
      proxy.$modal.msgSuccess(data.jobId ? '修改成功' : '新增成功')
      open.value = false
      getList()
    })
  })
}
function cancel() { open.value = false; reset() }
function handleDetail(row) {
  const jobId = row?.jobId || ids.value[0]
  if (!jobId) return
  getJob(jobId).then(res => {
    detailRow.value = res.data || row
    detailOpen.value = true
  })
}
function handleAudit(row) {
  scopeRow.value = row || scopeRow.value
  auditForm.value = { jobId: scopeRow.value?.jobId, decision: 'APPROVE', rejectReason: '' }
  auditOpen.value = true
}
function submitAudit() {
  auditJob(auditForm.value).then(() => {
    proxy.$modal.msgSuccess('审核完成')
    auditOpen.value = false
    getList()
  })
}
function handleOffline(row) {
  const jobId = row?.jobId || ids.value[0]
  proxy.$modal.confirm('确认下架该招聘信息？').then(() => offlineJob(jobId)).then(() => {
    proxy.$modal.msgSuccess('已下架')
    getList()
  }).catch(() => {})
}
function handleDelete(row) {
  const jobIds = row?.jobId || ids.value.join(',')
  proxy.$modal.confirm('确认删除招聘信息编号为 "' + jobIds + '" 的数据项？').then(() => delJob(jobIds)).then(() => {
    proxy.$modal.msgSuccess('删除成功')
    getList()
  }).catch(() => {})
}

// 监听路由 query 变化（4 个招聘入口复用本页面），切换菜单时重置筛选条件并刷新
watch(
  () => route.query,
  () => {
    queryParams.value.jobCategory = routeCategory.value
    queryParams.value.status = routeStatus.value
    queryParams.value.pageNum = 1
    getList()
  }
)

getList()
</script>

<style scoped>
.job-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  white-space: nowrap;
  gap: 2px;
}
.job-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}
.job-actions :deep(.el-button) {
  padding: 0 6px;
  height: 24px;
}
.job-cell-title {
  font-weight: 600;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.job-cell-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.job-cell-main {
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.job-cell-settlement {
  font-size: 12px;
  color: var(--el-color-primary);
}
</style>
