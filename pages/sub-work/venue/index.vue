<template>
  <view class="venue-page">
    <view class="nav-band">
      <view class="nav-tabs">
        <view
          v-if="canBook"
          :class="['nav-tab', { active: activeTab === 'book' }]"
          @click="switchTab('book')"
        >
          <text>资源预订</text>
        </view>
        <view
          v-if="canBook"
          :class="['nav-tab', { active: activeTab === 'my' }]"
          @click="switchTab('my')"
        >
          <text>我的预约</text>
        </view>
        <view
          v-if="canApprove"
          :class="['nav-tab', { active: activeTab === 'approval' }]"
          @click="switchTab('approval')"
        >
          <text>待我审批</text>
          <text class="tab-badge" v-if="taskCount > 0">{{ taskCount > 99 ? '99+' : taskCount }}</text>
        </view>
      </view>
    </view>

    <view class="loading-panel" v-if="!permissionReady">
      <uni-load-more status="loading"></uni-load-more>
    </view>

    <view class="no-access" v-else-if="!canBook && !canApprove">
      <uni-icons type="locked-filled" size="32" color="#94a3b8"></uni-icons>
      <text class="no-access-title">当前账号未开通资源预约</text>
      <text class="no-access-sub">请联系管理员配置预约或审批权限</text>
    </view>

    <view v-else>
      <block v-if="activeTab === 'book'">
        <scroll-view scroll-x class="category-scroll" :show-scrollbar="false">
          <view class="category-row">
            <view
              v-for="item in categories"
              :key="item.value"
              :class="['category-chip', { active: category === item.value }]"
              @click="category = item.value"
            >
              <text>{{ item.label }}</text>
            </view>
          </view>
        </scroll-view>

        <view class="venue-list">
          <view class="venue-card" v-for="item in filteredVenues" :key="item.id">
            <view class="venue-card-head">
              <view :class="['venue-symbol', 'category-' + item.category.toLowerCase()]">
                <uni-icons :type="categoryIcon(item.category)" size="24" color="#ffffff"></uni-icons>
              </view>
              <view class="venue-main">
                <view class="venue-title-row">
                  <text class="venue-name">{{ item.venueName }}</text>
                  <text :class="['venue-category', 'text-' + item.category.toLowerCase()]">{{ categoryLabel(item.category) }}</text>
                </view>
                <text class="venue-location">{{ locationText(item) }}</text>
              </view>
              <text class="capacity-text">{{ item.capacity || '-' }}<text class="capacity-unit">人</text></text>
            </view>
            <view class="venue-meta-row">
              <text>{{ shortTime(item.openTime) }}-{{ shortTime(item.closeTime) }}</text>
              <text>{{ item.slotMinutes || 30 }} 分钟起约</text>
              <text>提前 {{ item.advanceDays || 0 }} 天</text>
            </view>
            <view class="venue-card-foot">
              <text class="venue-notice">{{ item.notice || '按场地开放时段预约' }}</text>
              <button class="book-button" @click="goBooking(item)">预约</button>
            </view>
          </view>
          <view class="empty-panel" v-if="!venueLoading && !filteredVenues.length">
            <uni-icons type="calendar" size="30" color="#94a3b8"></uni-icons>
            <text>暂无启用场地</text>
          </view>
          <view class="loading-panel" v-if="venueLoading">
            <uni-load-more status="loading"></uni-load-more>
          </view>
        </view>
      </block>

      <block v-if="activeTab === 'my'">
        <scroll-view scroll-x class="status-scroll" :show-scrollbar="false">
          <view class="status-row">
            <view
              v-for="item in statusOptions"
              :key="item.value"
              :class="['status-chip', { active: myStatus === item.value }]"
              @click="changeMyStatus(item.value)"
            >
              <text>{{ item.label }}</text>
            </view>
          </view>
        </scroll-view>

        <view class="record-list">
          <view class="booking-card" v-for="item in myBookings" :key="item.id" @click="goDetail(item)">
            <view class="booking-card-head">
              <view class="booking-title-wrap">
                <text class="booking-venue">{{ item.venueName }}</text>
                <text class="booking-no">{{ item.bookingNo }}</text>
              </view>
              <text :class="['status-tag', 'status-' + item.status]">{{ statusLabel(item.status) }}</text>
            </view>
            <view class="booking-time-row">
              <text class="booking-date">{{ item.useDate }}</text>
              <text class="booking-clock">{{ shortTime(item.startTime) }}-{{ shortTime(item.endTime) }}</text>
              <text class="level-tag">{{ item.approvalLevel || 1 }} 级</text>
            </view>
            <text class="booking-activity">{{ item.activityName }}</text>
            <view class="booking-card-foot">
              <text class="booking-detail">{{ item.headcount }} 人 · {{ item.activityType || '活动' }}</text>
              <view class="booking-actions" @click.stop>
                <text
                  v-if="canCancelBooking(item)"
                  class="text-action danger"
                  @click="handleCancel(item)"
                >撤回</text>
                <text class="text-action" @click="goDetail(item)">详情</text>
              </view>
            </view>
          </view>
          <view class="empty-panel" v-if="!myLoading && !myBookings.length">
            <uni-icons type="list" size="30" color="#94a3b8"></uni-icons>
            <text>暂无预约记录</text>
          </view>
          <view class="loading-panel" v-if="myLoading">
            <uni-load-more status="loading"></uni-load-more>
          </view>
        </view>
      </block>

      <block v-if="activeTab === 'approval'">
        <view class="task-toolbar">
          <view class="task-search">
            <uni-icons type="search" size="17" color="#64748b"></uni-icons>
            <input
              v-model="taskKeyword"
              class="task-search-input"
              confirm-type="search"
              placeholder="单号、活动、申请人或场地"
              @confirm="loadTasks"
            />
          </view>
          <text class="refresh-text" @click="loadTasks">刷新</text>
        </view>

        <view class="record-list">
          <view class="task-card" v-for="(item, index) in tasks" :key="index" @click="goDetail(item)">
            <view class="task-card-head">
              <view class="task-main">
                <text class="task-applicant">{{ item.applicantName }}</text>
                <text class="task-node">{{ item.nodeName || item.currentNode || '待审批' }}</text>
              </view>
              <text class="pending-tag">待审批</text>
            </view>
            <view class="task-venue-row">
              <text class="task-venue">{{ item.venueName }}</text>
              <text class="level-tag">{{ item.approvalLevel || 1 }} 级</text>
            </view>
            <text class="task-activity">{{ item.activityName }}</text>
            <view class="task-time-row">
              <text>{{ item.useDate }}</text>
              <text>{{ shortTime(item.startTime) }}-{{ shortTime(item.endTime) }}</text>
              <text>{{ item.headcount }} 人</text>
            </view>
            <view class="task-condition" v-if="conditionText(item)">
              <uni-icons type="info" size="14" color="#b45309"></uni-icons>
              <text>{{ conditionText(item) }}</text>
            </view>
            <view class="task-actions" @click.stop>
              <button class="task-button subtle" @click="goDetail(item)">详情</button>
              <button class="task-button reject" @click="quickReject(item)">驳回</button>
              <button class="task-button approve" @click="quickApprove(item)">通过</button>
            </view>
          </view>
          <view class="empty-panel" v-if="!taskLoading && !tasks.length">
            <uni-icons type="checkbox-filled" size="30" color="#94a3b8"></uni-icons>
            <text>当前没有待审批预约</text>
          </view>
          <view class="loading-panel" v-if="taskLoading">
            <uni-load-more status="loading"></uni-load-more>
          </view>
        </view>
      </block>
    </view>
  </view>
