<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="标题/说明" prop="keyword">
        <el-input v-model="queryParams.keyword" placeholder="大屏标题或说明关键词" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="素材类型" prop="mediaType">
        <el-select v-model="queryParams.mediaType" placeholder="全部" clearable style="width: 130px">
          <el-option label="照片" value="image" />
          <el-option label="视频" value="video" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px">
          <el-option label="展示中" value="0" />
          <el-option label="已关闭" value="1" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd">新增素材</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate">修改</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete">删除</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="screenList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="序号" prop="screenId" width="80" align="center" />
      <el-table-column label="素材预览" width="130" align="center">
        <template #default="s">
          <div v-if="s.row.mediaType === 'video' && mediaUrlOf(s.row)" class="screen-thumb">
            <video :src="mediaUrlOf(s.row)" muted class="screen-thumb-media" />
            <div class="screen-thumb-play"><el-icon><VideoPlay /></el-icon></div>
          </div>
          <el-image v-else-if="mediaUrlOf(s.row)" :src="mediaUrlOf(s.row)" style="width:96px;height:56px" fit="cover" :preview-src-list="[mediaUrlOf(s.row)]" />
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="大屏标题与说明" min-width="220" show-overflow-tooltip>
        <template #default="s">
          <div class="screen-title">{{ s.row.title || '-' }}</div>
          <div class="screen-sub">{{ s.row.description || '' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="素材类型" width="100" align="center">
        <template #default="s">
          <el-tag :type="s.row.mediaType === 'video' ? 'info' : 'primary'" size="small">{{ s.row.mediaType === 'video' ? '视频' : '照片' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="轮播秒数" prop="durationSec" width="90" align="center" />
      <el-table-column label="排序" prop="sortOrder" width="70" align="center" />
      <el-table-column label="置顶" width="80" align="center">
        <template #default="s">
          <el-tag v-if="s.row.isPinned" type="danger" size="small">置顶</el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90" align="center">
        <template #default="s">
          <el-tag :type="s.row.status === 0 ? 'success' : 'info'">{{ s.row.status === 0 ? '展示中' : '已关闭' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="发布时间" prop="publishTime" width="160" align="center" />
      <el-table-column label="操作" width="230" align="center" fixed="right">
        <template #default="s">
          <el-button link type="primary" @click="handlePreview(s.row)">预览</el-button>
          <el-button link type="primary" icon="Edit" @click="handleUpdate(s.row)">修改</el-button>
          <el-button link :type="s.row.isPinned ? 'warning' : 'primary'" @click="handlePin(s.row)">{{ s.row.isPinned ? '取消置顶' : '置顶' }}</el-button>
          <el-button link type="danger" icon="Delete" @click="handleDelete(s.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="720px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="素材类型" prop="mediaType">
          <el-radio-group v-model="form.mediaType" @change="onMediaTypeChange">
            <el-radio-button value="image">照片</el-radio-button>
            <el-radio-button value="video">视频</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item :label="form.mediaType === 'video' ? '上传大屏视频' : '上传大屏照片'" prop="mediaFileId">
          <el-upload :show-file-list="false" :before-upload="beforeUpload" :accept="form.mediaType === 'video' ? 'video/*' : 'image/*'">
            <el-button type="primary" plain icon="Upload">{{ form.mediaType === 'video' ? '选择本地视频' : '选择本地照片' }}</el-button>
          </el-upload>
          <div v-if="form.mediaUrl" class="mt8">
            <video v-if="form.mediaType === 'video' && isPlayableVideo(form.mediaUrl)" :src="form.mediaUrl" controls style="width:240px;max-height:135px" />
            <el-image v-else :src="form.mediaUrl" style="width:200px;height:112px" fit="cover" />
            <div v-if="form.mediaFileId" class="mt8 text-muted">mediaFileId: {{ form.mediaFileId }}</div>
          </div>
        </el-form-item>

        <el-form-item label="大屏标题" prop="title">
          <el-input v-model="form.title" placeholder="例如：临沂经济开发区精密制造示范车间" />
        </el-form-item>
        <el-form-item label="底部展示说明" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="2" placeholder="例如：恒温无尘作业环境，全自动数控设备辅助，免费提供三餐及四人间公寓宿舍，每月准时发薪。" />
        </el-form-item>

        <el-row>
          <el-col :span="8"><el-form-item label="轮播时长(秒)"><el-input-number v-model="form.durationSec" :min="2" :max="120" style="width:100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="排序权重"><el-input-number v-model="form.sortOrder" :min="1" style="width:100%" /></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="状态"><el-select v-model="form.status" style="width:100%"><el-option label="展示中" value="0" /><el-option label="已关闭" value="1" /></el-select></el-form-item></el-col>
        </el-row>

        <el-row>
          <el-col :span="12"><el-form-item label="发布时间" prop="publishTime"><el-date-picker v-model="form.publishTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="置顶设置"><el-radio-group v-model="form.isPinned"><el-radio :value="false">不置顶</el-radio><el-radio :value="true">置顶展示</el-radio></el-radio-group></el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitForm">保 存</el-button>
        <el-button @click="open = false">取 消</el-button>
      </template>
    </el-dialog>

    <el-dialog title="大屏预览" v-model="previewOpen" width="640px" append-to-body>
      <div class="screen-preview" v-if="previewItem">
        <video v-if="previewItem.mediaType === 'video' && isPlayableVideo(mediaUrlOf(previewItem))" :src="mediaUrlOf(previewItem)" controls autoplay style="width:100%;max-height:360px" />
        <el-image v-else :src="mediaUrlOf(previewItem)" style="width:100%;max-height:360px" fit="contain" />
        <div class="screen-preview-info">
          <div class="screen-preview-title">{{ previewItem.title || '未命名素材' }}</div>
          <div class="screen-preview-desc">{{ previewItem.description || '' }}</div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup name="RecruitScreen">
import { listScreen, getScreen, addScreen, updateScreen, changeScreenStatus, changeScreenPin, delScreen } from '@/api/recruit/screen'
import { uploadRecruitFile } from '@/api/recruit/file'

const { proxy } = getCurrentInstance()
const screenList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const open = ref(false)
const title = ref('')
const previewOpen = ref(false)
const previewItem = ref(null)
const queryParams = ref({ pageNum: 1, pageSize: 10, keyword: undefined, mediaType: undefined, status: undefined })
const form = ref({})
const rules = {
  title: [{ required: true, message: '请输入大屏标题', trigger: 'blur' }],
  description: [{ required: true, message: '请输入底部展示说明', trigger: 'blur' }],
  publishTime: [{ required: true, message: '请选择发布时间', trigger: 'change' }]
}

const mediaUrlOf = (row) => row.mediaUrl || row.fileUrl || row.imageUrl || row.videoUrl || ''
const isPlayableVideo = (url) => /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url) || /^blob:/i.test(url)

function defaultPublishTime() {
  const d = new Date()
  const pad = (v) => String(v).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

function getList() {
  loading.value = true
  // 后端仅支持 mediaType 过滤，关键词/状态在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.mediaType) params.mediaType = queryParams.value.mediaType
  listScreen(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) rows = rows.filter(r => [r.title, r.description].some(v => String(v ?? '').includes(kw)))
    if (queryParams.value.status !== undefined && queryParams.value.status !== '') rows = rows.filter(r => r.status === queryParams.value.status)
    // 置顶优先，再按排序权重，最后按 id 倒序
    rows = [...rows].sort((a, b) => (Number(b.isPinned) - Number(a.isPinned)) || (a.sortOrder - b.sortOrder) || (Number(b.screenId) - Number(a.screenId)))
    total.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    screenList.value = rows.slice(start, start + queryParams.value.pageSize)
    loading.value = false
  }).catch(() => { loading.value = false })
}
function handleQuery() { queryParams.value.pageNum = 1; getList() }
function resetQuery() {
  queryParams.value = { pageNum: 1, pageSize: 10, keyword: undefined, mediaType: undefined, status: undefined }
  getList()
}
function handleSelectionChange(s) { ids.value = s.map(i => i.screenId); single.value = s.length !== 1; multiple.value = !s.length }
function handleAdd() {
  form.value = { mediaType: 'image', durationSec: 5, sortOrder: 1, isPinned: false, status: 0, publishTime: defaultPublishTime() }
  proxy.resetForm('formRef')
  open.value = true
  title.value = '新增大屏素材'
}
function handleUpdate(row) {
  const screenId = row?.screenId || ids.value[0]
  getScreen(screenId).then(res => {
    form.value = { mediaType: 'image', durationSec: 5, sortOrder: 1, isPinned: false, status: 0, ...(res.data || {}) }
    open.value = true
    title.value = '修改大屏素材'
  }).catch(() => { proxy.$modal.msgError('获取素材详情失败') })
}
function onMediaTypeChange() {
  // 切换素材类型时清空已上传文件
  if (form.value.mediaType === 'video') {
    form.value.mediaFileId = undefined
    form.value.mediaUrl = undefined
  }
}
function beforeUpload(file) {
  // 大屏素材沿用招聘文件上传（场景 5 大屏图片/6 大屏视频，后端未定义则回退到图片场景）
  const scene = form.value.mediaType === 'video' ? 2 : 1
  uploadRecruitFile(file, scene).then(res => {
    form.value.mediaFileId = res.data?.fileId
    form.value.mediaUrl = res.data?.fileUrl || res.data?.url
    proxy.$modal.msgSuccess('上传成功')
  }).catch(() => {})
  return false
}
function submitForm() {
  proxy.$refs.formRef.validate(valid => {
    if (!valid) return
    const req = form.value.screenId ? updateScreen(form.value) : addScreen(form.value)
    req.then(() => { proxy.$modal.msgSuccess('保存成功'); open.value = false; getList() }).catch(() => {})
  })
}
function handlePin(row) {
  changeScreenPin(row.screenId, !row.isPinned).then(() => { proxy.$modal.msgSuccess('置顶状态已更新'); getList() }).catch(() => {})
}
function handlePreview(row) { previewItem.value = row; previewOpen.value = true }
function handleDelete(row) {
  const screenIds = row?.screenId || ids.value.join(',')
  proxy.$modal.confirm('确认删除大屏素材「' + (row?.title || screenIds) + '」？').then(() => delScreen(screenIds)).then(() => { proxy.$modal.msgSuccess('删除成功'); getList() }).catch(() => {})
}
getList()
</script>

<style scoped>
.screen-title { font-weight: 600; color: #303133; line-height: 1.4; }
.screen-sub { font-size: 12px; color: #909399; margin-top: 2px; }
.screen-thumb { position: relative; width: 96px; height: 56px; border-radius: 4px; overflow: hidden; background: #000; }
.screen-thumb-media { width: 100%; height: 100%; object-fit: cover; }
.screen-thumb-play { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #fff; }
.screen-preview-info { margin-top: 12px; }
.screen-preview-title { font-size: 16px; font-weight: 600; color: #303133; }
.screen-preview-desc { font-size: 13px; color: #909399; margin-top: 6px; line-height: 1.6; }
</style>
