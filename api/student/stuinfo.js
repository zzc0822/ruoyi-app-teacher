import request from '@/utils/request'

// 查询学生信息列表
export function listStuinfo(query) {
  return request({
    url: '/api/mini/stuinfo/list',
    method: 'get',
    params: query
  })
}

// 获取当前登录学生详细信息（学生端小程序）
export function getMyInfo() {
  return request({
    url: '/api/stuinfo/myInfo',
    method: 'get'
  })
}

// 学生端更新本人联系电话（同步记录历史电话）
export function updateMyPhone(phone) {
  return request({
    url: '/api/stuinfo/updatePhone',
    method: 'post',
    data: { phone }
  })
}

// 查询学生信息详细
export function getStuinfo(xh) {
  return request({
    url: '/api/mini/stuinfo/' + xh,
    method: 'get'
  })
}

// 搜索学生（根据角色自动过滤）
export function searchStuinfo(keyword) {
  return request({
    url: '/api/mini/stuinfo/search',
    method: 'get',
    params: { keyword }
  })
}

// 获取学生详情（带是否可查看完整信息标记与模块可见性策略）
export function getStuinfoDetail(xh, scene) {
  return request({
    url: '/api/mini/stuinfo/detail/' + xh,
    method: 'get',
    params: scene ? { scene } : {}
  })
}

// 获取学生完整档案的宿舍检查、上课出勤与奖助学金（仅本人所带学生返回明细）
export function getStudentArchive(xh, scene) {
  return request({
    url: '/api/mini/stuinfo/archive/' + xh,
    method: 'get',
    params: scene ? { scene } : {}
  })
}

// 获取学生画像卡（服务端按当前账号带班视野收口）
export function getStudentPortrait(xh) {
  return request({
    url: '/analysis/portrait/student/' + xh,
    method: 'get'
  })
}

// 获取学院-班级树结构
export function getCollegeClassTree() {
  return request({
    url: '/api/mini/stuinfo/collegeClassTree',
    method: 'get'
  })
}

// 根据角色获取学院-班级树结构
export function getCollegeClassTreeByRole() {
  return request({
    url: '/api/mini/stuinfo/collegeClassTreeByRole',
    method: 'get'
  })
}