</template>

<script>
import {
  listEnabledVenue,
  listMyBookings,
  listBookingTasks,
  countBookingTasks,
  approveBooking,
  rejectBooking,
  cancelBooking
} from '@/api/stumanage/venue'
import { ensureUserInfoLoaded } from '@/utils/roleSystem'

const CATEGORY_ICONS = {
  SPORT: 'flag-filled',
  MEETING: 'staff-filled',
  ONESTOP: 'home'
}

const CATEGORY_LABELS = {
  SPORT: '运动场',
  MEETING: '会议室',
  ONESTOP: '一站式空间'
}

export default {
  data() {
    return {
      permissionReady: false,
      initialized: false,
      activeTab: 'book',
      category: 'ALL',
      categories: [
        { value: 'ALL', label: '全部' },
        { value: 'SPORT', label: '运动场' },
        { value: 'MEETING', label: '会议室' },
        { value: 'ONESTOP', label: '一站式空间' }
      ],
      venues: [],
      venueLoading: false,
      myBookings: [],
      myLoading: false,
      myStatus: '',
      statusOptions: [
        { value: '', label: '全部' },
        { value: 'pending', label: '待审批' },
        { value: 'approved', label: '已通过' },
        { value: 'rejected', label: '已驳回' },
        { value: 'cancelled', label: '已撤回' }
      ],
      tasks: [],
      taskLoading: false,
      taskKeyword: '',
      taskCount: 0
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
    canBook() {
      return this.permissions.includes('stumanage:venue:book')
    },
    canApprove() {
      return this.permissions.includes('stumanage:venue:approve')
    },
    filteredVenues() {
      if (this.category === 'ALL') return this.venues
      return this.venues.filter(item => item.category === this.category)
    }
  },
  onLoad() {
    this.ensureAccess()
  },
  onShow() {
    if (this.initialized) {
      this.refreshActive()
      if (this.canApprove) this.loadTaskCount()
    }
  },
  methods: {
    async ensureAccess() {
      try {
        await ensureUserInfoLoaded(this)
      } catch (e) {
        // 权限加载失败时保留后端接口的最终校验
      }
      this.permissionReady = true
      if (!this.canBook && this.canApprove) {
        this.activeTab = 'approval'
      }
      this.initialized = true
      this.refreshActive()
      if (this.canApprove) this.loadTaskCount()
    },
    refreshActive() {
      if (this.activeTab === 'book' && this.canBook) this.loadVenues()
      if (this.activeTab === 'my' && this.canBook) this.loadMyBookings()
      if (this.activeTab === 'approval' && this.canApprove) this.loadTasks()
    },
    switchTab(tab) {
      if (this.activeTab === tab) return
      this.activeTab = tab
      this.refreshActive()
    },
    loadVenues() {
      this.venueLoading = true
      listEnabledVenue().then(res => {
        this.venues = res.data || []
      }).catch(() => {
        this.venues = []
      }).finally(() => {
        this.venueLoading = false
      })
    },
    loadMyBookings() {
      this.myLoading = true
      listMyBookings(this.myStatus).then(res => {
        this.myBookings = res.data || []
      }).catch(() => {
        this.myBookings = []
      }).finally(() => {
        this.myLoading = false
      })
    },
    loadTasks() {
      if (!this.canApprove) return
      this.taskLoading = true
      listBookingTasks(this.taskKeyword.trim()).then(res => {
        this.tasks = res.data || []
        this.loadTaskCount()
      }).catch(() => {
        this.tasks = []
      }).finally(() => {
        this.taskLoading = false
      })
    },
    loadTaskCount() {
      countBookingTasks().then(res => {
        this.taskCount = Number(res.data || 0)
      }).catch(() => {})
    },
    changeMyStatus(status) {
      this.myStatus = status
      this.loadMyBookings()
    },
    goBooking(item) {
      uni.navigateTo({
        url: '/pages/sub-work/venue/booking?venueId=' + item.id
      })
    },
    goDetail(item) {
      const taskParam = item.taskId ? '&taskId=' + item.taskId : ''
      uni.navigateTo({
        url: '/pages/sub-work/venue/detail?id=' + item.id + taskParam
      })
    },
    quickApprove(item) {
      uni.showModal({
        title: '审批通过',
        content: '通过 ' + item.applicantName + ' 的「' + item.activityName + '」预约？',
        editable: true,
        placeholderText: '审批意见，可不填',
        success: res => {
          if (!res.confirm) return
          approveBooking(item.id, item.taskId, (res.content || '').trim()).then(() => {
            uni.showToast({ title: '已通过', icon: 'success' })
            this.loadTasks()
          }).catch(() => {})
        }
      })
    },
    quickReject(item) {
      uni.showModal({
        title: '驳回预约',
        content: '驳回 ' + item.applicantName + ' 的「' + item.activityName + '」预约',
        editable: true,
        placeholderText: '请填写驳回理由',
        success: res => {
          if (!res.confirm) return
          const opinion = (res.content || '').trim()
          if (!opinion) {
            uni.showToast({ title: '请填写驳回理由', icon: 'none' })
            return
          }
          rejectBooking(item.id, item.taskId, opinion).then(() => {
            uni.showToast({ title: '已驳回', icon: 'success' })
            this.loadTasks()
          }).catch(() => {})
        }
      })
    },
    handleCancel(item) {
      uni.showModal({
        title: '撤回预约',
        content: '撤回「' + item.activityName + '」预约？',
        editable: true,
        placeholderText: '撤回原因',
        success: res => {
          if (!res.confirm) return
          cancelBooking(item.id, (res.content || '申请人撤回').trim()).then(() => {
            uni.showToast({ title: '已撤回', icon: 'success' })
            this.loadMyBookings()
          }).catch(() => {})
        }
      })
    },
    canCancelBooking(item) {
      if (item.status !== 'pending' && item.status !== 'approved') return false
      const start = new Date(String(item.useDate) + 'T' + String(item.startTime).slice(0, 8))
      return !isNaN(start.getTime()) && start.getTime() > Date.now()
    },
    categoryIcon(value) {
      return CATEGORY_ICONS[value] || 'calendar-filled'
    },
    categoryLabel(value) {
      return CATEGORY_LABELS[value] || '场地'
    },
    locationText(venue) {
      return [venue.campus, venue.buildingName, venue.floor].filter(Boolean).join(' · ') || '位置待完善'
    },
    statusLabel(status) {
      const map = {
        pending: '待审批',
        approved: '已通过',
        rejected: '已驳回',
        cancelled: '已撤回',
        expired: '已过期',
        finished: '已结束',
        no_show: '未到场'
      }
      return map[status] || status
    },
    conditionText(item) {
      const conditions = []
      if (item.externalGuest === '1') conditions.push('校外人员')
      if (item.crossCollege === '1') conditions.push('跨学院/部门')
      if (item.needMedia === '1') conditions.push('多媒体')
      if (item.needPower === '1') conditions.push('用电')
      return conditions.join(' · ')
    },
    shortTime(value) {
      return value ? String(value).slice(0, 5) : '--:--'
    }
  }
}
</script>

<style scoped>
.venue-page {
  min-height: 100vh;
  background: #f4f6f8;
  color: #172033;
}

.nav-band {
  position: sticky;
  top: 0;
  z-index: 20;
  padding: 16rpx 24rpx;
  background: #132238;
}

.nav-tabs {
  display: flex;
  border: 1rpx solid rgba(255, 255, 255, 0.16);
  border-radius: 8rpx;
  overflow: hidden;
}

.nav-tab {
  position: relative;
  flex: 1;
  height: 68rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: #cbd5e1;
}

.nav-tab.active {
  background: #1d4ed8;
  color: #fff;
}

.tab-badge {
  min-width: 30rpx;
  height: 30rpx;
  margin-left: 8rpx;
  padding: 0 7rpx;
  border-radius: 15rpx;
  background: #f59e0b;
  color: #fff;
  font-size: 19rpx;
  line-height: 30rpx;
  text-align: center;
}

.category-scroll,
.status-scroll {
  width: 100%;
  white-space: nowrap;
  background: #fff;
  border-bottom: 1rpx solid #e2e8f0;
}

.category-row,
.status-row {
  display: inline-flex;
  gap: 14rpx;
  padding: 18rpx 24rpx;
}

.category-chip,
.status-chip {
  padding: 12rpx 24rpx;
  border: 1rpx solid #d8e0e8;
  border-radius: 6rpx;
  background: #fff;
  font-size: 24rpx;
  color: #475569;
}

.category-chip.active,
.status-chip.active {
  border-color: #1d4ed8;
  background: #e8f0ff;
  color: #1d4ed8;
  font-weight: 500;
}

.venue-list,
.record-list {
  padding: 20rpx 24rpx 40rpx;
}

.venue-card,
.booking-card,
.task-card {
  margin-bottom: 18rpx;
  padding: 24rpx;
  border-radius: 8rpx;
  background: #fff;
  border: 1rpx solid #e5eaf0;
}

.venue-card-head {
  display: flex;
  align-items: flex-start;
  gap: 18rpx;
}

.venue-symbol {
  width: 72rpx;
  height: 72rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8rpx;
  flex-shrink: 0;
  background: #1d4ed8;
}

.category-sport {
  background: #047857;
}

.category-meeting {
  background: #1d4ed8;
}

.category-onestop {
  background: #b45309;
}

.venue-main {
  flex: 1;
  min-width: 0;
}

.venue-title-row {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex-wrap: wrap;
}

.venue-name {
  font-size: 30rpx;
  font-weight: 600;
  line-height: 1.35;
}

.venue-category {
  padding: 3rpx 10rpx;
  border-radius: 4rpx;
  background: #eef4ff;
  font-size: 20rpx;
  color: #1d4ed8;
}

.text-sport {
  background: #e7f6ef;
  color: #047857;
}

.text-onestop {
  background: #fff4e5;
  color: #b45309;
}

.venue-location {
  display: block;
  margin-top: 6rpx;
  font-size: 23rpx;
  color: #64748b;
}

.capacity-text {
  flex-shrink: 0;
  font-size: 32rpx;
  font-weight: 600;
  color: #172033;
}

.capacity-unit {
  margin-left: 3rpx;
  font-size: 20rpx;
  font-weight: 400;
  color: #94a3b8;
}

.venue-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx 22rpx;
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #edf1f5;
  font-size: 22rpx;
  color: #64748b;
}

