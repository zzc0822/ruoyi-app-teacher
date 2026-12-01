<template>
  <view class="detail-page">
    <view class="loading-panel" v-if="loading && !detail">
      <uni-load-more status="loading"></uni-load-more>
    </view>

    <view v-if="detail">
      <view :class="['status-band', 'status-' + detail.status]">
        <view class="status-icon">
          <uni-icons :type="statusIcon" size="26" color="#ffffff"></uni-icons>
        </view>
        <view class="status-copy">
          <text class="status-title">{{ statusLabel(detail.status) }}</text>
          <text class="status-sub">{{ statusSub }}</text>
        </view>
        <text class="level-tag">{{ detail.approvalLevel || 1 }} 级审批</text>
      </view>

      <view class="venue-section">
        <view class="section-head">
          <text class="section-title">场地与时间</text>
          <text class="booking-no">{{ detail.bookingNo }}</text>
        </view>
        <text class="venue-name">{{ detail.venueName }}</text>
        <view class="time-panel">
          <view class="time-date">
            <text class="date-value">{{ detail.useDate }}</text>
            <text class="date-label">使用日期</text>
          </view>
          <view class="time-divider"></view>
          <view class="time-clock">
            <text class="clock-value">{{ shortTime(detail.startTime) }}-{{ shortTime(detail.endTime) }}</text>
            <text class="clock-label">共 {{ durationText }}</text>
          </view>
        </view>
        <view class="meta-row">
          <text>{{ categoryLabel(detail.category) }}</text>
          <text>{{ detail.ownerDeptName || '归属部门待完善' }}</text>
        </view>
      </view>

      <view class="info-section">
        <view class="section-head">
          <text class="section-title">活动信息</text>
        </view>
        <view class="info-row">
          <text class="info-label">活动名称</text>
          <text class="info-value strong">{{ detail.activityName }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">活动类型</text>
          <text class="info-value">{{ detail.activityType || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">参与人数</text>
          <text class="info-value">{{ detail.headcount || 0 }} 人</text>
        </view>
        <view class="info-column" v-if="detail.purpose">
          <text class="info-label">用途说明</text>
          <text class="info-text">{{ detail.purpose }}</text>
        </view>
        <view class="condition-row" v-if="conditionTags.length">
          <text class="condition-label">预约条件</text>
          <view class="condition-tags">
            <text class="condition-tag" v-for="tag in conditionTags" :key="tag">{{ tag }}</text>
          </view>
        </view>
      </view>

      <view class="info-section">
        <view class="section-head">
          <text class="section-title">申请人</text>
        </view>
        <view class="applicant-row">
          <view class="applicant-avatar">
            <uni-icons type="person-filled" size="23" color="#1d4ed8"></uni-icons>
          </view>
          <view class="applicant-copy">
            <text class="applicant-name">{{ detail.applicantName }}</text>
            <text class="applicant-org">{{ applicantOrg }}</text>
          </view>
          <text class="applicant-type">{{ detail.applicantType === 'STUDENT' ? '学生' : '教职工' }}</text>
        </view>
        <view class="info-row" v-if="detail.phone">
          <text class="info-label">联系电话</text>
          <text class="info-value">{{ detail.phone }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">提交时间</text>
          <text class="info-value">{{ formatDateTime(detail.submitTime) }}</text>
        </view>
        <view class="info-row" v-if="detail.cancelTime">
          <text class="info-label">撤回时间</text>
          <text class="info-value">{{ formatDateTime(detail.cancelTime) }}</text>
        </view>
        <view class="info-column" v-if="detail.cancelReason">
          <text class="info-label">撤回原因</text>
          <text class="info-text">{{ detail.cancelReason }}</text>
        </view>
      </view>

      <view class="info-section">
        <view class="section-head">
          <text class="section-title">审批进度</text>
          <text class="progress-node" v-if="detail.status === 'pending'">{{ currentNodeText }}</text>
        </view>
        <view class="timeline" v-if="records.length">
          <view class="timeline-row" v-for="(item, index) in records" :key="index">
            <view :class="['timeline-dot', 'action-' + item.action]"></view>
            <view class="timeline-main">
              <view class="timeline-head">
                <text class="timeline-action">{{ actionLabel(item.action) }}</text>
                <text class="timeline-time">{{ formatDateTime(item.actionTime) }}</text>
              </view>
              <text class="timeline-name">{{ item.actionUserName || '系统' }}<text v-if="item.nodeName"> · {{ item.nodeName }}</text></text>
              <text class="timeline-opinion" v-if="item.opinion">{{ item.opinion }}</text>
            </view>
          </view>
        </view>
        <view class="empty-record" v-else>
          <text>暂无审批记录</text>
        </view>
      </view>

      <view class="bottom-space"></view>
    </view>

    <view class="action-bar" v-if="canOperate || canCancel">
      <button class="bar-button close" @click="goBack">返回</button>
      <button v-if="canCancel" class="bar-button cancel" @click="handleCancel">撤回预约</button>
      <button v-if="canOperate" class="bar-button reject" @click="handleReject">驳回</button>
      <button v-if="canOperate" class="bar-button approve" :loading="operating" @click="handleApprove">通过</button>
    </view>
  </view>
</template>

<script>
import {
  getBooking,
  listBookingRecords,
  listBookingTasks,
  approveBooking,
  rejectBooking,
  cancelBooking
} from '@/api/stumanage/venue'
import { ensureUserInfoLoaded } from '@/utils/roleSystem'

const CATEGORY_LABELS = {
  SPORT: '运动场',
  MEETING: '会议室',
  ONESTOP: '一站式空间'
}

export default {
  data() {
    return {
      id: null,
      taskId: null,
      detail: null,
      records: [],
      loading: false,
      operating: false,
      permissionsReady: false,
      resolvedNodeName: ''
    }
  },
  computed: {
    permissions() {
      const store = this.$store
      if (store && store.state && store.state.user && Array.isArray(store.state.user.permissions)) {
        return store.state.user.permissions
      }
      try {
        return uni.getStorageSync('user_permissions') || []
      } catch (e) {
        return []
      }
    },
    canApprove() {
      return this.permissions.includes('stumanage:venue:approve')
    },
    canOperate() {
      return this.permissionsReady && this.canApprove && this.detail
        && this.detail.status === 'pending' && this.taskId != null
    },
    canCancel() {
      if (!this.detail) return false
      if (this.detail.status !== 'pending' && this.detail.status !== 'approved') return false
      if (!this.canCancelTime) return false
      const userId = this.$store && this.$store.state && this.$store.state.user
        ? this.$store.state.user.id
        : null
      return userId != null && String(userId) === String(this.detail.applicantUserId)
    },
    canCancelTime() {
      if (!this.detail) return false
      const start = new Date(String(this.detail.useDate) + 'T' + String(this.detail.startTime).slice(0, 8))
      return !isNaN(start.getTime()) && start.getTime() > Date.now()
    },
    statusIcon() {
      const map = {
        pending: 'calendar-filled',
        approved: 'checkbox-filled',
        rejected: 'closeempty',
        cancelled: 'undo',
        expired: 'calendar',
        finished: 'checkbox-filled',
        no_show: 'info'
      }
      return map[this.detail && this.detail.status] || 'info'
    },
    statusSub() {
      if (!this.detail) return ''
      if (this.detail.status === 'pending') {
        return '当前节点：' + this.currentNodeText
      }
      if (this.detail.status === 'approved') {
        return this.detail.approveTime ? '审批完成 ' + this.formatDateTime(this.detail.approveTime) : '审批已完成'
      }
      if (this.detail.status === 'rejected') return '预约未通过，可重新选择时段'
      if (this.detail.status === 'cancelled') return '预约已撤回，时段已释放'
      return '预约单已关闭'
    },
    currentNodeText() {
      if (!this.detail) return '-'
      if (this.taskNodeName) return this.taskNodeName
      return this.detail.currentNode || '待分配审批人'
    },
    taskNodeName() {
      return this.resolvedNodeName || (this.detail && this.detail.nodeName ? this.detail.nodeName : '')
    },
    durationText() {
      if (!this.detail) return '-'
      const minutes = Number(this.detail.durationMinutes || 0)
      if (minutes < 60) return minutes + ' 分钟'
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      return hours + ' 小时' + (rest ? ' ' + rest + ' 分钟' : '')
    },
    conditionTags() {
      if (!this.detail) return []
      const tags = []
      if (this.detail.externalGuest === '1') tags.push('校外人员')
      if (this.detail.crossCollege === '1') tags.push('跨学院/部门')
      if (this.detail.needMedia === '1') tags.push('多媒体')
      if (this.detail.needPower === '1') tags.push('用电')
      if (this.detail.needCleaning === '1') tags.push('保洁')
      return tags
    },
    applicantOrg() {
      if (!this.detail) return ''
      return this.detail.collegeName || this.detail.className || this.detail.ownerDeptName || '-'
    }
  },
  onLoad(options) {
    this.id = options.id
    this.taskId = options.taskId || null
    this.ensureAccess()
  },
  methods: {
    async ensureAccess() {
      try {
        await ensureUserInfoLoaded(this)
      } catch (e) {
        // 后端接口仍会进行权限校验
      }
      this.permissionsReady = true
      this.loadDetail()
    },
    loadDetail() {
      this.loading = true
      Promise.all([getBooking(this.id), listBookingRecords(this.id)]).then(([bookingRes, recordRes]) => {
        this.detail = bookingRes.data || null
        this.records = recordRes.data || []
        this.resolveMyTask()
      }).catch(() => {
        uni.showToast({ title: '预约详情加载失败', icon: 'none' })
      }).finally(() => {
        this.loading = false
      })
    },
    resolveMyTask() {
      if (!this.detail || this.detail.status !== 'pending' || !this.canApprove || this.taskId) return
      listBookingTasks('').then(res => {
        const task = (res.data || []).find(item => String(item.id) === String(this.detail.id))
        if (task) {
          this.taskId = task.taskId
          this.resolvedNodeName = task.nodeName || ''
        }
      }).catch(() => {})
    },
    handleApprove() {
      if (!this.canOperate || this.operating) return
      uni.showModal({
        title: '审批通过',
        content: '通过「' + this.detail.activityName + '」预约？',
        editable: true,
        placeholderText: '审批意见，可不填',
        success: res => {
          if (!res.confirm) return
          this.operating = true
          approveBooking(this.detail.id, this.taskId, (res.content || '').trim()).then(() => {
            uni.showToast({ title: '已通过', icon: 'success' })
            this.loadDetail()
          }).catch(() => {}).finally(() => {
            this.operating = false
          })
        }
      })
    },
    handleReject() {
      if (!this.canOperate || this.operating) return
      uni.showModal({
        title: '驳回预约',
        content: '驳回「' + this.detail.activityName + '」预约',
        editable: true,
        placeholderText: '请填写驳回理由',
        success: res => {
          if (!res.confirm) return
          const opinion = (res.content || '').trim()
          if (!opinion) {
            uni.showToast({ title: '请填写驳回理由', icon: 'none' })
            return
          }
          this.operating = true
          rejectBooking(this.detail.id, this.taskId, opinion).then(() => {
            uni.showToast({ title: '已驳回', icon: 'success' })
            this.loadDetail()
          }).catch(() => {}).finally(() => {
            this.operating = false
          })
        }
      })
    },
    handleCancel() {
      if (!this.canCancel) return
      uni.showModal({
        title: '撤回预约',
        content: '撤回「' + this.detail.activityName + '」预约？',
        editable: true,
        placeholderText: '撤回原因',
        success: res => {
          if (!res.confirm) return
          cancelBooking(this.detail.id, (res.content || '申请人撤回').trim()).then(() => {
            uni.showToast({ title: '已撤回', icon: 'success' })
            this.loadDetail()
          }).catch(() => {})
        }
      })
    },
    goBack() {
      uni.navigateBack()
    },
    statusLabel(status) {
      const map = {
        pending: '等待审批',
        approved: '预约已通过',
        rejected: '预约已驳回',
        cancelled: '预约已撤回',
        expired: '预约已过期',
        finished: '预约已完成',
        no_show: '预约未到场'
      }
      return map[status] || '预约状态'
    },
    categoryLabel(value) {
      return CATEGORY_LABELS[value] || '场地'
    },
    actionLabel(action) {
      const map = {
        submit: '提交申请',
        approve: '审批通过',
        reject: '驳回申请',
        forward: '转交审批',
        withdraw: '撤回申请',
        void: '作废',
        escalate: '升级审批',
        delegate: '转办'
      }
      return map[action] || action || '流程操作'
    },
    shortTime(value) {
      return value ? String(value).slice(0, 5) : '--:--'
    },
    formatDateTime(value) {
      if (!value) return '-'
      return String(value).replace('T', ' ').slice(0, 16)
    }
  }
}
</script>

<style scoped>
.detail-page {
  min-height: 100vh;
  background: #f4f6f8;
  color: #172033;
}

.status-band {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 34rpx 28rpx;
  background: #b45309;
  color: #fff;
}

.status-approved {
  background: #047857;
}

.status-rejected {
  background: #b91c1c;
}

.status-cancelled,
.status-expired,
.status-finished,
.status-no_show {
  background: #475569;
}

.status-icon {
  width: 68rpx;
  height: 68rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid rgba(255, 255, 255, 0.35);
  border-radius: 8rpx;
  flex-shrink: 0;
}

.status-copy {
  flex: 1;
  min-width: 0;
}

.status-title {
  display: block;
  font-size: 34rpx;
  font-weight: 600;
}

.status-sub {
  display: block;
  margin-top: 6rpx;
  font-size: 23rpx;
  color: rgba(255, 255, 255, 0.78);
}

.level-tag {
  flex-shrink: 0;
  padding: 5rpx 12rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.45);
  border-radius: 4rpx;
  font-size: 21rpx;
  color: #fff;
}

.venue-section,
.info-section {
  margin-top: 18rpx;
  padding: 28rpx;
  background: #fff;
  border-top: 1rpx solid #e2e8f0;
  border-bottom: 1rpx solid #e2e8f0;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 18rpx;
}

.section-title {
  font-size: 29rpx;
  font-weight: 600;
}

.booking-no,
.progress-node {
  font-size: 21rpx;
  color: #94a3b8;
}

.venue-name {
  display: block;
  font-size: 34rpx;
  font-weight: 600;
}

.time-panel {
  display: flex;
  align-items: center;
  margin-top: 20rpx;
  padding: 18rpx;
  background: #f8fafc;
  border: 1rpx solid #e2e8f0;
}

.time-date,
.time-clock {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.time-date {
  width: 40%;
}

.time-clock {
  flex: 1;
  min-width: 0;
}

.time-divider {
  width: 1rpx;
  height: 58rpx;
  margin-right: 22rpx;
  background: #dbe3ec;
}

.date-value {
  font-size: 28rpx;
  font-weight: 500;
}

.date-label,
.clock-label {
  font-size: 21rpx;
  color: #94a3b8;
}

.clock-value {
  font-size: 28rpx;
  font-weight: 500;
  color: #1d4ed8;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx 24rpx;
  margin-top: 16rpx;
  font-size: 23rpx;
  color: #64748b;
}

.info-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24rpx;
  min-height: 72rpx;
  padding: 14rpx 0;
  border-bottom: 1rpx solid #edf1f5;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  width: 142rpx;
  flex-shrink: 0;
  font-size: 24rpx;
  color: #64748b;
}

.info-value {
  flex: 1;
  font-size: 25rpx;
  color: #172033;
  text-align: right;
}

.info-value.strong {
  font-weight: 600;
}

.info-column {
  padding-top: 18rpx;
}

.info-text {
  display: block;
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.6;
  color: #334155;
}

.condition-row {
  padding-top: 18rpx;
}

.condition-label {
  display: block;
  font-size: 24rpx;
  color: #64748b;
}

.condition-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx;
  margin-top: 12rpx;
}

.condition-tag {
  padding: 5rpx 12rpx;
  border-radius: 4rpx;
  background: #fff4e5;
  font-size: 22rpx;
  color: #b45309;
}

.applicant-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding-bottom: 18rpx;
  border-bottom: 1rpx solid #edf1f5;
}

.applicant-avatar {
  width: 62rpx;
  height: 62rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8rpx;
  background: #e8f0ff;
}

.applicant-copy {
  flex: 1;
  min-width: 0;
}

.applicant-name {
  display: block;
  font-size: 27rpx;
  font-weight: 600;
}

.applicant-org {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #94a3b8;
}

.applicant-type {
  padding: 4rpx 10rpx;
  border-radius: 4rpx;
  background: #f1f5f9;
  font-size: 21rpx;
  color: #64748b;
}

.timeline {
  padding-top: 6rpx;
}

.timeline-row {
  display: flex;
  align-items: flex-start;
  gap: 18rpx;
  padding-bottom: 26rpx;
}

.timeline-row:last-child {
  padding-bottom: 0;
}

.timeline-dot {
  width: 20rpx;
  height: 20rpx;
  margin-top: 8rpx;
  border-radius: 50%;
  background: #94a3b8;
  flex-shrink: 0;
}

.action-submit {
  background: #1d4ed8;
}

.action-approve {
  background: #047857;
}

.action-reject {
  background: #b91c1c;
}

.action-withdraw {
  background: #b45309;
}

.timeline-main {
  flex: 1;
  min-width: 0;
}

.timeline-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
}

