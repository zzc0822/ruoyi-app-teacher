<template>
  <view class="booking-page">
    <view class="venue-head">
      <view :class="['venue-symbol', categoryClass]">
        <uni-icons :type="categoryIcon" size="26" color="#ffffff"></uni-icons>
      </view>
      <view class="venue-head-main">
        <view class="venue-title-row">
          <text class="venue-title">{{ venue.venueName || '场地预约' }}</text>
          <text class="category-tag">{{ categoryLabel(venue.category) }}</text>
        </view>
        <text class="venue-location">{{ locationText(venue) }}</text>
        <view class="venue-meta">
          <text>容量 {{ venue.capacity || '-' }} 人</text>
          <text>{{ shortTime(venue.openTime) }}-{{ shortTime(venue.closeTime) }}</text>
          <text>{{ venue.slotMinutes || 30 }} 分钟起约</text>
        </view>
      </view>
    </view>

    <view class="form-block">
      <view class="block-head">
        <text class="block-title">使用时间</text>
        <text class="block-note" v-if="durationText">{{ durationText }}</text>
      </view>
      <view class="field-row">
        <text class="field-label">使用日期</text>
        <picker mode="date" :value="form.useDate" :start="minDate" :end="maxDate" @change="onDateChange">
          <view class="field-value picker-value">
            <text>{{ form.useDate || '选择日期' }}</text>
            <uni-icons type="right" size="15" color="#94a3b8"></uni-icons>
          </view>
        </picker>
      </view>
      <view class="field-row">
        <text class="field-label">起止时间</text>
        <view class="time-summary">
          <text :class="{ placeholder: !form.startTime }">{{ form.startTime || '选择开始' }}</text>
          <text class="time-separator">至</text>
          <text :class="{ placeholder: !form.endTime }">{{ form.endTime || '选择结束' }}</text>
        </view>
      </view>

      <view class="time-area" v-if="venue.id">
        <view class="time-area-head">
          <text>可选时段</text>
          <text class="time-area-status" v-if="calendarLoading">加载中</text>
          <text class="time-area-clear" v-else-if="form.startTime" @click="clearTime">清空</text>
        </view>
        <view class="closed-note" v-if="closedDate">
          <uni-icons type="info" size="15" color="#b45309"></uni-icons>
          <text>该日期场地闭馆</text>
        </view>
        <view class="time-grid">
          <view
            v-for="item in times"
            :key="item.value"
            :class="[
              'time-chip',
              {
                disabled: item.disabled,
                selected: item.selected,
                start: item.value === form.startTime,
                end: item.value === form.endTime
              }
            ]"
            @click="selectTime(item)"
          >
            <text>{{ item.label }}</text>
          </view>
        </view>
        <view class="occupied-list" v-if="occupiedPeriods.length">
          <text class="occupied-label">不可用</text>
          <text class="occupied-item" v-for="item in occupiedPeriods" :key="item.key">{{ item.text }}</text>
        </view>
        <text class="rule-note">单次 {{ venue.minMinutes || 0 }}-{{ venue.maxMinutes || 0 }} 分钟，最多提前 {{ venue.advanceDays || 0 }} 天</text>
      </view>
    </view>

    <view class="form-block">
      <view class="block-head">
        <text class="block-title">活动信息</text>
      </view>
      <view class="field-row">
        <text class="field-label required">活动名称</text>
        <input v-model="form.activityName" class="field-input" maxlength="60" placeholder="会议、训练或活动名称" />
      </view>
      <view class="field-row">
        <text class="field-label required">活动类型</text>
        <picker mode="selector" :range="activityTypes" :value="activityTypeIndex" @change="onActivityTypeChange">
          <view class="field-value picker-value">
            <text :class="{ placeholder: !form.activityType }">{{ form.activityType || '选择类型' }}</text>
            <uni-icons type="right" size="15" color="#94a3b8"></uni-icons>
          </view>
        </picker>
      </view>
      <view class="field-row">
        <text class="field-label required">参与人数</text>
        <view class="number-wrap">
          <input v-model="form.headcount" class="field-input number-input" type="number" maxlength="5" placeholder="0" />
          <text class="unit-text">人</text>
        </view>
      </view>
      <view class="field-column">
        <text class="field-label">用途说明</text>
        <textarea v-model="form.purpose" class="field-textarea" maxlength="200" placeholder="场地布置、使用要求等" />
      </view>
    </view>

    <view class="form-block">
      <view class="block-head">
        <text class="block-title">预约条件</text>
        <text class="block-note">特殊条件可能增加审批级别</text>
      </view>
      <view class="switch-row">
        <view class="switch-copy">
          <text class="switch-title">有校外人员</text>
          <text class="switch-sub">校外人员进入校园或场地</text>
        </view>
        <switch :checked="form.externalGuest === '1'" color="#1d4ed8" @change="setFlag('externalGuest', $event)" />
      </view>
      <view class="switch-row">
        <view class="switch-copy">
          <text class="switch-title">跨学院或部门</text>
          <text class="switch-sub">参与人员来自多个单位</text>
        </view>
        <switch :checked="form.crossCollege === '1'" color="#1d4ed8" @change="setFlag('crossCollege', $event)" />
      </view>
      <view class="switch-row">
        <view class="switch-copy">
          <text class="switch-title">需要多媒体</text>
          <text class="switch-sub">音响、投影或话筒</text>
        </view>
        <switch :checked="form.needMedia === '1'" color="#1d4ed8" @change="setFlag('needMedia', $event)" />
      </view>
      <view class="switch-row">
        <view class="switch-copy">
          <text class="switch-title">需要用电</text>
          <text class="switch-sub">临时供电或大功率设备</text>
        </view>
        <switch :checked="form.needPower === '1'" color="#1d4ed8" @change="setFlag('needPower', $event)" />
      </view>
      <view class="switch-row">
        <view class="switch-copy">
          <text class="switch-title">需要保洁</text>
          <text class="switch-sub">活动前后增加清洁</text>
        </view>
        <switch :checked="form.needCleaning === '1'" color="#1d4ed8" @change="setFlag('needCleaning', $event)" />
      </view>
    </view>

    <view class="bottom-space"></view>
    <view class="submit-bar">
      <view class="submit-summary">
        <text class="submit-time">{{ form.useDate || '选择日期' }} {{ form.startTime || '--:--' }}-{{ form.endTime || '--:--' }}</text>
        <text class="submit-venue">{{ venue.venueName || '' }}</text>
      </view>
      <button class="submit-button" :loading="submitLoading" :disabled="submitLoading || !venue.id" @click="handleSubmit">提交预约</button>
    </view>
  </view>
