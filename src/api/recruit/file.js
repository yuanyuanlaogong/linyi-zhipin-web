import request from '@/utils/request'

// 上传招聘业务文件
// uploadScene: 1招聘图片 2招聘视频 3广告图片 4启动页图片
export function uploadRecruitFile(file, uploadScene) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/recruit/file/upload',
    method: 'post',
    headers: { 'Content-Type': 'multipart/form-data' },
    params: { uploadScene },
    data: formData
  })
}
