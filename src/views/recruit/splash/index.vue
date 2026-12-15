<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="关键词" prop="keyword"><el-input v-model="queryParams.keyword" placeholder="标题" clearable style="width: 200px" @keyup.enter="handleQuery" /></el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px"><el-option label="启用" :value="0" /><el-option label="未启用" :value="1" /></el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button><el-button icon="Refresh" @click="resetQuery">重置</el-button></el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5"><el-button type="primary" plain icon="Plus" @click="handleAdd">新增</el-button></el-col>
      <el-col :span="1.5"><el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate">修改</el-button></el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="splashList" @selection-change="s => handleSelect(s)">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="ID" prop="splashId" width="80" align="center" />
      <el-table-column label="图片" width="130" align="center"><template #default="s"><el-image v-if="imageOf(s.row)" :src="imageOf(s.row)" style="width:90px;height:60px" fit="cover" :preview-src-list="[imageOf(s.row)]" /><span v-else>-</span></template></el-table-column>
      <el-table-column label="标题" prop="title" min-width="160" show-overflow-tooltip />
      <el-table-column label="展示秒数" prop="durationSec" width="100" align="center" />
      <el-table-column label="可跳过" width="80" align="center"><template #default="s"><el-tag :type="s.row.allowSkip ? 'success' : 'info'" size="small">{{ s.row.allowSkip ? '是' : '否' }}</el-tag></template></el-table-column>
      <el-table-column label="生效日期" width="190" align="center"><template #default="s">{{ s.row.startDate }} ~ {{ s.row.endDate }}</template></el-table-column>
      <el-table-column label="状态" width="90" align="center"><template #default="s"><el-tag :type="s.row.status === 0 ? 'success' : 'info'">{{ s.row.status === 0 ? '启用' : '未启用' }}</el-tag></template></el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="s"><el-button link type="primary" icon="Edit" @click="handleUpdate(s.row)">修改</el-button><el-button link type="warning" icon="UploadFilled" @click="handlePublish(s.row)">发布</el-button></template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="620px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="后台标题" prop="title"><el-input v-model="form.title" placeholder="仅后台识别，最多100字符" /></el-form-item>
        <el-form-item label="展示秒数" prop="durationSec"><el-input-number v-model="form.durationSec" :min="1" :max="15" /></el-form-item>
        <el-form-item label="允许用户跳过"><el-switch v-model="form.allowSkip" /></el-form-item>
        <el-form-item label="开始日期" prop="startDate"><el-date-picker v-model="form.startDate" type="date" value-format="YYYY-MM-DD" style="width:100%" /></el-form-item>
        <el-form-item label="结束日期" prop="endDate"><el-date-picker v-model="form.endDate" type="date" value-format="YYYY-MM-DD" style="width:100%" /></el-form-item>
        <el-form-item label="启动页图片" prop="imageFileId">
          <el-upload :show-file-list="false" :before-upload="beforeUpload"><el-button type="primary" plain icon="Upload">上传图片（场景4）</el-button></el-upload>
          <div v-if="form.imageUrl" class="mt8"><el-image :src="form.imageUrl" style="width:160px;height:90px" fit="cover" /></div>
          <div v-if="form.imageFileId" class="mt8 text-muted">imageFileId: {{ form.imageFileId }}</div>
        </el-form-item>
      </el-form>
      <template #footer><el-button type="primary" @click="submitForm">保存配置</el-button><el-button @click="open = false">取 消</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="RecruitSplash">
import { listSplash, getSplash, addSplash, updateSplash, publishSplash } from '@/api/recruit/splash'
import { uploadRecruitFile } from '@/api/recruit/file'

const { proxy } = getCurrentInstance()
const splashList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])
const single = ref(true)
const open = ref(false)
const title = ref('')
const queryParams = ref({ pageNum: 1, pageSize: 10, status: undefined, keyword: undefined })
const form = ref({ durationSec: 3, allowSkip: true })
const rules = {
  title: [{ required: true, message: '请输入后台标题', trigger: 'blur' }],
  imageFileId: [{ required: true, message: '请上传启动页图片', trigger: 'change' }],
  startDate: [{ required: true, message: '请选择开始日期', trigger: 'change' }],
  endDate: [{ required: true, message: '请选择结束日期', trigger: 'change' }]
}
const imageOf = (row) => row.imageUrl || row.fileUrl || row.image || ''

function getList() {
  loading.value = true
  // 后端仅支持 status 过滤，标题关键词在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.status !== undefined && queryParams.value.status !== '') params.status = queryParams.value.status
  listSplash(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) rows = rows.filter(r => String(r.title ?? '').includes(kw))
    total.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    splashList.value = rows.slice(start, start + queryParams.value.pageSize)
    loading.value = false
  }).catch(() => { loading.value = false })
}
function handleQuery() { queryParams.value.pageNum = 1; getList() }
function resetQuery() { queryParams.value = { pageNum: 1, pageSize: 10, status: undefined, keyword: undefined }; getList() }
function handleSelect(s) { ids.value = s.map(i => i.splashId); single.value = s.length !== 1 }
function handleAdd() { form.value = { durationSec: 3, allowSkip: true }; proxy.resetForm('formRef'); open.value = true; title.value = '新增App启动页' }
function handleUpdate(row) {
  getSplash(row?.splashId || ids.value[0]).then(res => { form.value = { durationSec: 3, allowSkip: true, ...(res.data || {}) }; open.value = true; title.value = '修改App启动页' })
}
function beforeUpload(file) {
  uploadRecruitFile(file, 4).then(res => {
    form.value.imageFileId = res.data?.fileId
    form.value.imageUrl = res.data?.fileUrl || res.data?.url
    proxy.$modal.msgSuccess('上传成功')
  })
  return false
}
function submitForm() {
  proxy.$refs.formRef.validate(valid => {
    if (!valid) return
    const req = form.value.splashId ? updateSplash(form.value) : addSplash(form.value)
    req.then(() => { proxy.$modal.msgSuccess('保存成功'); open.value = false; getList() })
  })
}
function handlePublish(row) {
  proxy.$modal.confirm('确认发布启动页「' + (row.title || row.splashId) + '」？').then(() => publishSplash(row.splashId)).then(() => {
    proxy.$modal.msgSuccess('发布成功'); getList()
  }).catch(() => {})
}
getList()
</script>
