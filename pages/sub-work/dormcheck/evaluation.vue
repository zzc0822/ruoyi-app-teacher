<template>
  <view class="ev-page">
    <view class="ev-hero">
      <view class="hero-top">
        <view class="hero-main">
          <text class="hero-title">宿舍检查评比</text>
          <text class="hero-scope">{{ scope.label || '正在读取视野' }}</text>
        </view>
        <view class="hero-refresh" @click="load">
          <uni-icons type="refreshempty" size="17" color="#64748b" />
        </view>
      </view>
      <picker mode="selector" :range="semesterNames" :value="semesterIndex" @change="onSemesterChange">
        <view class="hero-semester">
          <uni-icons type="calendar" size="14" color="#94a3b8" />
          <text class="hs-name">{{ semester.semesterName || '当前学期' }}</text>
          <text class="hs-range" v-if="semesterRange">{{ semesterRange }}</text>
          <uni-icons type="bottom" size="12" color="#94a3b8" />
        </view>
      </picker>
      <view class="kpi-grid">
        <view class="kpi">
          <text class="kpi-num">{{ summary.roomCount || 0 }}</text>
          <text class="kpi-label">参评宿舍</text>
        </view>
        <view class="kpi">
          <text class="kpi-num" :class="toneOf(summary.avgScore)">{{ fmt(summary.avgScore) }}</text>
          <text class="kpi-label">学期均分</text>
        </view>
        <view class="kpi">
          <text class="kpi-num warn">{{ summary.lowRoomCount || 0 }}</text>
          <text class="kpi-label">低分宿舍</text>
        </view>
        <view class="kpi">
          <text class="kpi-num danger">{{ summary.alertCount || 0 }}</text>
          <text class="kpi-label">需重点关注</text>
        </view>
      </view>
    </view>

    <view class="alert-bar" v-if="summary.alertCount" @click="tab = 'alerts'">
      <uni-icons type="info-filled" size="17" color="#d97706" />
      <view class="alert-copy">
        <text class="alert-title">本学期 {{ summary.alertCount }} 间宿舍需要重点关注</text>
        <text class="alert-sub">红色 {{ summary.redCount || 0 }} 间 · 橙色 {{ summary.orangeCount || 0 }} 间 · 黄色 {{ summary.yellowCount || 0 }} 间</text>
      </view>
      <text class="alert-link">查看名单</text>
    </view>

    <scroll-view scroll-x class="tab-scroll">
      <view class="tab-row">
        <text class="tab" v-for="t in tabs" :key="t.key" :class="{ active: tab === t.key }" @click="tab = t.key">
          {{ t.label }}<text v-if="t.count" class="tab-count">{{ t.count }}</text>
        </text>
      </view>
    </scroll-view>

    <view class="rule-line" v-if="tab === 'rooms'">
      <text class="rule-text">综合得分 = 均分 70% + 整改及时率 20% + 安全分 10% - 重复低分扣分</text>
      <text class="rule-link" @click="openRubric">评分标准</text>
    </view>

    <view class="ev-body" v-if="!loading">
      <block v-if="tab === 'rooms'">
        <view class="room-card" v-for="r in visibleRooms" :key="r.roomId" @click="openRoom(r)">
          <view class="rc-top">
            <view class="rc-main">
              <text class="rc-room">{{ r.buildingName }} · {{ r.roomNo }}</text>
              <text class="rc-sub">{{ r.classNames || '未匹配班级' }} · {{ r.counselorNames || '未匹配辅导员' }}</text>
            </view>
            <view class="rc-grade" :class="'g-' + r.grade">
              <text class="rg-num">{{ fmt(r.compositeScore) }}</text>
              <text class="rg-tier">{{ r.grade }}</text>
            </view>
          </view>
          <view class="rc-meta">
            <text class="meta">均分 <text :class="'m-' + toneOf(r.avgScore)">{{ fmt(r.avgScore) }}</text></text>
            <text class="meta">最低 {{ fmt(r.minScore) }}</text>
            <text class="meta">{{ r.checkCount || 0 }} 次检查</text>
            <text class="meta" v-if="r.emptyCount">无人 {{ r.emptyCount }}</text>
            <text class="meta" v-if="r.refusedCount">拒检 {{ r.refusedCount }}</text>
          </view>
          <view class="rc-alert" v-if="r.alertLevel !== 'none'">
            <text class="alert-dot" :class="'d-' + r.alertLevel"></text>
            <text class="rc-alert-text">{{ alertLabel(r.alertLevel) }} · {{ r.alertReason }}</text>
          </view>
          <text class="rc-rank" v-if="r.rankNo">第 {{ r.rankNo }} 名</text>
        </view>
        <view class="empty-box" v-if="!rooms.length">
          <text>当前视野下暂无宿舍检查数据</text>
        </view>
        <view class="more-tip" v-else-if="visibleRooms.length < rooms.length">
          <text>上拉加载更多（{{ visibleRooms.length }}/{{ rooms.length }}）</text>
        </view>
      </block>

      <block v-if="tab === 'alerts'">
        <view class="room-card" v-for="r in alerts" :key="r.roomId" @click="openRoom(r)">
          <view class="rc-top">
            <view class="rc-main">
              <text class="rc-room">{{ r.buildingName }} · {{ r.roomNo }}</text>
              <text class="rc-sub">{{ r.classNames || '未匹配班级' }} · {{ r.counselorNames || '未匹配辅导员' }}</text>
            </view>
            <text class="alert-tag" :class="'t-' + r.alertLevel">{{ alertLabel(r.alertLevel) }}</text>
          </view>
          <view class="rc-meta">
            <text class="meta">均分 {{ fmt(r.avgScore) }}</text>
            <text class="meta">最近 {{ fmt(r.lastScore) }}</text>
            <text class="meta">综合 {{ fmt(r.compositeScore) }}</text>
          </view>
          <view class="rc-reason">{{ r.alertReason }}</view>
        </view>
        <view class="empty-box" v-if="!alerts.length">
          <text>本学期没有需要预警的宿舍</text>
        </view>
      </block>

      <block v-if="tab === 'counselors'">
        <view class="rank-row" v-for="(c, idx) in counselorRank" :key="c.counselorName + idx">
          <text class="rank-idx" :class="{ top: idx < 3 }">{{ idx + 1 }}</text>
          <view class="rank-main">
            <text class="rank-name">{{ c.counselorName }}</text>
            <text class="rank-sub">{{ c.roomCount }} 间 · 低分 {{ c.lowRoomCount || 0 }} · 预警 {{ c.alertCount || 0 }}</text>
          </view>
          <view class="rank-score">
            <text class="rs-num">{{ fmt(c.avgComposite) }}</text>
            <text class="rs-label">综合均分</text>
          </view>
        </view>
        <view class="empty-box" v-if="!counselorRank.length">
          <text>暂无辅导员汇总数据</text>
        </view>
      </block>

      <block v-if="tab === 'classes'">
        <view class="rank-row" v-for="(c, idx) in classRank" :key="c.className + idx">
          <text class="rank-idx" :class="{ top: idx < 3 }">{{ idx + 1 }}</text>
          <view class="rank-main">
            <text class="rank-name">{{ c.className }}</text>
            <text class="rank-sub">{{ c.roomCount }} 间 · 低分 {{ c.lowRoomCount || 0 }} · 预警 {{ c.alertCount || 0 }}</text>
          </view>
          <view class="rank-score">
            <text class="rs-num">{{ fmt(c.avgComposite) }}</text>
            <text class="rs-label">综合均分</text>
          </view>
        </view>
        <view class="empty-box" v-if="!classRank.length">
          <text>暂无班级汇总数据</text>
        </view>
      </block>
    </view>

    <view class="loading-tip" v-if="loading">
      <text>加载中...</text>
    </view>

    <view class="sheet-mask" v-if="detailOpen" @click="closeDetail"></view>
    <view class="detail-sheet" v-if="detailOpen">
      <view class="sheet-head">
        <view class="sh-main">
          <text class="sh-title">{{ detail.room ? detail.room.buildingName + ' · ' + detail.room.roomNo : '' }}</text>
          <text class="sh-sub">{{ detail.room ? (detail.room.classNames || '未匹配班级') + ' · ' + (detail.room.counselorNames || '未匹配辅导员') : '' }}</text>
        </view>
        <view class="sh-close" @click="closeDetail">
          <uni-icons type="closeempty" size="18" color="#64748b" />
        </view>
      </view>
      <scroll-view scroll-y class="sheet-scroll" v-if="detail.room">
        <view class="sh-alert" v-if="detail.room.alertLevel !== 'none'">
          <text class="alert-dot" :class="'d-' + detail.room.alertLevel"></text>
          <text>{{ alertLabel(detail.room.alertLevel) }} · {{ detail.room.alertReason }}</text>
        </view>
        <view class="sh-kpis">
          <view class="sh-kpi"><text class="sk-num">{{ fmt(detail.room.compositeScore) }}</text><text class="sk-label">综合 · {{ detail.room.grade }} 级</text></view>
          <view class="sh-kpi"><text class="sk-num">{{ fmt(detail.room.avgScore) }}</text><text class="sk-label">学期均分</text></view>
          <view class="sh-kpi"><text class="sk-num">{{ fmt(detail.room.minScore) }}</text><text class="sk-label">最低分</text></view>
          <view class="sh-kpi"><text class="sk-num">{{ detail.room.checkCount || 0 }}</text><text class="sk-label">检查次数</text></view>
        </view>
        <view class="sh-sec" v-if="trend.length">
          <text class="sh-sec-title">本学期得分走势</text>
          <view class="trend">
            <view class="trend-col" v-for="(t, idx) in trend" :key="idx">
              <text class="trend-score">{{ t.score }}</text>
              <view class="trend-bar" :class="'b-' + toneOf(t.score)" :style="{ height: barHeight(t.score) + 'rpx' }"></view>
              <text class="trend-date">{{ shortDate(t.date) }}</text>
            </view>
          </view>
        </view>
        <view class="sh-sec">
          <text class="sh-sec-title">检查记录</text>
          <view class="rec-row" v-for="r in detail.records" :key="r.recordId">
            <view class="rec-main">
              <text class="rec-date">{{ r.checkDate }}</text>
              <text class="rec-checker">{{ r.checkerName || '检查人员' }}</text>
              <text class="rec-remark" v-if="cleanRemark(r.remark)">{{ cleanRemark(r.remark) }}</text>
            </view>
            <view class="rec-right">
              <text class="rec-score" :class="'m-' + toneOf(r.finalScore)" v-if="r.checkResult === 'normal'">{{ fmt(r.finalScore) }}</text>
              <text class="rec-score is-empty" v-else>{{ r.checkResult === 'refused' ? '拒检' : '无人' }}</text>
              <text class="rec-deduct" v-if="r.checkResult === 'normal' && r.deductScore > 0">扣 {{ fmt(r.deductScore) }}</text>
              <text class="rec-flag" v-if="r.contrabandFlag === '1'">违禁品</text>
            </view>
          </view>
          <view class="empty-box" v-if="!detail.records.length">
            <text>本学期暂无检查记录</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <view class="sheet-mask" v-if="rubricOpen" @click="rubricOpen = false"></view>
    <view class="detail-sheet rubric-sheet" v-if="rubricOpen">
      <view class="sheet-head">
        <view class="sh-main">
          <text class="sh-title">宿舍检查评分标准</text>
          <text class="sh-sub">基础分 100 分，按检查项逐条扣分</text>
        </view>
        <view class="sh-close" @click="rubricOpen = false">
          <uni-icons type="closeempty" size="18" color="#64748b" />
        </view>
      </view>
      <scroll-view scroll-y class="sheet-scroll">
        <view class="rubric-group" v-for="g in rubricGroups" :key="g.key">
          <text class="rubric-cat">{{ g.label }}</text>
          <view class="rubric-row" v-for="it in g.items" :key="it.itemId">
            <view class="rubric-main">
              <text class="rubric-name">{{ it.itemName }}</text>
              <text class="rubric-flag" v-if="it.needPhoto === '1' || it.needRectify === '1'">
                {{ it.needPhoto === '1' ? '需拍照' : '' }}{{ it.needPhoto === '1' && it.needRectify === '1' ? ' · ' : '' }}{{ it.needRectify === '1' ? '要求整改' : '' }}
              </text>
            </view>
            <text class="rubric-score" v-if="it.deductFlag !== '0'">-{{ it.deductScore }}</text>
            <text class="rubric-score is-muted" v-else>不计分</text>
          </view>
        </view>
        <view class="empty-box" v-if="!rubricLoading && !rubricItems.length">
          <text>暂无启用的评分项</text>
        </view>
        <view class="loading-tip" v-if="rubricLoading">
          <text>加载中...</text>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script>