.venue-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  margin-top: 18rpx;
}

.venue-notice {
  flex: 1;
  min-width: 0;
  font-size: 22rpx;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-button {
  width: 128rpx;
  height: 62rpx;
  margin: 0;
  padding: 0;
  border-radius: 6rpx;
  background: #1d4ed8;
  color: #fff;
  font-size: 25rpx;
  line-height: 62rpx;
}

.booking-card-head,
.task-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18rpx;
}

.booking-title-wrap {
  flex: 1;
  min-width: 0;
}

.booking-venue {
  display: block;
  font-size: 29rpx;
  font-weight: 600;
}

.booking-no {
  display: block;
  margin-top: 4rpx;
  font-size: 21rpx;
  color: #94a3b8;
}

.status-tag,
.pending-tag {
  flex-shrink: 0;
  padding: 5rpx 14rpx;
  border-radius: 4rpx;
  font-size: 21rpx;
}

.status-pending,
.pending-tag {
  background: #fff4e5;
  color: #b45309;
}

.status-approved {
  background: #e7f6ef;
  color: #047857;
}

.status-rejected {
  background: #fef0f0;
  color: #b91c1c;
}

.status-cancelled,
.status-expired,
.status-finished,
.status-no_show {
  background: #f1f5f9;
  color: #64748b;
}

