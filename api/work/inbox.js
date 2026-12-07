import request from '@/utils/request'

// 教师小程序统一待办收件箱
export function listInbox(params) {
  return request({
    url: '/api/work-inbox/list',
    method: 'get',
    params
  })
}

export function getInboxCount() {
  return request({
    url: '/api/work-inbox/count',
    method: 'get'
  })
}

export function getInboxDetail(id) {
  return request({
    url: '/api/work-inbox/detail/' + id,
    method: 'get'
  })
}

export function listInboxHandlers(keyword) {
  return request({
    url: '/api/work-inbox/handlers',
    method: 'get',
    params: { keyword: keyword || '' }
  })
}

export function transferInbox(id, data) {
  return request({
    url: '/api/work-inbox/' + id + '/transfer',
    method: 'post',
    data
  })
}

export function remindInbox(id) {
  return request({
    url: '/api/work-inbox/' + id + '/remind',
    method: 'post'
  })
}

export function completeInboxNote(id) {
  return request({
    url: '/api/work-inbox/' + id + '/note-complete',
    method: 'post'
  })
}

export function addInboxEvidence(id, data) {
  return request({
    url: '/api/work-inbox/' + id + '/evidence',
    method: 'post',
    data
  })
}