.timeline-action {
  font-size: 25rpx;
  font-weight: 500;
}

.timeline-time {
  font-size: 21rpx;
  color: #94a3b8;
}

.timeline-name {
  display: block;
  margin-top: 5rpx;
  font-size: 22rpx;
  color: #64748b;
}

.timeline-opinion {
  display: block;
  margin-top: 8rpx;
  padding: 12rpx 14rpx;
  background: #f8fafc;
  font-size: 22rpx;
  line-height: 1.5;
  color: #334155;
}

.empty-record {
  padding: 24rpx 0;
  font-size: 23rpx;
  color: #94a3b8;
  text-align: center;
}

.bottom-space {
  height: 150rpx;
}

.action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1rpx solid #e2e8f0;
  z-index: 10;
}

.bar-button {
  flex: 1;
  height: 78rpx;
  margin: 0;
  padding: 0;
  border-radius: 6rpx;
  font-size: 25rpx;
  line-height: 78rpx;
}

.bar-button.close {
  flex: 0 0 150rpx;
  background: #f1f5f9;
  color: #475569;
}

.bar-button.cancel {
  background: #fff7ed;
  color: #b45309;
}

.bar-button.reject {
  background: #fef2f2;
  color: #b91c1c;
}

.bar-button.approve {
  background: #1d4ed8;
  color: #fff;
}

.loading-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 160rpx 0;
}
</style>
