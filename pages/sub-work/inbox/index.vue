<template>
  <view class="inbox-page">
    <view class="summary-strip">
      <view class="summary-item" :class="{ active: tab === 'action' }" @click="switchTab('action')">
        <text class="summary-value">{{ counts.action || 0 }}</text>
        <text class="summary-label">待我处理</text>
      </view>
      <view class="summary-item danger" :class="{ active: tab === 'overdue' }" @click="switchTab('overdue')">
        <text class="summary-value">{{ counts.overdue || 0 }}</text>
        <text class="summary-label">已超期</text>
      </view>
      <view class="summary-item" :class="{ active: tab === 'note' }" @click="switchTab('note')">
        <text class="summary-value">{{ counts.note || 0 }}</text>
        <text class="summary-label">个人提醒</text>
      </view>
    </view>

    <view class="search-bar">
      <uni-icons type="search" size="18" color="#8a94a6"></uni-icons>
      <input
        v-model="keyword"
        class="search-input"
        confirm-type="search"
        placeholder="搜索事项、学生、学号"
        @confirm="reload"
      />
      <text v-if="keyword" class="search-clear" @click="clearKeyword">清除</text>
    </view>

    <view class="tab-bar">
      <view :class="['tab-item', tab === 'action' ? 'active' : '']" @click="switchTab('action')">
        <text>待处理</text>
      </view>
      <view :class="['tab-item', tab === 'overdue' ? 'active' : '']" @click="switchTab('overdue')">
        <text>超期</text>
      </view>
      <view :class="['tab-item', tab === 'note' ? 'active' : '']" @click="switchTab('note')">
        <text>提醒</text>
      </view>
    </view>

    <scroll-view scroll-y class="list-scroll" @scrolltolower="loadMore">
      <view
        v-for="item in list"
        :key="item.workItemId"
        class="item-card"
        :class="{ 'is-overdue': item.overdue, 'is-note': item.itemClass === 'note' }"
        @click="openDetail(item)"
      >
        <view class="item-head">
          <text class="item-title">{{ item.title }}</text>
          <text v-if="item.itemClass === 'note'" class="type-tag note">提醒</text>
          <text v-else-if="item.priority === 'crisis'" class="type-tag crisis">紧急</text>
          <text v-else-if="item.priority === 'high'" class="type-tag follow">关注</text>
        </view>
        <view v-if="item.summary" class="item-summary">{{ item.summary }}</view>
        <view v-if="item.studentName || item.className" class="item-person">
          <uni-icons type="person" size="14" color="#8a94a6"></uni-icons>
          <text>{{ item.studentName || '班级事项' }}</text>
          <text v-if="item.className" class="person-class">{{ item.className }}</text>
        </view>
        <view class="item-foot">
          <text class="source-text">{{ item.nodeName || item.sourceLabel || '统一待办' }}</text>
          <view class="deadline-wrap">
            <text v-if="item.overdue" class="overdue-text">超期{{ item.stuckDays ? ' ' + item.stuckDays + ' 天' : '' }}</text>
            <text v-else-if="item.deadline" class="deadline-text">截止 {{ shortTime(item.deadline) }}</text>
            <text v-else class="deadline-text">未设时限</text>
          </view>
        </view>
      </view>

      <view v-if="!loading && list.length === 0" class="empty-state">
        <uni-icons type="checkbox" size="42" color="#c3cad6"></uni-icons>
        <text class="empty-title">{{ emptyTitle }}</text>
        <text class="empty-sub">新的审批和待办会自动进入这里</text>
      </view>

      <view v-if="list.length > 0" class="load-state">
        <text v-if="loading">正在加载</text>
        <text v-else-if="finished">已全部加载</text>
        <text v-else>上拉加载更多</text>
      </view>
    </scroll-view>

    <view class="safe-bottom"></view>
  </view>
</template>

<script>
import { listInbox, getInboxCount } from '@/api/work/inbox'

export default {
  data() {
    return {
      tab: 'action',
      keyword: '',
      list: [],
      counts: {},
      pageNum: 1,
      pageSize: 20,
      total: 0,
      loading: false,
      finished: false,
      searchTimer: null
    }
  },
  computed: {
    emptyTitle() {
      if (this.tab === 'overdue') return '没有超期事项'
      if (this.tab === 'note') return '暂无个人提醒'
      return '待办已清空'
    }
  },
  onShow() {
    this.reload()
  },
  onPullDownRefresh() {
    this.reload().finally(() => uni.stopPullDownRefresh())
  },
  watch: {
    keyword() {
      clearTimeout(this.searchTimer)
      this.searchTimer = setTimeout(() => this.reload(), 350)
    }
  },
  methods: {
    switchTab(tab) {
      if (this.tab === tab) return
      this.tab = tab
      this.reload()
    },
    clearKeyword() {
      this.keyword = ''
    },
    buildParams() {
      const params = {
        keyword: this.keyword,
        pageNum: this.pageNum,
        pageSize: this.pageSize,
        excludeNote: this.tab !== 'note'
      }
      if (this.tab === 'overdue') {
        params.overdueOnly = true
      }
      if (this.tab === 'note') {
        params.itemType = 'note'
      }
      return params
    },
    reload() {
      this.pageNum = 1
      this.finished = false
      return this.loadData(true)
    },
    loadMore() {
      if (this.loading || this.finished) return
      this.pageNum++
      this.loadData(false)
    },
    loadData(reset) {
      if (this.loading) return Promise.resolve()
      this.loading = true
      return Promise.all([
        listInbox(this.buildParams()),
        reset ? getInboxCount() : Promise.resolve(null)
      ]).then(([res, countRes]) => {
        const rows = (res && res.rows) || []
        this.list = reset ? rows : this.list.concat(rows)
        this.total = (res && res.total) || 0
        this.finished = this.list.length >= this.total
        if (countRes && countRes.data) {
          this.counts = countRes.data
        }
      }).catch(() => {
        if (reset) this.list = []
      }).finally(() => {
        this.loading = false
      })
    },
    openDetail(item) {
      uni.navigateTo({
        url: '/pages/sub-work/inbox/detail?id=' + item.workItemId
      })
    },
    shortTime(value) {
      if (!value) return ''
      const text = String(value)
      return text.length >= 16 ? text.substring(5, 16) : text
    }
  }
}
</script>

