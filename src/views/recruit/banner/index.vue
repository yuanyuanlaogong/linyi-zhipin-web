<template>
  <div class="app-container">
    <el-form :model="queryParams" :inline="true" v-show="showSearch">
      <el-form-item label="关键词" prop="keyword"><el-input v-model="queryParams.keyword" placeholder="标题" clearable style="width: 200px" @keyup.enter="handleQuery" /></el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px"><el-option label="启用" :value="0" /><el-option label="停用" :value="1" /></el-select>
      </el-form-item>
      <el-form-item><el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button><el-button icon="Refresh" @click="resetQuery">重置</el-button></el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5"><el-button type="primary" plain icon="Plus" @click="handleAdd">新增</el-button></el-col>
      <el-col :span="1.5"><el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate">修改</el-button></el-col>
      <el-col :span="1.5"><el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete">删除</el-button></el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="adList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="ID" prop="adId" width="80" align="center" />
      <el-table-column label="图片" width="120" align="center"><template #default="s"><el-image v-if="imageOf(s.row)" :src="imageOf(s.row)" style="width:80px;height:50px" fit="cover" :preview-src-list="[imageOf(s.row)]" /><span v-else>-</span></template></el-table-column>
      <el-table-column label="标题" prop="title" min-width="150" show-overflow-tooltip />
      <el-table-column label="副标题" prop="subtitle" width="160" show-overflow-tooltip />
      <el-table-column label="排序" prop="sortOrder" width="80" align="center" />
      <el-table-column label="生效日期" width="190" align="center"><template #default="s">{{ s.row.startDate }} ~ {{ s.row.endDate }}</template></el-table-column>
      <el-table-column label="状态" width="90" align="center"><template #default="s"><el-tag :type="s.row.status === 0 ? 'success' : 'info'">{{ s.row.status === 0 ? '启用' : '停用' }}</el-tag></template></el-table-column>
      <el-table-column label="操作" width="160" align="center" fixed="right">
        <template #default="s"><el-button link type="primary" icon="Edit" @click="handleUpdate(s.row)">修改</el-button><el-button link :type="s.row.status === 0 ? 'warning' : 'success'" @click="handleStatus(s.row)">{{ s.row.status === 0 ? '停用' : '启用' }}</el-button><el-button link type="danger" icon="Delete" @click="handleDelete(s.row)">删除</el-button></template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="680px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-row>
          <!-- 广告标题（选填）占满整行 -->
          <el-col :span="24"><el-form-item label="广告标题"><el-input v-model="form.title" placeholder="输入广告标题（非必填）" /></el-form-item></el-col>
          <!-- 副标题 + 按钮文案（C 端 Banner 展示文案） -->
          <el-col :span="12"><el-form-item label="副标题"><el-input v-model="form.subtitle" placeholder="输入副标题" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="按钮文案"><el-input v-model="form.actionLabel" placeholder="如：查看详情" /></el-form-item></el-col>
          <!-- 排序权重 + 跳转路由 -->
          <el-col :span="12"><el-form-item label="排序权重"><el-input-number v-model="form.sortOrder" :min="1" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="跳转路由"><el-input v-model="form.linkRoute" placeholder="/pages/recruit/domestic" /></el-form-item></el-col>
          <!-- 开始/结束日期 -->
          <el-col :span="12"><el-form-item label="开始日期"><el-date-picker v-model="form.startDate" type="date" value-format="YYYY-MM-DD" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="结束日期"><el-date-picker v-model="form.endDate" type="date" value-format="YYYY-MM-DD" style="width:100%" /></el-form-item></el-col>
          <!-- 状态 -->
          <el-col :span="12"><el-form-item label="状态"><el-radio-group v-model="form.status"><el-radio :value="0">启用</el-radio><el-radio :value="1">停用</el-radio></el-radio-group></el-form-item></el-col>
          <!-- 素材预览占满整行 -->
          <el-col :span="24"><el-form-item label="广告素材" prop="imageFileId">
            <el-upload :show-file-list="false" :before-upload="beforeUpload" accept="image/*">
              <el-button type="primary" plain icon="Upload">上传本地图片</el-button>
            </el-upload>
            <div v-if="form.imageUrl" class="banner-preview"><el-image :src="form.imageUrl" fit="cover" :preview-src-list="[form.imageUrl]" /></div>
            <div v-else class="banner-preview banner-preview--empty">暂无素材预览</div>
          </el-form-item></el-col>
        </el-row>
      </el-form>
      <template #footer><el-button type="primary" @click="submitForm">保存广告位</el-button><el-button @click="open = false">取 消</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="RecruitBanner">