.booking-time-row {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin-top: 18rpx;
  padding: 14rpx 16rpx;
  background: #f8fafc;
  font-size: 24rpx;
  color: #334155;
}

.booking-date {
  font-weight: 500;
}

.booking-clock {
  flex: 1;
}

.level-tag {
  padding: 3rpx 9rpx;
  border: 1rpx solid #bfdbfe;
  border-radius: 4rpx;
  font-size: 20rpx;
  color: #1d4ed8;
}

.booking-activity,
.task-activity {
  display: block;
  margin-top: 16rpx;
  font-size: 26rpx;
  font-weight: 500;
  color: #172033;
}

.booking-card-foot,
.task-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18rpx;
  margin-top: 16rpx;
}

.booking-detail {
  font-size: 22rpx;
  color: #64748b;
}

.booking-actions {
  display: flex;
  align-items: center;
  gap: 24rpx;
}

.text-action {
  font-size: 24rpx;
  color: #1d4ed8;
}

.text-action.danger {
  color: #b91c1c;
}

.task-toolbar {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 18rpx 24rpx;
  background: #fff;
  border-bottom: 1rpx solid #e2e8f0;
}

.task-search {
  flex: 1;
  height: 66rpx;
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 0 18rpx;
  border: 1rpx solid #d8e0e8;
  border-radius: 6rpx;
  background: #f8fafc;
}

