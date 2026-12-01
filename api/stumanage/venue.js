import request from '@/utils/request'

// 可预约场地（启用状态）
export function listEnabledVenue() {
  return request({
    url: '/stumanage/venue/enabled',
    method: 'get'
  })
}

export function getVenue(id) {
  return request({
    url: '/stumanage/venue/' + id,
    method: 'get'
  })
}

// 场地占用日历
export function getVenueCalendar(venueId, from, to) {
  return request({
    url: '/stumanage/venue/calendar',
    method: 'get',
    params: { venueId, from, to }
  })
}

// 提交预约
export function submitBooking(data) {
  return request({
    url: '/stumanage/venue/booking',
    method: 'post',
    data
  })
}

// 我的预约
export function listMyBookings(status) {
  return request({
    url: '/stumanage/venue/booking/my',
    method: 'get',
    params: { status }
  })
}

// 待我审批
export function listBookingTasks(keyword) {
  return request({
    url: '/stumanage/venue/booking/tasks',
    method: 'get',
    params: { keyword }
  })
}

export function countBookingTasks() {
  return request({
    url: '/stumanage/venue/booking/tasks/count',
    method: 'get'
  })
}

// 预约详情
export function getBooking(id) {
  return request({
    url: '/stumanage/venue/booking/' + id,
    method: 'get'
  })
}

// 审批轨迹
export function listBookingRecords(id) {
  return request({
    url: '/stumanage/venue/booking/' + id + '/records',
    method: 'get'
  })
}

export function approveBooking(id, taskId, opinion) {
  return request({
    url: '/stumanage/venue/booking/' + id + '/approve',
    method: 'post',
    params: { taskId, opinion }
  })
}

export function rejectBooking(id, taskId, opinion) {
  return request({
    url: '/stumanage/venue/booking/' + id + '/reject',
    method: 'post',
    params: { taskId, opinion }
  })
}

export function cancelBooking(id, reason) {
  return request({
    url: '/stumanage/venue/booking/' + id + '/cancel',
    method: 'post',
    params: { reason }
  })
}
