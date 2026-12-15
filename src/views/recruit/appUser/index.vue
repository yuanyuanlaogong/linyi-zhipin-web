<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="手机号" prop="phone"><el-input v-model="queryParams.phone" placeholder="请输入手机号" clearable style="width: 180px" @keyup.enter="handleQuery" /></el-form-item>
      <el-form-item label="昵称" prop="nickname"><el-input v-model="queryParams.nickname" placeholder="请输入昵称" clearable style="width: 180px" @keyup.enter="handleQuery" /></el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 130px">
          <el-option label="正常" :value="0" /><el-option label="停用" :value="1" />
        </el-select>
      </el-form-item>
      <el-form-item label="注册来源" prop="registerSource">
        <el-select v-model="queryParams.registerSource" placeholder="全部" clearable style="width: 140px">
          <el-option label="网页" :value="1" /><el-option label="一体机" :value="2" /><el-option label="管理端" :value="3" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5"><el-button type="primary" plain icon="Plus" @click="handleAdd">新增</el-button></el-col>
      <el-col :span="1.5"><el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate">修改</el-button></el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList" />
    </el-row>

    <el-table v-loading="loading" :data="userList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="50" align="center" />
      <el-table-column label="ID" prop="userId" width="90" align="center" />
      <el-table-column label="手机号" prop="phone" width="140" />
      <el-table-column label="昵称" prop="nickname" min-width="140" show-overflow-tooltip />
      <el-table-column label="性别" prop="gender" width="80" align="center"><template #default="s">{{ { '-1': '未知', 1: '男', 2: '女' }[s.row.gender] || '-' }}</template></el-table-column>
      <el-table-column label="年龄" prop="age" width="80" align="center" />
      <el-table-column label="注册来源" prop="registerSource" width="100" align="center"><template #default="s">{{ sourceLabel(s.row.registerSource) }}</template></el-table-column>
      <el-table-column label="状态" width="90" align="center"><template #default="s"><el-tag :type="s.row.status === 0 ? 'success' : 'danger'">{{ s.row.status === 0 ? '正常' : '停用' }}</el-tag></template></el-table-column>
      <el-table-column label="注册时间" prop="createdAt" width="160" align="center" />
      <el-table-column label="操作" width="210" align="center" fixed="right">
        <template #default="s">
          <el-button link type="primary" icon="View" @click="handleDetail(s.row)">详情</el-button>
          <el-button link type="primary" icon="Edit" @click="handleUpdate(s.row)">修改</el-button>
          <el-button link :type="s.row.status === 0 ? 'warning' : 'success'" @click="handleStatus(s.row)">{{ s.row.status === 0 ? '停用' : '启用' }}</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" v-model:page="queryParams.pageNum" v-model:limit="queryParams.pageSize" @pagination="getList" />

    <el-dialog :title="title" v-model="open" width="560px" append-to-body>
      <el-form ref="userRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="用户昵称" prop="nickname"><el-input v-model="form.nickname" placeholder="默认为空，编辑填写后展示" /></el-form-item>
        <el-form-item v-if="!form.userId" label="手机号" prop="phone"><el-input v-model="form.phone" placeholder="请输入完整11位手机号" /></el-form-item>
        <el-form-item label="性别"><el-radio-group v-model="form.gender"><el-radio :value="-1">未知</el-radio><el-radio :value="1">男</el-radio><el-radio :value="2">女</el-radio></el-radio-group></el-form-item>
        <el-form-item label="年龄"><el-input-number v-model="form.age" :min="16" :max="75" /></el-form-item>
        <el-form-item label="注册来源">
          <el-select v-model="form.registerSource" style="width:100%">
            <el-option label="网页端" :value="1" />
            <el-option label="一体机端" :value="2" />
            <el-option label="管理端" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="账号状态">
          <el-radio-group v-model="form.status"><el-radio :value="0">正常</el-radio><el-radio :value="1">停用</el-radio></el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer><el-button type="primary" @click="submitForm">保存提交</el-button><el-button @click="open = false">取 消</el-button></template>
    </el-dialog>

    <el-dialog title="用户档案详情" v-model="detailOpen" width="520px" append-to-body>
      <el-descriptions v-if="detailUser" :column="2" border size="small">
        <el-descriptions-item label="用户编号">{{ detailUser.userId ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="用户昵称">{{ detailUser.nickname || '未设置' }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ detailUser.phone ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="年龄/性别">{{ detailUser.age ?? '-' }}岁 · {{ genderLabel(detailUser.gender) }}</el-descriptions-item>
        <el-descriptions-item label="注册来源">{{ sourceLabel(detailUser.registerSource) }}</el-descriptions-item>
        <el-descriptions-item label="账号状态"><el-tag :type="detailUser.status === 0 ? 'success' : 'danger'" size="small">{{ detailUser.status === 0 ? '正常' : '停用' }}</el-tag></el-descriptions-item>
        <el-descriptions-item label="注册时间">{{ detailUser.createdAt ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="最近活跃">{{ detailUser.lastActiveTime ?? '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup name="RecruitAppUser">
import { listAppUser, getAppUser, addAppUser, updateAppUser, changeAppUserStatus } from '@/api/recruit/appUser'

const { proxy } = getCurrentInstance()
const userList = ref([])
const loading = ref(true)
const showSearch = ref(true)
const total = ref(0)
const ids = ref([])
const single = ref(true)
const open = ref(false)
const detailOpen = ref(false)
const detailUser = ref(null)
const title = ref('')
const queryParams = ref({ pageNum: 1, pageSize: 10, phone: undefined, nickname: undefined, status: undefined, registerSource: undefined })
const form = ref({ gender: -1, status: 0, registerSource: 1 })
const rules = { phone: [{ required: true, pattern: /^1\d{10}$/, message: '请输入正确的手机号', trigger: 'blur' }] }
  const sourceLabel = (v) => ({ 1: '网页端', 2: '一体机端', 3: '管理端' }[v] || '-')
  const genderLabel = (v) => ({ '-1': '未知', 1: '男', 2: '女' }[v] || '-')

function getList() {
  loading.value = true
  // 后端仅支持 phone 过滤，昵称 / 状态 / 注册来源在前端过滤
  const params = { pageNum: 1, pageSize: 100 }
  if (queryParams.value.phone) params.phone = queryParams.value.phone
  listAppUser(params).then(res => {
    let rows = res.rows || []
    const kw = (queryParams.value.nickname || '').trim()
    if (kw) rows = rows.filter(r => String(r.nickname ?? '').includes(kw))
    if (queryParams.value.status !== undefined && queryParams.value.status !== '') rows = rows.filter(r => r.status === queryParams.value.status)
    if (queryParams.value.registerSource !== undefined && queryParams.value.registerSource !== '') rows = rows.filter(r => r.registerSource === queryParams.value.registerSource)
    total.value = rows.length
    const start = (queryParams.value.pageNum - 1) * queryParams.value.pageSize
    userList.value = rows.slice(start, start + queryParams.value.pageSize)
    loading.value = false
  }).catch(() => { loading.value = false })
}
function handleQuery() { queryParams.value.pageNum = 1; getList() }
function resetQuery() {
  queryParams.value = { pageNum: 1, pageSize: 10, phone: undefined, nickname: undefined, status: undefined, registerSource: undefined }
  getList()
}
function handleSelectionChange(s) { ids.value = s.map(i => i.userId); single.value = s.length !== 1 }
function handleAdd() { form.value = { gender: -1, status: 0, registerSource: 1 }; proxy.resetForm('userRef'); open.value = true; title.value = '新增平台用户' }
function handleUpdate(row) {
  const userId = row?.userId || ids.value[0]
  getAppUser(userId).then(res => {
    form.value = { gender: -1, status: 0, registerSource: 1, ...(res.data || {}) }
    open.value = true
    title.value = '编辑用户信息'
  })
}
function handleDetail(row) {
  detailUser.value = row
  detailOpen.value = true
}
function submitForm() {
  proxy.$refs.userRef.validate(valid => {
    if (!valid) return
    const req = form.value.userId ? updateAppUser(form.value) : addAppUser(form.value)
    req.then(() => { proxy.$modal.msgSuccess('保存成功'); open.value = false; getList() })
  })
}
function handleStatus(row) {
  const status = row.status === 0 ? 1 : 0
  changeAppUserStatus(row.userId, status).then(() => { proxy.$modal.msgSuccess('状态已更新'); getList() })
}
getList()
</script>