<style lang="scss" scoped>
.inbox-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f3f5f8;
  box-sizing: border-box;
}

.summary-strip {
  display: flex;
  margin: 20rpx 24rpx 16rpx;
  background: #fff;
  border-radius: 12rpx;
  border: 1rpx solid #e7ebf1;
  overflow: hidden;
}

.summary-item {
  flex: 1;
  padding: 22rpx 8rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6rpx;
  border-right: 1rpx solid #eef1f5;
}

.summary-item:last-child {
  border-right: none;
}

.summary-item.active {
  background: #f2f7ff;
}

.summary-value {
  font-size: 38rpx;
  line-height: 1;
  color: #1f2d3d;
  font-weight: 600;
}

.summary-item.danger .summary-value {
  color: #d84a4a;
}

.summary-label {
  font-size: 22rpx;
  color: #7a8699;
}

.search-bar {
  margin: 0 24rpx 14rpx;
  padding: 0 20rpx;
  height: 72rpx;
  background: #fff;
  border: 1rpx solid #e7ebf1;
  border-radius: 10rpx;
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.search-input {
  flex: 1;
  font-size: 26rpx;
  color: #1f2d3d;
}

.search-clear {
  font-size: 24rpx;
  color: #2f6fed;
}

.tab-bar {
  display: flex;
  margin: 0 24rpx;
  background: #e9edf3;
  border-radius: 10rpx;
  padding: 5rpx;
}

.tab-item {
  flex: 1;
  height: 60rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: #647186;
  border-radius: 8rpx;
}

.tab-item.active {
  background: #fff;
  color: #1f2d3d;
  font-weight: 600;
  box-shadow: 0 2rpx 8rpx rgba(31, 45, 61, 0.08);
}

.list-scroll {
  flex: 1;
  height: 0;
  margin-top: 16rpx;
  padding: 0 24rpx;
  box-sizing: border-box;
}

.item-card {
  background: #fff;
  border: 1rpx solid #e7ebf1;
  border-left: 6rpx solid #2f6fed;
  border-radius: 10rpx;
  padding: 22rpx 22rpx 18rpx;
  margin-bottom: 14rpx;
}

.item-card.is-overdue {
  border-left-color: #d84a4a;
}

.item-card.is-note {
  border-left-color: #2f9e73;
}

.item-head {
  display: flex;
  align-items: flex-start;
  gap: 12rpx;
}

.item-title {
  flex: 1;
  font-size: 29rpx;
  line-height: 1.4;
  color: #1f2d3d;
  font-weight: 600;
}

.type-tag {
  flex-shrink: 0;
  font-size: 20rpx;
  line-height: 1;
  padding: 8rpx 12rpx;
  border-radius: 6rpx;
  color: #fff;
}

.type-tag.crisis {
  background: #d84a4a;
}

.type-tag.follow {
  background: #d79a2b;
}

.type-tag.note {
  background: #2f9e73;
}

.item-summary {
  margin-top: 10rpx;
  font-size: 24rpx;
  line-height: 1.55;
  color: #647186;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.item-person {
  margin-top: 12rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
  font-size: 24rpx;
  color: #435066;
}

.person-class {
  color: #8a94a6;
}

.item-foot {
  margin-top: 14rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #f1f3f6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.source-text {
  font-size: 22rpx;
  color: #7a8699;
}

.deadline-wrap {
  flex-shrink: 0;
}

.deadline-text {
  font-size: 22rpx;
  color: #8a94a6;
}

.overdue-text {
  font-size: 22rpx;
  color: #d84a4a;
  font-weight: 600;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120rpx 0 60rpx;
  gap: 12rpx;
}

.empty-title {
  margin-top: 8rpx;
  font-size: 28rpx;
  color: #435066;
  font-weight: 600;
}

.empty-sub {
  font-size: 23rpx;
  color: #9aa4b2;
}

.load-state {
  text-align: center;
  padding: 20rpx 0 30rpx;
  font-size: 22rpx;
  color: #9aa4b2;
}

.safe-bottom {
  height: env(safe-area-inset-bottom);
}
</style>