</template>

<script>
import { getVenue, getVenueCalendar, submitBooking } from '@/api/stumanage/venue'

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
      venue: {},
      calendarLoading: false,
      submitLoading: false,
      bookings: [],
      blackouts: [],
      times: [],
      activityTypes: ['训练', '比赛', '会议', '宣讲', '志愿服务', '大型活动', '其他'],
      form: {
        venueId: null,
        useDate: '',
        startTime: '',
        endTime: '',
        headcount: '',
        activityName: '',
        activityType: '',
        purpose: '',
        externalGuest: '0',
        crossCollege: '0',
        needMedia: '0',
        needPower: '0',
        needCleaning: '0'
      }
    }
  },
  computed: {
    categoryIcon() {
      return CATEGORY_ICONS[this.venue.category] || 'calendar-filled'
    },
    categoryClass() {
      return 'category-' + String(this.venue.category || 'meeting').toLowerCase()
    },
    activityTypeIndex() {
      const index = this.activityTypes.indexOf(this.form.activityType)
      return index < 0 ? 0 : index
    },
    minDate() {
      return this.formatDate(new Date())
    },
    maxDate() {
      const date = new Date()
      date.setDate(date.getDate() + Number(this.venue.advanceDays || 14))
      return this.formatDate(date)
    },
    durationText() {
      if (!this.form.startTime || !this.form.endTime) return ''
      const minutes = this.timeToMinutes(this.form.endTime) - this.timeToMinutes(this.form.startTime)
      if (minutes <= 0) return ''
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      if (hours && rest) return hours + ' 小时 ' + rest + ' 分钟'
      if (hours) return hours + ' 小时'
      return rest + ' 分钟'
    },
    occupiedPeriods() {
      const periods = []
      this.bookings.forEach(item => {
        periods.push({
          key: 'b-' + item.bookingNo + '-' + item.startTime,
          text: this.shortTime(item.startTime) + '-' + this.shortTime(item.endTime)
        })
      })
      this.blackouts.forEach(item => {
        const text = item.startTime && item.endTime
          ? this.shortTime(item.startTime) + '-' + this.shortTime(item.endTime)
          : '全天'
        periods.push({ key: 'x-' + item.reason + '-' + text, text: text + (item.reason ? ' ' + item.reason : '') })
      })
      return periods
    },
    closedDate() {
      if (!this.form.useDate || !this.venue.closedWeekdays) return false
      const date = new Date(this.form.useDate + 'T00:00:00')
      if (isNaN(date.getTime())) return false
      const weekday = date.getDay() === 0 ? 7 : date.getDay()
      return String(this.venue.closedWeekdays).split(',').map(item => item.trim()).includes(String(weekday))
    }
  },
  onLoad(options) {
    this.form.venueId = options.venueId
    this.form.useDate = this.formatDate(new Date())
    this.loadVenue()
  },
  methods: {
    loadVenue() {
      if (!this.form.venueId) return
      getVenue(this.form.venueId).then(res => {
        this.venue = res.data || {}
        this.loadCalendar()
      }).catch(() => {
        uni.showToast({ title: '场地加载失败', icon: 'none' })
      })
    },
    loadCalendar() {
      if (!this.form.venueId || !this.form.useDate) return
      this.calendarLoading = true
      getVenueCalendar(this.form.venueId, this.form.useDate, this.form.useDate).then(res => {
        const data = res.data || {}
        this.bookings = data.bookings || []
        this.blackouts = data.blackouts || []
        this.buildTimes()
      }).catch(() => {
        this.bookings = []
        this.blackouts = []
        this.buildTimes()
      }).finally(() => {
        this.calendarLoading = false
      })
    },
    buildTimes() {
      const open = this.timeToMinutes(this.venue.openTime || '08:00')
      const close = this.timeToMinutes(this.venue.closeTime || '22:00')
      const step = Number(this.venue.slotMinutes || 30)
      const today = this.formatDate(new Date())
      const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes()
      const times = []
      for (let minute = open; minute <= close; minute += step) {
        const value = this.minutesToTime(minute)
        const blocked = this.isTimeBlocked(minute, step)
        const past = this.form.useDate === today && minute <= nowMinutes
        times.push({
          value,
          label: value,
          minute,
          disabled: blocked || past || this.closedDate
        })
      }
      this.times = times
      this.markTimeSelection()
    },
    isTimeBlocked(minute, step) {
      const inRange = (start, end) => {
        const startMinute = this.timeToMinutes(start)
        const endMinute = this.timeToMinutes(end)
        return minute >= startMinute && minute < endMinute
      }
      for (let i = 0; i < this.bookings.length; i += 1) {
        const item = this.bookings[i]
        if (inRange(item.startTime, item.endTime)) return true
      }
      for (let i = 0; i < this.blackouts.length; i += 1) {
        const item = this.blackouts[i]
        if (!item.startTime || !item.endTime) return true
        if (inRange(item.startTime, item.endTime)) return true
      }
      return false
    },
    markTimeSelection() {
      const start = this.form.startTime ? this.timeToMinutes(this.form.startTime) : -1
      const end = this.form.endTime ? this.timeToMinutes(this.form.endTime) : -1
      this.times = this.times.map(item => ({
        ...item,
        selected: start >= 0 && item.minute >= start && (end < 0 ? item.minute === start : item.minute <= end)
      }))
    },
    selectTime(item) {
      if (item.disabled) {
        uni.showToast({ title: '该时段不可用', icon: 'none' })
        return
      }
      const closeMinute = this.timeToMinutes(this.venue.closeTime || '22:00')
      if (!this.form.startTime && item.minute >= closeMinute) {
        uni.showToast({ title: '闭馆时间不能作为开始时间', icon: 'none' })
        return
      }
      if (!this.form.startTime || (this.form.startTime && this.form.endTime)) {
        this.form.startTime = item.value
        this.form.endTime = ''
        this.markTimeSelection()
        return
      }
      if (item.minute <= this.timeToMinutes(this.form.startTime)) {
        this.form.startTime = item.value
        this.form.endTime = ''
        this.markTimeSelection()
        return
      }
      const startIndex = this.times.findIndex(t => t.value === this.form.startTime)
      const endIndex = this.times.findIndex(t => t.value === item.value)
      const between = this.times.slice(startIndex + 1, endIndex)
      if (between.some(t => t.disabled)) {
        uni.showToast({ title: '所选区间包含不可用时段', icon: 'none' })
        return
      }
      const minutes = item.minute - this.timeToMinutes(this.form.startTime)
      if (this.venue.maxMinutes && minutes > Number(this.venue.maxMinutes)) {
        uni.showToast({ title: '单次最多 ' + this.venue.maxMinutes + ' 分钟', icon: 'none' })
        return
      }
      this.form.endTime = item.value
      this.markTimeSelection()
    },
    clearTime() {
      this.form.startTime = ''
      this.form.endTime = ''
      this.markTimeSelection()
    },
    onDateChange(e) {
      this.form.useDate = e.detail.value
      this.clearTime()
      this.loadCalendar()
    },
    onActivityTypeChange(e) {
      this.form.activityType = this.activityTypes[Number(e.detail.value)] || ''
    },
    setFlag(key, event) {
      this.form[key] = event.detail.value ? '1' : '0'
    },
    validate() {
      if (!this.form.useDate) return '请选择使用日期'
      if (!this.form.startTime || !this.form.endTime) return '请选择起止时间'
      const minutes = this.timeToMinutes(this.form.endTime) - this.timeToMinutes(this.form.startTime)
      if (minutes <= 0) return '结束时间必须晚于开始时间'
      if (this.venue.minMinutes && minutes < Number(this.venue.minMinutes)) {
        return '单次至少 ' + this.venue.minMinutes + ' 分钟'
      }
      if (this.venue.maxMinutes && minutes > Number(this.venue.maxMinutes)) {
        return '单次最多 ' + this.venue.maxMinutes + ' 分钟'
      }
      if (!this.form.activityName.trim()) return '请填写活动名称'
      if (!this.form.activityType) return '请选择活动类型'
      const headcount = Number(this.form.headcount)
      if (!headcount || headcount <= 0) return '参与人数必须大于 0'
      if (this.venue.capacity && headcount > Number(this.venue.capacity)) {
        return '参与人数超过场地容量 ' + this.venue.capacity
      }
      return ''
    },
    handleSubmit() {
      if (this.submitLoading) return
      const error = this.validate()
      if (error) {
        uni.showToast({ title: error, icon: 'none' })
        return
      }
      const conditionText = []
      if (this.form.externalGuest === '1') conditionText.push('有校外人员')
      if (this.form.crossCollege === '1') conditionText.push('跨学院或部门')
      uni.showModal({
        title: '提交预约',
        content: (conditionText.length ? conditionText.join('、') + '，' : '') + '提交后将按场地规则进入审批。',
        success: res => {
          if (res.confirm) this.doSubmit()
        }
      })
    },
    doSubmit() {
      this.submitLoading = true
      const payload = {
        ...this.form,
        headcount: Number(this.form.headcount),
        activityName: this.form.activityName.trim(),
        purpose: this.form.purpose.trim()
      }
      submitBooking(payload).then(res => {
        const booking = res.data || {}
        uni.showToast({ title: '预约已提交', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({
            url: '/pages/sub-work/venue/detail?id=' + booking.id
          })
        }, 500)
      }).catch(() => {}).finally(() => {
        this.submitLoading = false
      })
    },
    categoryLabel(value) {
      return CATEGORY_LABELS[value] || '场地'
    },
    locationText(venue) {
      return [venue.campus, venue.buildingName, venue.floor].filter(Boolean).join(' · ') || '位置待完善'
    },
    shortTime(value) {
      return value ? String(value).slice(0, 5) : '--:--'
    },
    timeToMinutes(value) {
      if (!value) return 0
      const parts = String(value).slice(0, 5).split(':')
      return Number(parts[0]) * 60 + Number(parts[1])
    },
    minutesToTime(minutes) {
      const hour = Math.floor(minutes / 60)
      const minute = minutes % 60
      return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0')
    },
    formatDate(date) {
      return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0')
    }
  }
}
</script>