import { getDormEvalOverview, getDormEvalRoom, listEnabledCheckItems } from '@/api/work/dormcheck'

export default {
  data() {
    return {
      loading: false,
      tab: 'rooms',
      semesterId: null,
      semester: {},
      semesters: [],
      scope: {},
      summary: {},
      rooms: [],
      alerts: [],
      counselorRank: [],
      classRank: [],
      roomLimit: 60,
      rubricOpen: false,
      rubricLoading: false,
      rubricItems: [],
      detailOpen: false,
      detail: { room: null, records: [] },
      trend: []
    }
  },
  computed: {
    semesterNames() {
      return this.semesters.map(s => s.semesterName)
    },
    semesterIndex() {
      const idx = this.semesters.findIndex(s => String(s.semesterId) === String(this.semesterId))
      return idx < 0 ? 0 : idx
    },
    semesterRange() {
      if (!this.semester.beginDate || !this.semester.endDate) return ''
      return this.semester.beginDate + ' 至 ' + this.semester.endDate
    },
    visibleRooms() {
      return this.rooms.slice(0, this.roomLimit)
    },
    tabs() {
      return [
        { key: 'rooms', label: '宿舍排名', count: this.rooms.length },
        { key: 'alerts', label: '低分预警', count: this.alerts.length },
        { key: 'counselors', label: '辅导员', count: this.counselorRank.length },
        { key: 'classes', label: '班级', count: this.classRank.length }
      ]
    },
    rubricGroups() {
      const map = {}
      const order = []
      this.rubricItems.forEach(it => {
        const key = it.category || 'other'
        if (!map[key]) {
          map[key] = { key, label: this.categoryLabel(key), items: [] }
          order.push(key)
        }
        map[key].items.push(it)
      })
      return order.map(k => map[k])
    }
  },
  onLoad() {
    this.load()
  },
  onPullDownRefresh() {
    this.load()
  },
  onReachBottom() {
    if (this.tab === 'rooms' && this.roomLimit < this.rooms.length) {
      this.roomLimit += 60
    }
  },
  methods: {
    load() {
      this.loading = true
      const params = { semesterId: this.semesterId || undefined }
      getDormEvalOverview(params).then(res => {
        const d = res.data || {}
        this.semester = d.semester || {}
        this.semesters = d.semesters || []
        this.scope = d.scope || {}
        this.summary = d.summary || {}
        this.rooms = d.rooms || []
        this.roomLimit = 60
        this.alerts = d.alerts || []
        this.counselorRank = d.counselorRank || []
        this.classRank = d.classRank || []
        if (!this.semesterId && this.semester.semesterId) this.semesterId = this.semester.semesterId
      }).finally(() => {
        this.loading = false
        uni.stopPullDownRefresh()
      })
    },
    onSemesterChange(e) {
      const s = this.semesters[Number(e.detail.value)]
      if (!s) return
      this.semesterId = s.semesterId
      this.load()
    },
    openRoom(row) {
      this.detailOpen = true
      this.detail = { room: row, records: [] }
      this.trend = []
      getDormEvalRoom(row.roomId, { semesterId: this.semesterId }).then(res => {
        const d = res.data || {}
        this.detail = { room: d.room || row, records: d.records || [] }
        this.trend = (d.records || [])
          .filter(r => r.checkResult === 'normal' && r.finalScore != null)
          .slice()
          .reverse()
          .map(r => ({ date: r.checkDate, score: Number(r.finalScore) }))
      })
    },
    closeDetail() {
      this.detailOpen = false
    },
    openRubric() {
      this.rubricOpen = true
      if (this.rubricItems.length) return
      this.rubricLoading = true
      listEnabledCheckItems({}).then(res => {
        this.rubricItems = res.data || []
      }).finally(() => {
        this.rubricLoading = false
      })
    },
    categoryLabel(v) {
      return { hygiene: '内务卫生', safety: '安全', discipline: '纪律', other: '其他' }[v] || '其他'
    },
    fmt(v) {
      if (v === null || v === undefined || v === '') return '--'
      return Number(v).toFixed(1).replace(/\.0$/, '')
    },
    toneOf(score) {
      if (score === null || score === undefined || score === '') return 'none'
      const n = Number(score)
      if (n < 60) return 'danger'
      if (n < 70) return 'warn'
      if (n < 85) return 'pass'
      return 'good'
    },
    alertLabel(level) {
      return { red: '红色预警', orange: '橙色预警', yellow: '黄色提醒' }[level] || ''
    },
    barHeight(score) {
      return Math.max(8, Math.round(Number(score) * 0.62))
    },
    shortDate(date) {
      return date ? String(date).slice(5) : ''
    },
    cleanRemark(v) {
      return String(v || '').replace(/^\[导入\]\s*/, '').trim()
    }
  }
}
</script>