.task-search-input {
  flex: 1;
  min-width: 0;
  font-size: 24rpx;
}

.refresh-text {
  font-size: 24rpx;
  color: #1d4ed8;
}

.task-main {
  display: flex;
  align-items: center;
  gap: 14rpx;
  flex-wrap: wrap;
}

.task-applicant {
  font-size: 29rpx;
  font-weight: 600;
}

.task-node {
  padding: 3rpx 9rpx;
  background: #f1f5f9;
  border-radius: 4rpx;
  font-size: 21rpx;
  color: #64748b;
}

.task-venue-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-top: 16rpx;
}

.task-venue {
  font-size: 26rpx;
  color: #334155;
}

.task-time-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx 24rpx;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: #64748b;
}

.task-condition {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-top: 14rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #edf1f5;
  font-size: 22rpx;
  color: #b45309;
}

.task-actions {
  justify-content: flex-end;
}

.task-button {
  height: 62rpx;
  margin: 0;
  padding: 0 26rpx;
  border-radius: 6rpx;
  font-size: 24rpx;
  line-height: 62rpx;
}

.task-button.subtle {
  background: #f1f5f9;
  color: #475569;
}

.task-button.reject {
  background: #fef2f2;
  color: #b91c1c;
}

.task-button.approve {
  background: #1d4ed8;
  color: #fff;
}

.empty-panel,
.loading-panel,
.no-access {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  padding: 90rpx 24rpx;
  font-size: 24rpx;
  color: #94a3b8;
}

.no-access {
  padding-top: 180rpx;
}

.no-access-title {
  font-size: 28rpx;
  color: #334155;
}

.no-access-sub {
  font-size: 23rpx;
  color: #94a3b8;
}
</style>