<style scoped>
.booking-page {
  min-height: 100vh;
  background: #f4f6f8;
  color: #172033;
}

.venue-head {
  display: flex;
  align-items: flex-start;
  gap: 24rpx;
  padding: 32rpx 28rpx 36rpx;
  background: #132238;
  color: #fff;
}

.venue-symbol {
  width: 84rpx;
  height: 84rpx;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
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

.venue-head-main {
  flex: 1;
  min-width: 0;
}

.venue-title-row {
  display: flex;
  align-items: center;
  gap: 14rpx;
  flex-wrap: wrap;
}

.venue-title {
  font-size: 38rpx;
  line-height: 1.3;
  font-weight: 600;
}

.category-tag {
  padding: 4rpx 12rpx;
  border: 1rpx solid rgba(255, 255, 255, 0.45);
  border-radius: 6rpx;
  font-size: 22rpx;
  color: #dbeafe;
}

.venue-location {
  display: block;
  margin-top: 8rpx;
  font-size: 25rpx;
  color: #cbd5e1;
}

.venue-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10rpx 24rpx;
  margin-top: 18rpx;
  font-size: 23rpx;
  color: #93c5fd;
}

.form-block {
  margin-top: 20rpx;
  padding: 28rpx;
  background: #fff;
  border-top: 1rpx solid #e2e8f0;
  border-bottom: 1rpx solid #e2e8f0;
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16rpx;
  margin-bottom: 8rpx;
}