<style scoped>
page {
  background: #f2f5f9;
}
.ev-page {
  min-height: 100vh;
  padding-bottom: 30rpx;
  background: #f2f5f9;
}
.ev-hero {
  padding: 26rpx 30rpx 30rpx;
  color: #fff;
  background: #1f4d8f;
}
.hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}
.hero-main {
  display: flex;
  flex-direction: column;
}
.hero-title {
  font-size: 36rpx;
  font-weight: 600;
  line-height: 1.2;
}
.hero-scope {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.72);
}
.hero-refresh {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  background: rgba(255, 255, 255, 0.14);
  border-radius: 50%;
}
.hero-semester {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-top: 18rpx;
  padding: 10rpx 16rpx;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8rpx;
}
.hs-name {
  font-size: 23rpx;
}
.hs-range {
  font-size: 19rpx;
  color: rgba(255, 255, 255, 0.6);
}
.kpi-grid {
  display: flex;
  gap: 12rpx;
  margin-top: 20rpx;
}
.kpi {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16rpx 12rpx;
  background: rgba(255, 255, 255, 0.12);
  border-radius: 8rpx;
}
.kpi-num {
  font-size: 38rpx;
  font-weight: 600;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
}
.kpi-label {
  margin-top: 4rpx;
  font-size: 21rpx;
  color: rgba(255, 255, 255, 0.7);
}
.kpi-num.good { color: #7ee2b8; }
.kpi-num.pass { color: #fde68a; }
.kpi-num.warn { color: #fbbf24; }
.kpi-num.danger { color: #fca5a5; }
.alert-bar {
  display: flex;
  align-items: center;
  gap: 14rpx;
  margin: 20rpx 24rpx 0;
  padding: 18rpx 20rpx;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8rpx;
}
.alert-copy {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.alert-title {
  font-size: 25rpx;
  font-weight: 600;
  color: #9a3412;
}
.alert-sub {
  margin-top: 4rpx;
  font-size: 21rpx;
  color: #b45309;
}
.alert-link {
  font-size: 23rpx;
  color: #c2410c;
}
.tab-scroll {
  margin-top: 20rpx;
  white-space: nowrap;
}
.tab-row {
  display: inline-flex;
  gap: 10rpx;
  padding: 0 24rpx;
}
.tab {
  display: inline-flex;
  align-items: center;
  padding: 10rpx 22rpx;
  font-size: 24rpx;
  color: #64748b;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 999rpx;
}
.tab.active {
  color: #1f4d8f;
  background: #eaf1fb;
  border-color: #b8cbe7;
  font-weight: 600;
}
.tab-count {
  margin-left: 6rpx;
  font-size: 19rpx;
  color: #94a3b8;
}
.tab.active .tab-count { color: #1f4d8f; }
.rule-line {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin: 14rpx 24rpx 0;
  font-size: 20rpx;
  line-height: 1.5;
  color: #7b8794;
}
.rule-text {
  flex: 1;
}
.rule-link {
  flex: none;
  padding: 4rpx 14rpx;
  font-size: 20rpx;
  color: #2563eb;
  background: #fff;
  border: 1rpx solid #cbdff6;
  border-radius: 999rpx;
}
.ev-body {
  padding: 14rpx 24rpx 0;
}
.room-card {
  margin-bottom: 14rpx;
  padding: 22rpx 22rpx 18rpx;
  background: #fff;
  border: 1px solid #e5ebf3;
  border-radius: 12rpx;
}
.rc-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
}
.rc-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.rc-room {
  font-size: 27rpx;
  font-weight: 600;
  color: #1e293b;
}
.rc-sub {
  margin-top: 5rpx;
  font-size: 21rpx;
  color: #7b8794;
}
.rc-grade {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 86rpx;
}
.rg-num {
  font-size: 34rpx;
  font-weight: 600;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: #1e293b;
}
.rg-tier {
  margin-top: 2rpx;
  font-size: 18rpx;
  font-weight: 600;
}
.g-A .rg-tier { color: #059669; }
.g-B .rg-tier { color: #2563eb; }
.g-C .rg-tier { color: #d97706; }
.g-D .rg-tier { color: #dc2626; }
.rc-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8rpx 22rpx;
  margin-top: 12rpx;
  font-size: 21rpx;
  color: #64748b;
}
.m-good { color: #059669; font-weight: 600; }
.m-pass { color: #b45309; font-weight: 600; }
.m-warn { color: #d97706; font-weight: 600; }
.m-danger { color: #dc2626; font-weight: 600; }
.m-none { color: #94a3b8; }
.rc-alert {
  display: flex;
  align-items: flex-start;
  gap: 8rpx;
  margin-top: 12rpx;
  padding: 10rpx 14rpx;
  background: #fff7f7;
  border-radius: 6rpx;
}
.alert-dot {
  flex: none;
  width: 12rpx;
  height: 12rpx;
  margin-top: 7rpx;
  border-radius: 50%;
}
.d-red, .t-red { background: #dc2626; }
.d-orange, .t-orange { background: #ea580c; }
.d-yellow, .t-yellow { background: #d97706; }
.rc-alert-text {
  flex: 1;
  font-size: 21rpx;
  line-height: 1.45;
  color: #b91c1c;
}
.rc-rank {
  display: block;
  margin-top: 10rpx;
  font-size: 20rpx;
  color: #94a3b8;
}
.alert-tag {
  flex: none;
  padding: 4rpx 12rpx;
  font-size: 20rpx;
  color: #fff;
  border-radius: 6rpx;
}
.rc-reason {
  margin-top: 10rpx;
  font-size: 21rpx;
  line-height: 1.45;
  color: #b91c1c;
}
.rank-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  margin-bottom: 12rpx;
  padding: 18rpx 20rpx;
  background: #fff;
  border: 1px solid #e5ebf3;
  border-radius: 12rpx;
}
.rank-idx {
  width: 40rpx;
  font-size: 26rpx;
  font-weight: 600;
  text-align: center;
  color: #94a3b8;
}
.rank-idx.top { color: #1f4d8f; }
.rank-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.rank-name {
  font-size: 25rpx;
  color: #1e293b;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.rank-sub {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: #7b8794;
}
.rank-score {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.rs-num {
  font-size: 30rpx;
  font-weight: 600;
  color: #1e293b;
  font-variant-numeric: tabular-nums;
}
.rs-label {
  font-size: 18rpx;
  color: #94a3b8;
}
.empty-box, .loading-tip {
  padding: 40rpx 0;
  font-size: 22rpx;
  text-align: center;
  color: #94a3b8;
}
.more-tip {
  padding: 8rpx 0 26rpx;
  font-size: 20rpx;
  text-align: center;
  color: #94a3b8;
}
.sheet-mask {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 90;
}
.detail-sheet {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  height: 76vh;
  display: flex;
  flex-direction: column;
  background: #f2f5f9;
  border-radius: 20rpx 20rpx 0 0;
  z-index: 100;
}
.sheet-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16rpx;
  padding: 26rpx 28rpx 18rpx;
  background: #fff;
  border-radius: 20rpx 20rpx 0 0;
}
.sh-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.sh-title {
  font-size: 29rpx;
  font-weight: 600;
  color: #1e293b;
}
.sh-sub {
  margin-top: 5rpx;
  font-size: 21rpx;
  color: #7b8794;
}
.sh-close {
  padding: 4rpx;
}
.sheet-scroll {
  flex: 1;
  min-height: 0;
  padding: 0 28rpx 40rpx;
  box-sizing: border-box;
}
.sh-alert {
  display: flex;
  align-items: flex-start;
  gap: 10rpx;
  margin-top: 18rpx;
  padding: 14rpx 16rpx;
  font-size: 22rpx;
  line-height: 1.45;
  color: #b91c1c;
  background: #fff1f2;
  border-radius: 8rpx;
}
.sh-kpis {
  display: flex;
  gap: 10rpx;
  margin-top: 18rpx;
}
.sh-kpi {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16rpx 12rpx;
  background: #fff;
  border: 1px solid #e5ebf3;
  border-radius: 8rpx;
}
.sk-num {
  font-size: 30rpx;
  font-weight: 600;
  color: #1e293b;
  font-variant-numeric: tabular-nums;
}
.sk-label {
  margin-top: 3rpx;
  font-size: 19rpx;
  color: #7b8794;
}
.sh-sec {
  margin-top: 24rpx;
}
.sh-sec-title {
  display: block;
  margin-bottom: 12rpx;
  font-size: 24rpx;
  font-weight: 600;
  color: #334155;
}
.trend {
  display: flex;
  align-items: flex-end;
  gap: 10rpx;
  height: 150rpx;
  padding: 10rpx 14rpx 0;
  overflow-x: auto;
  background: #fff;
  border: 1px solid #e5ebf3;
  border-radius: 8rpx;
  box-sizing: border-box;
}
.trend-col {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 52rpx;
  height: 140rpx;
}
.trend-score {
  font-size: 18rpx;
  color: #7b8794;
  line-height: 1.2;
}
.trend-bar {
  width: 20rpx;
  margin-top: 3rpx;
  background: #93c5fd;
  border-radius: 3rpx 3rpx 0 0;
}
.b-good { background: #34d399; }
.b-pass { background: #fbbf24; }
.b-warn { background: #fb923c; }
.b-danger { background: #f87171; }
.trend-date {
  margin-top: 4rpx;
  font-size: 17rpx;
  color: #94a3b8;
}
.rec-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 16rpx 18rpx;
  margin-bottom: 10rpx;
  background: #fff;
  border: 1px solid #e5ebf3;
  border-radius: 8rpx;
}
.rec-main {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.rec-date {
  font-size: 23rpx;
  color: #1e293b;
}
.rec-checker {
  margin-top: 3rpx;
  font-size: 19rpx;
  color: #94a3b8;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.rec-remark {
  margin-top: 3rpx;
  font-size: 19rpx;
  line-height: 1.4;
  color: #b45309;
}
.rec-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}
.rec-score {
  font-size: 28rpx;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.rec-score.is-empty { color: #7b8794; font-size: 22rpx; }
.rec-deduct {
  font-size: 18rpx;
  color: #dc2626;
}
.rec-flag {
  font-size: 18rpx;
  color: #b45309;
}
.rubric-group {
  margin-top: 22rpx;
}
.rubric-group:first-child {
  margin-top: 16rpx;
}
.rubric-cat {
  display: block;
  margin-bottom: 8rpx;
  font-size: 22rpx;
  font-weight: 600;
  color: #334155;
}
.rubric-row {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 14rpx 18rpx;
  margin-bottom: 8rpx;
  background: #fff;
  border: 1rpx solid #e5ebf3;
  border-radius: 8rpx;
}
.rubric-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.rubric-name {
  font-size: 23rpx;
  color: #1e293b;
}
.rubric-flag {
  margin-top: 3rpx;
  font-size: 18rpx;
  color: #94a3b8;
}
.rubric-score {
  flex: none;
  font-size: 26rpx;
  font-weight: 600;
  color: #dc2626;
  font-variant-numeric: tabular-nums;
}
.rubric-score.is-muted { color: #94a3b8; font-weight: 500; }
</style>