import { listAd, getAd, addAd, updateAd, changeAdStatus, delAd } from '@/api/recruit/banner'
import { uploadRecruitFile } from '@/api/recruit/file'

const { proxy } = getCurrentInstance()
const adList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const open = ref(false)
const title = ref('')
const queryParams = ref({ pageNum: 1, pageSize: 10, status: undefined, keyword: undefined })
const form = ref({ status: 0, sortOrder: 1 })
const rules = {}

const imageOf = (row) => row.imageUrl || row.fileUrl || row.image || ''
function getList() {
  loading.value = true
  // 后端仅支持 status 过滤，关键词在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.status !== undefined && queryParams.value.status !== '') params.status = queryParams.value.status
  listAd(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.keyword || '').trim()
    if (kw) rows = rows.filter(r => [r.title, r.subtitle].some(v => String(v ?? '').includes(kw)))
    total.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    adList.value = rows.slice(start, start + queryParams.value.pageSize)
    loading.value = false
  }).catch(() => { loading.value = false })
}
function handleSelectionChange(s) { ids.value = s.map(i => i.adId); single.value = s.length !== 1; multiple.value = !s.length }
function handleQuery() { queryParams.value.pageNum = 1; getList() }
function resetQuery() { queryParams.value = { pageNum: 1, pageSize: 10, status: undefined, keyword: undefined }; getList() }
function handleAdd() { form.value = { status: 0, sortOrder: 1 }; proxy.resetForm('formRef'); open.value = true; title.value = '新增首页Banner' }
function handleUpdate(row) {
  const adId = row?.adId || ids.value[0]
  getAd(adId).then(res => { form.value = { status: 0, sortOrder: 1, ...(res.data || {}) }; open.value = true; title.value = '修改首页Banner' })
}
function beforeUpload(file) {
  uploadRecruitFile(file, 3).then(res => {
    form.value.imageFileId = res.data?.fileId
    form.value.imageUrl = res.data?.fileUrl || res.data?.url
    proxy.$modal.msgSuccess('上传成功')
  })
  return false
}
function submitForm() {
  proxy.$refs.formRef.validate(valid => {
    if (!valid) return
    const req = form.value.adId ? updateAd(form.value) : addAd(form.value)
    req.then(() => { proxy.$modal.msgSuccess('保存成功'); open.value = false; getList() })
  })
}
function handleStatus(row) {
  changeAdStatus(row.adId, row.status === 0 ? 1 : 0).then(() => { proxy.$modal.msgSuccess('状态已更新'); getList() })
}
function handleDelete(row) {
  const adIds = row?.adId || ids.value.join(',')
  proxy.$modal.confirm('确认删除该Banner？').then(() => delAd(adIds)).then(() => { proxy.$modal.msgSuccess('删除成功'); getList() }).catch(() => {})
}
getList()
</script>

<style scoped>
.banner-preview {
  margin-top: 8px;
  width: 320px;
  height: 150px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  overflow: hidden;
}
.banner-preview .el-image {
  width: 100%;
  height: 100%;
}
.banner-preview--empty {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  background: var(--el-fill-color-light);
}
</style>