.block-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #172033;
}

.block-note {
  font-size: 22rpx;
  color: #1d4ed8;
}

.field-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  min-height: 88rpx;
  border-bottom: 1rpx solid #edf1f5;
}

.field-row:last-child {
  border-bottom: none;
}

.field-label {
  width: 150rpx;
  font-size: 26rpx;
  color: #475569;
  flex-shrink: 0;
}

.field-label.required::after {
  content: '*';
  margin-left: 4rpx;
  color: #dc2626;
}

.field-input {
  flex: 1;
  min-width: 0;
  font-size: 26rpx;
  text-align: right;
  color: #172033;
}

.field-value {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8rpx;
  font-size: 26rpx;
  color: #172033;
}

.time-summary {
  display: flex;
  align-items: center;
  gap: 12rpx;
  font-size: 26rpx;
  color: #172033;
}

.time-separator {
  color: #94a3b8;
}

.field-column {
  padding-top: 22rpx;
}

.field-textarea {
  width: 100%;
  height: 132rpx;
  margin-top: 14rpx;
  padding: 16rpx;
  box-sizing: border-box;
  font-size: 25rpx;
  line-height: 1.5;
  color: #172033;
  background: #f8fafc;
  border: 1rpx solid #e2e8f0;
  border-radius: 8rpx;
}

.number-wrap {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.number-input {
  width: 130rpx;
  text-align: right;
}

.unit-text {
  font-size: 25rpx;
  color: #64748b;
}

.time-area {
  margin-top: 22rpx;
  padding-top: 20rpx;
  border-top: 1rpx solid #edf1f5;
}

.time-area-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16rpx;
  font-size: 24rpx;
  color: #64748b;
}

.closed-note {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 14rpx;
  padding: 12rpx 14rpx;
  background: #fff7ed;
  font-size: 22rpx;
  color: #b45309;
}

.time-area-status,
.time-area-clear {
  font-size: 22rpx;
  color: #1d4ed8;
}

.time-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12rpx;
}

.time-chip {
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1rpx solid #cbd5e1;
  border-radius: 6rpx;
  background: #fff;
  font-size: 23rpx;
  color: #334155;
}

.time-chip.disabled {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #94a3b8;
  text-decoration: line-through;
}

.time-chip.selected {
  background: #e0ecff;
  border-color: #1d4ed8;
  color: #1e3a8a;
}

.time-chip.start,
.time-chip.end {
  background: #1d4ed8;
  border-color: #1d4ed8;
  color: #fff;
}

.occupied-list {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8rpx 14rpx;
  margin-top: 16rpx;
}

.occupied-label {
  font-size: 22rpx;
  color: #94a3b8;
}

.occupied-item {
  font-size: 22rpx;
  color: #b45309;
}

.rule-note {
  display: block;
  margin-top: 14rpx;
  font-size: 22rpx;
  line-height: 1.5;
  color: #94a3b8;
}

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20rpx;
  min-height: 94rpx;
  border-bottom: 1rpx solid #edf1f5;
}

.switch-row:last-child {
  border-bottom: none;
}

.switch-copy {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.switch-title {
  font-size: 26rpx;
  color: #172033;
}

.switch-sub {
  font-size: 22rpx;
  color: #94a3b8;
}

.placeholder {
  color: #94a3b8;
}

.bottom-space {
  height: 150rpx;
}

.submit-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1rpx solid #e2e8f0;
  z-index: 10;
}

.submit-summary {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}

.submit-time {
  font-size: 25rpx;
  color: #172033;
  font-weight: 500;
}

.submit-venue {
  font-size: 21rpx;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.submit-button {
  width: 220rpx;
  height: 84rpx;
  margin: 0;
  padding: 0;
  border-radius: 8rpx;
  background: #1d4ed8;
  color: #fff;
  font-size: 28rpx;
  font-weight: 500;
  line-height: 84rpx;
}

.submit-button[disabled] {
  background: #93b4ee;
  color: #f8fafc;
}
</style>
