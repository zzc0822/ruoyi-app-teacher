<template>
  <view class="page-container">
    <!-- 顶部统计+新增 -->
    <view class="top-row">
      <view class="stats-card">
        <view class="stats-row">
          <view class="stats-item">
            <text class="stats-num blue">{{ supplementCount }}</text>
            <text class="stats-label">待补充</text>
          </view>
          <view class="stats-item">
            <text class="stats-num">{{ pendingCount }}</text>
            <text class="stats-label">待审批</text>
          </view>
          <view class="stats-item">
            <text class="stats-num orange">{{ approvedCount }}</text>
            <text class="stats-label">已批准</text>
          </view>
          <view class="stats-item">
            <text class="stats-num red">{{ overdueCount }}</text>
            <text class="stats-label">逾期未归</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 统计概览 -->
    <view class="stats-overview" v-if="showStatsOverview">
      <view class="overview-header" @click="showStatsOverview = false">
        <text class="overview-title">{{ isCollegeLeaderRole ? '按辅导员分组统计' : '我的统计' }}</text>
        <text class="overview-toggle">收起 ↑</text>
      </view>
      <!-- 书记视图：按辅导员分组 -->
      <view v-if="isCollegeLeaderRole" class="counselor-stats-list">
        <view class="counselor-stat-item" v-for="(item, idx) in counselorStats" :key="idx">
          <view class="counselor-stat-header">
            <view class="counselor-rank" :class="'rank-' + (idx < 3 ? idx + 1 : 'n')">{{ idx + 1 }}</view>
            <text class="counselor-stat-name">{{ item.counselorName || '未知' }}</text>
            <view class="counselor-stat-badges">
              <text class="stat-badge blue">{{ item.total || 0 }}条</text>
              <text class="stat-badge orange" v-if="item.pending">{{ item.pending }}待审</text>
              <text class="stat-badge green" v-if="item.approved">{{ item.approved }}已批</text>
              <text class="stat-badge red" v-if="item.rejected">{{ item.rejected }}拒绝</text>
            </view>
          </view>
          <view class="counselor-stat-bar">
            <view class="bar-fill bar-done" :style="'width:' + getApprovalPercent(item) + '%'"></view>
          </view>
        </view>
        <view class="empty-tip" v-if="counselorStats.length === 0"><text>暂无数据</text></view>
      </view>
      <!-- 辅导员视图：个人统计 -->
      <view v-else class="personal-stats">
        <view class="personal-stats-row">
          <view class="personal-stat-item">
            <text class="ps-num">{{ personalStats.total || 0 }}</text>
            <text class="ps-label">总记录</text>
          </view>
          <view class="personal-stat-item">
            <text class="ps-num orange">{{ personalStats.pending || 0 }}</text>
            <text class="ps-label">待审批</text>
          </view>
          <view class="personal-stat-item">
            <text class="ps-num green">{{ personalStats.approved || 0 }}</text>
            <text class="ps-label">已批准</text>
          </view>
          <view class="personal-stat-item">
            <text class="ps-num red">{{ personalStats.rejected || 0 }}</text>
            <text class="ps-label">已拒绝</text>
          </view>
        </view>
        <view class="completion-bar" v-if="(personalStats.total || 0) > 0">
          <view class="completion-fill" :style="'width:' + approvalRate + '%'"></view>
          <text class="completion-text">批准率 {{ approvalRate }}%</text>
        </view>
      </view>
    </view>
    <view class="stats-overview-mini" v-if="!showStatsOverview" @click="showStatsOverview = true">
      <text class="mini-title">{{ isCollegeLeaderRole ? '辅导员统计' : '我的统计' }}</text>
      <text class="mini-toggle">展开 ↓</text>
    </view>

    <!-- PC端提示 -->
    <view class="pc-tip-bar">
      <uni-icons type="info" size="14" color="#e43d33"></uni-icons>
      <text class="pc-tip-text">代学生请假请前往PC端操作</text>
    </view>

    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrap">
        <uni-easyinput 
          v-model="searchKey" 
          :placeholder="selectedStudent ? '已选择: ' + selectedStudent.studentName : '搜索学生姓名/学号'"
          @input="onSearchInput"
          @confirm="searchStudents" 
          clearable 
          @clear="clearSelection"
          @focus="onSearchFocus"
        >
          <template #right>
            <uni-icons type="search" size="18" @click="searchStudents"></uni-icons>
          </template>
        </uni-easyinput>
      </view>

      <!-- 搜索结果下拉列表 -->
      <view class="search-dropdown" v-if="showStudentPicker && studentList.length > 0">
        <scroll-view scroll-y class="dropdown-list">
          <view class="dropdown-item" v-for="stu in studentList" :key="stu.xh" @click="selectStudent(stu)">
            <view class="student-main">
              <text class="student-name">{{ stu.studentName }}</text>
              <text class="student-xh">{{ stu.xh }}</text>
            </view>
            <view class="student-extra">
              <text class="student-class">{{ stu.bjjc || stu.bjmc || '' }}</text>
              <!-- 显示请假统计 -->
              <text class="leave-badge" v-if="stu.totalCount > 0">
                {{ stu.totalCount }}条请假
                <text v-if="stu.pendingCount > 0">({{ stu.pendingCount }}待审)</text>
              </text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-bar">
      <view :class="['filter-item', activeTab === 'all' ? 'active' : '']" @click="switchTab('all')">全部</view>
      <view :class="['filter-item', activeTab === 'supplement' ? 'active' : '']" @click="switchTab('supplement')">待补充</view>
      <view :class="['filter-item', activeTab === 'pending' ? 'active' : '']" @click="switchTab('pending')">待审批</view>
      <view :class="['filter-item', activeTab === 'approved' ? 'active' : '']" @click="switchTab('approved')">已批准</view>
      <view :class="['filter-item', activeTab === 'rejected' ? 'active' : '']" @click="switchTab('rejected')">已拒绝</view>
      <view :class="['filter-item', activeTab === 'forward' ? 'active' : '']" @click="switchTab('forward')">转上级</view>
    </view>

    <!-- 请假列表 -->
    <scroll-view scroll-y class="list-scroll" @scrolltolower="loadMore">
      <view class="list-item" v-for="(item, index) in list" :key="index" @click="goDetail(item)">
        <view class="item-header">
          <view class="item-left">
            <text class="item-name">{{ item.studentName }}</text>
            <text class="item-class">{{ item.bjjc || item.bjmc || '' }}</text>
          </view>
          <text :class="['item-status', 'status-' + item.approvalStatus]">
            {{ formatStatus(item.approvalStatus) }}
          </text>
        </view>
        <view class="item-body">
          <view class="item-row">
            <text class="item-label">类型</text>
            <text class="item-value">{{ formatLeaveType(item.leaveType) }}</text>
            <text class="item-days">{{ item.leaveDays }}天</text>
          </view>
          <view class="item-row">
            <text class="item-label">时间</text>
            <text class="item-value">{{ formatDate(item.startTime) }} ~ {{ formatDate(item.endTime) }}</text>
          </view>
          <view class="item-row" v-if="item.destination">
            <text class="item-label">目的地</text>
            <text class="item-value">{{ item.destination }}</text>
          </view>
          <view class="item-row" v-if="item.transportType">
            <text class="item-label">交通</text>
            <text class="item-value">{{ formatTransport(item.transportType) }} {{ item.transportInfo || '' }}</text>
          </view>
        </view>
        <view class="approval-flow">
          <view class="flow-line">
            <text class="flow-role">辅导员</text>
            <view class="flow-name-wrap">
              <text class="flow-name">{{ item.counselorName || '未分配' }}</text>
              <text class="flow-phone" v-if="item.counselorPhone">{{ item.counselorPhone }}</text>
            </view>
            <text :class="['flow-state', counselorStageClass(item)]">{{ counselorStageText(item) }}</text>
          </view>
          <view class="flow-line" v-if="hasSecretaryStage(item)">
            <text class="flow-role">书记</text>
            <text class="flow-name">{{ secretaryStageName(item) }}</text>
            <text :class="['flow-state', secretaryStageClass(item)]">{{ secretaryStageText(item) }}</text>
          </view>
        </view>
        <!-- 附件缩略图区域 -->
        <view class="item-attach" v-if="getDisplayAttachments(item).length > 0">
          <text class="attach-label">{{ getAttachLabel(item) }}</text>
          <view class="attach-thumbs">
            <image
              v-for="(att, ai) in getDisplayAttachments(item)"
              :key="ai"
              :src="getAttachSrc(att)"
              mode="aspectFill"
              class="attach-thumb"
              @click.stop="previewAttach(item, ai)"
            ></image>
          </view>
        </view>
        <view class="item-footer" v-if="item.leaveReason">
          <text class="item-reason">事由：{{ item.leaveReason }}</text>
        </view>
        <view class="item-footer" v-if="item.returnStatus && item.approvalStatus === 'approved'">
          <text :class="['return-status', 'return-' + item.returnStatus]">
            销假：{{ formatReturnStatus(item.returnStatus) }}
          </text>
        </view>
        <!-- 仅当前身份可处理的节点显示审批操作 -->
        <view class="item-actions" v-if="canApproveItem(item) || canForwardItem(item)" @click.stop>
          <view class="action-btn approve-btn" v-if="canApproveItem(item)" @click="quickApprove(item, $event)">批准</view>
          <view class="action-btn reject-btn" v-if="canApproveItem(item)" @click="quickReject(item, $event)">拒绝</view>
          <view class="action-btn forward-btn" v-if="canForwardItem(item)" @click="quickForward(item, $event)">转上级</view>
          <view class="action-btn detail-btn" @click="goDetail(item)">详情</view>
        </view>
      </view>
      <view class="empty-tip" v-if="!loading && list.length === 0">
        <text>暂无请假记录</text>
      </view>
      <uni-load-more :status="loadStatus" v-else></uni-load-more>
    </scroll-view>
  </view>
</template>

<script>
import { listLeave, approvalLeave } from '@/api/work/leave'
import { getModuleOverview, getModuleStatsByCounselor } from '@/api/student/moduleStats'
import { isSecretary, isCounselor, isAdmin } from '@/utils/role'
import { resolveImg } from '@/utils/image'

function isDean(roles) {
  return (roles || []).some(role => {
    const roleName = typeof role === 'string' ? role : (role && role.roleName) || ''
    const roleKey = typeof role === 'string' ? role : (role && role.roleKey) || ''
    return roleName.indexOf('院长') >= 0 || String(roleKey).toLowerCase().indexOf('yuanzhang') >= 0
  })
}

export default {
  data() {
    return {
      activeTab: 'all',
      searchKey: '',
      queryParam: {
        pageNum: 1,
        pageSize: 20,
        approvalStatus: undefined,
        studentName: undefined,
        xh: undefined
      },
      list: [],
      total: 0,
      loadStatus: 'more',
      loading: false,
      // 统计
      supplementCount: 0,
      pendingCount: 0,
      approvedCount: 0,
      overdueCount: 0,
      // 学生选择
      showStudentPicker: false,
      studentList: [],
      selectedStudent: null,
      // 统计概览
      isSecretaryRole: false,
      isDeanRole: false,
      isCounselorRole: false,
      isAdminRole: false,
      showStatsOverview: true,
      counselorStats: [],
      personalStats: { total: 0, pending: 0, approved: 0, rejected: 0 }
    }
  },
  computed: {
    isCollegeLeaderRole() {
      return this.isSecretaryRole || this.isDeanRole
    },
    approvalRate() {
      const total = this.personalStats.total || 0
      const approved = this.personalStats.approved || 0
      return total > 0 ? Math.round((approved / total) * 100) : 0
    }
  },
  onLoad() {
    this.checkRole()
  },
  onShow() {
    this.refresh()
  },
  methods: {
    checkRole() {
      let roles = []
      try { roles = uni.getStorageSync('user_roles') || [] } catch (e) {}
      if (!Array.isArray(roles) || roles.length === 0) {
        const store = this.$store
        if (store && store.state && store.state.user && store.state.user.roles) {
          roles = store.state.user.roles
        }
      }
      this.isSecretaryRole = isSecretary(roles)
      this.isDeanRole = isDean(roles)
      this.isCounselorRole = isCounselor(roles)
      this.isAdminRole = isAdmin(roles)
      this.loadOverviewStats()
    },
    loadOverviewStats() {
      if (this.isCollegeLeaderRole) {
        getModuleStatsByCounselor('leave').then(res => {
          const data = res.data || []
          this.counselorStats = data.sort((a, b) => (b.total || 0) - (a.total || 0))
        }).catch(() => {})
      } else {
        getModuleOverview().then(res => {
          if (res.data && res.data.leave) {
            this.personalStats = res.data.leave
          }
        }).catch(() => {})
      }
    },
    getApprovalPercent(item) {
      const total = item.total || 0
      const approved = item.approved || 0
      return total > 0 ? Math.round((approved / total) * 100) : 0
    },
    // 搜索输入（防抖）
    onSearchInput() {
      clearTimeout(this.searchTimer)
      this.searchTimer = setTimeout(() => {
        this.searchStudents()
      }, 500)
    },
    // 搜索框聚焦
    onSearchFocus() {
      // 如果有搜索内容，重新显示下拉
      if (this.searchKey.trim() && this.studentList.length > 0) {
        this.showStudentPicker = true
      }
    },
    // 搜索学生列表（直接按姓名或学号搜索请假记录关联的学生）
    searchStudents() {
      const key = this.searchKey.trim()
      if (!key) {
        this.studentList = []
        this.showStudentPicker = false
        this.refresh()
        return
      }
      // 纯数字按学号查询，否则按姓名查询
      const isNumber = /^\d+$/.test(key)
      const query = isNumber
        ? { pageNum: 1, pageSize: 20, xh: key }
        : { pageNum: 1, pageSize: 20, studentName: key }
      // 直接查请假列表，提取唯一学生
      listLeave({ ...query, pageSize: 200 }).then(leaveRes => {
        const records = leaveRes.rows || []
        if (records.length === 0) {
          this.studentList = []
          this.showStudentPicker = false
          return
        }
        // 按学号去重，并统计每个学生的请假数量
        const map = {}
        records.forEach(r => {
          if (!map[r.xh]) {
            map[r.xh] = { xh: r.xh, studentName: r.studentName, bjjc: r.bjjc, bjmc: r.bjmc, totalCount: 0, pendingCount: 0 }
          }
          map[r.xh].totalCount++
          if (r.approvalStatus === 'pending') map[r.xh].pendingCount++
        })
        this.studentList = Object.values(map)
        this.showStudentPicker = this.studentList.length > 0
      }).catch(() => {
        this.studentList = []
        this.showStudentPicker = false
      })
    },
    // 选择学生
    selectStudent(stu) {
      this.showStudentPicker = false
      this.selectedStudent = stu
      // 加载该学生的请假记录
      this.queryParam.xh = stu.xh
      this.queryParam.studentName = undefined
      this.queryParam.pageNum = 1
      this.list = []
      this.getList()
    },
    // 清除选择
    clearSelection() {
      this.searchKey = ''
      this.studentList = []
      this.showStudentPicker = false
      this.selectedStudent = null
      this.queryParam.xh = undefined
      this.queryParam.studentName = undefined
      this.queryParam.pageNum = 1
      this.list = []
      this.getList()
    },
    refresh() {
      this.queryParam.pageNum = 1
      this.list = []
      this.getList()
      this.loadStats()
    },
    loadStats() {
      // 待补充数
      listLeave({ pageNum: 1, pageSize: 1, approvalStatus: 'supplement' }).then(res => {
        this.supplementCount = res.total || 0
      }).catch(() => {})
      // 待审批数
      listLeave({ pageNum: 1, pageSize: 1, approvalStatus: 'pending' }).then(res => {
        this.pendingCount = res.total || 0
      }).catch(() => {})
      // 已批准数
      listLeave({ pageNum: 1, pageSize: 1, approvalStatus: 'approved' }).then(res => {
        this.approvedCount = res.total || 0
      }).catch(() => {})
      // 逾期未归数
      listLeave({ pageNum: 1, pageSize: 1, approvalStatus: 'approved', returnStatus: 'overdue' }).then(res => {
        this.overdueCount = res.total || 0
      }).catch(() => {})
    },
    switchTab(tab) {
      this.activeTab = tab
      this.queryParam.approvalStatus = tab === 'all' ? undefined : tab
      this.queryParam.pageNum = 1
      this.list = []
      this.getList()
    },
    handleSearch() {
      const key = this.searchKey.trim()
      // 同时按姓名和学号模糊查询（后端会用OR连接）
      this.queryParam.studentName = key || undefined
      this.queryParam.xh = key || undefined
      this.queryParam.pageNum = 1
      this.list = []
      this.getList()
    },
    handleClear() {
      this.searchKey = ''
      this.queryParam.studentName = undefined
      this.queryParam.xh = undefined
      this.queryParam.pageNum = 1
      this.list = []
      this.getList()
    },
    getList() {
      // 防止重复加载
      if (this.loading) return
      
      this.loading = true
      this.loadStatus = 'loading'
      
      listLeave(this.queryParam).then(res => {
        const rows = res.rows || []
        
        // 第一页替换，其他页追加
        if (this.queryParam.pageNum === 1) {
          this.list = rows
        } else {
          this.list = [...this.list, ...rows]
        }
        
        this.total = res.total || 0
        
        // 更新加载状态
        if (this.list.length >= this.total) {
          this.loadStatus = 'noMore'
        } else {
          this.loadStatus = 'more'
        }
      }).catch((err) => { 
        this.loadStatus = 'more'
        uni.showToast({
          title: '加载失败',
          icon: 'none'
        })
      }).finally(() => {
        this.loading = false
      })
    },
    loadMore() {
      if (this.list.length < this.total) {
        this.queryParam.pageNum++
        this.getList()
      }
    },
    goDetail(item) {
      uni.navigateTo({ url: `/pages/sub-work/leave/detail?id=${item.id}` })
    },
    isLongLeave(item) {
      return Number(item && item.leaveDays) > 3
    },
    canApproveItem(item) {
      if (!item || item.approvalStatus !== 'pending') return false
      const level = item.approvalLevel || (this.isLongLeave(item) ? 'secretary' : 'counselor')
      if (this.isAdminRole) return true
      if (level === 'counselor') {
        return this.isCounselorRole
      }
      if (level === 'secretary') {
        return this.isSecretaryRole || this.isDeanRole
      }
      return false
    },
    canForwardItem(item) {
      if (!item || item.approvalStatus !== 'pending') return false
      const level = item.approvalLevel || (this.isLongLeave(item) ? 'secretary' : 'counselor')
      if (level !== 'counselor' || !this.isLongLeave(item)) return false
      return this.isAdminRole || this.isCounselorRole
    },
    quickApprove(item, e) {
      if (!this.canApproveItem(item)) {
        uni.showToast({ title: '当前身份无权审批该申请', icon: 'none' })
        return
      }
      uni.showModal({
        title: '确认批准',
        content: `批准 ${item.studentName} 的请假申请？`,
        success: (res) => {
          if (res.confirm) {
            approvalLeave({
              id: item.id,
              approvalStatus: 'approved',
              approvalRemark: '小程序快捷审批通过'
            }).then(() => {
              uni.showToast({ title: '已批准', icon: 'success' })
              this.refresh()
            }).catch(() => {
              uni.showToast({ title: '审批失败', icon: 'none' })
            })
          }
        }
      })
    },
    quickReject(item, e) {
      if (!this.canApproveItem(item)) {
        uni.showToast({ title: '当前身份无权审批该申请', icon: 'none' })
        return
      }
      uni.showModal({
        title: '确认拒绝',
        content: `拒绝 ${item.studentName} 的请假申请？`,
        editable: true,
        placeholderText: '请输入拒绝理由',
        success: (res) => {
          if (res.confirm) {
            approvalLeave({
              id: item.id,
              approvalStatus: 'rejected',
              approvalRemark: res.content || '小程序快捷审批拒绝'
            }).then(() => {
              uni.showToast({ title: '已拒绝', icon: 'success' })
              this.refresh()
            }).catch(() => {
              uni.showToast({ title: '审批失败', icon: 'none' })
            })
          }
        }
      })
    },
    quickForward(item, e) {
      if (!this.canForwardItem(item)) {
        uni.showToast({ title: '当前身份无权转办该申请', icon: 'none' })
        return
      }
      uni.showModal({
        title: '转学院书记审批',
        content: '',
        editable: true,
        placeholderText: '请输入转办意见',
        success: (res) => {
          if (!res.confirm) return
          const remark = (res.content || '').trim()
          if (!remark) {
            uni.showToast({ title: '转办必须填写意见', icon: 'none' })
            return
          }
          approvalLeave({
            id: item.id,
            approvalStatus: 'forward',
            approvalRemark: remark
          }).then(() => {
            uni.showToast({ title: '已转学院书记', icon: 'success' })
            this.refresh()
          }).catch((err) => {
            uni.showToast({ title: (err && (err.msg || err.message)) || '转办失败', icon: 'none' })
          })
        }
      })
    },
    formatStatus(val) {
      const map = {
        supplement: '待补充',
        pending: '待审批',
        approved: '已批准',
        rejected: '已拒绝',
        forward: '转上级审批'
      }
      return map[val] || val || '未知'
    },
    formatLeaveType(val) {
      const map = { sick: '病假', personal: '事假', public: '公假', other: '其他' }
      return map[val] || val || '未知'
    },
    hasSecretaryStage(item) {
      if (!item) return false
      return item.approvalLevel === 'secretary' || Number(item.leaveDays || 0) > 3
    },
    counselorStageText(item) {
      if (!item) return ''
      if (Number(item.leaveDays || 0) > 3) return '带班辅导员'
      if (item.approvalLevel === 'secretary') return '已转上级'
      if (item.approvalStatus === 'forward') return '已转上级'
      if (item.approvalStatus === 'approved') return '已通过'
      if (item.approvalStatus === 'rejected') return '已拒绝'
      if (item.approvalStatus === 'supplement') return '待补充'
      return '待审批'
    },
    counselorStageClass(item) {
      if (!item) return 'is-muted'
      if (Number(item.leaveDays || 0) > 3) return 'is-muted'
      if (item.approvalLevel === 'secretary' || item.approvalStatus === 'forward') return 'is-ok'
      if (item.approvalStatus === 'approved') return 'is-ok'
      if (item.approvalStatus === 'rejected') return 'is-danger'
      if (item.approvalStatus === 'supplement') return 'is-warn'
      return 'is-warn'
    },
    secretaryStageName(item) {
      if (item && item.approvalLevel === 'secretary'
        && (item.approvalStatus === 'approved' || item.approvalStatus === 'rejected')) {
        return item.approverName || '学院书记'
      }
      return '学院书记'
    },
    secretaryStageText(item) {
      if (!item) return ''
      if (item.approvalLevel !== 'secretary') return '待辅导员转办'
      if (item.approvalStatus === 'approved') return '已通过'
      if (item.approvalStatus === 'rejected') return '已拒绝'
      return '待审批'
    },
    secretaryStageClass(item) {
      if (!item || item.approvalLevel !== 'secretary') return 'is-muted'
      if (item.approvalStatus === 'approved') return 'is-ok'
      if (item.approvalStatus === 'rejected') return 'is-danger'
      return 'is-warn'
    },
    formatReturnStatus(val) {
      const map = { not_returned: '未销假', returned: '已销假', overdue: '逾期未归', late_returned: '逾期销假' }
      return map[val] || val || ''
    },
    formatDate(val) {
      if (!val) return ''
      const d = new Date(val.replace(/ /g, 'T'))
      return `${d.getMonth()+1}/${d.getDate()}`
    },
    formatTransport(val) {
      const map = { train: '火车', plane: '飞机', bus: '汽车', other: '其他' }
      return map[val] || ''
    },
    // 附件显示逻辑：待审批/转上级显示请假佐证，已销假显示销假佐证
    getDisplayAttachments(item) {
      let list = []
      if ((item.returnStatus === 'returned' || item.returnStatus === 'late_returned')
          && item.returnAttachmentList && item.returnAttachmentList.length > 0) {
        list = item.returnAttachmentList
      } else if (item.leaveAttachmentList && item.leaveAttachmentList.length > 0) {
        list = item.leaveAttachmentList
      }
      return list.filter(a => a && (!a.mediaType || a.mediaType === 'image'))
    },
    getAttachLabel(item) {
      if ((item.returnStatus === 'returned' || item.returnStatus === 'late_returned')
          && item.returnAttachmentList && item.returnAttachmentList.length > 0) {
        return '销假佐证'
      }
      return '请假佐证'
    },
    // 获取附件图片源：优先使用 base64 缩略图，否则按 /profile 根路径归一
    getAttachSrc(att) {
      if (!att) return ''
      if (att.thumbnailBase64 && String(att.thumbnailBase64).indexOf('data:') === 0) return att.thumbnailBase64
      return resolveImg(att.filePath)
    },
    previewAttach(item, idx) {
      const list = this.getDisplayAttachments(item)
      const urls = list.map(a => this.getAttachSrc(a)).filter(Boolean)
      if (urls.length === 0) return
      uni.previewImage({ current: urls[Math.min(idx, urls.length - 1)], urls })
    }
  }
}
</script>

<style lang="scss" scoped>
.page-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f6f7;
}

/* ===== 顶部统计+新增 ===== */
.top-row {
  display: flex;
  align-items: stretch;
  gap: 16rpx;
  padding: 20rpx 20rpx 0;
}

.stats-card {
  flex: 1;
  background: linear-gradient(135deg, #e43d33, #c62828);
  border-radius: 20rpx;
  padding: 28rpx 24rpx;
}

.stats-row {
  display: flex;
  justify-content: space-around;
}

.stats-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stats-num {
  font-size: 40rpx;
  font-weight: bold;
  color: #fff;
  &.orange { color: #fbbd3c; }
  &.blue { color: #90caf9; }
  &.red { color: #ffcdd2; }
}

.stats-label {
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 6rpx;
}

.pc-tip-bar {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 16rpx 20rpx;
  background: #fef0f0;
  margin: 0 20rpx 12rpx;
  border-radius: 12rpx;
}

.pc-tip-text {
  font-size: 24rpx;
  color: #e43d33;
}

/* ===== 搜索栏 ===== */
.search-bar {
  padding: 16rpx 20rpx 0;
  position: relative;
}

.search-input-wrap {
  position: relative;
  z-index: 10;
}

/* 搜索下拉列表 */
.search-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #fff;
  border-radius: 0 0 16rpx 16rpx;
  box-shadow: 0 8rpx 16rpx rgba(0, 0, 0, 0.1);
  z-index: 100;
  max-height: 500rpx;
}

.dropdown-list {
  max-height: 500rpx;
}

.dropdown-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20rpx 24rpx;
  border-bottom: 1rpx solid #f5f5f5;
  &:active { background: #f9f9f9; }
  &:last-child { border-bottom: none; }
}

.student-main {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.student-name {
  font-size: 28rpx;
  color: #333;
  font-weight: 500;
}

.student-xh {
  font-size: 22rpx;
  color: #999;
}

.student-extra {
  display: flex;
  align-items: center;
  gap: 12rpx;
}

.student-class {
  font-size: 22rpx;
  color: #666;
}

.leave-badge {
  font-size: 20rpx;
  color: #2979ff;
  background: #e8f0ff;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  font-weight: 500;
}

/* ===== 筛选栏 ===== */
.filter-bar {
  display: flex;
  background: #fff;
  padding: 16rpx 20rpx;
  margin-top: 12rpx;
  gap: 8rpx;
  overflow-x: auto;
  white-space: nowrap;
}

.filter-item {
  flex: 0 0 auto;
  min-width: 96rpx;
  text-align: center;
  font-size: 24rpx;
  color: #666;
  padding: 10rpx 0;
  border-radius: 30rpx;
  background: #f5f5f5;
  &.active {
    color: #fff;
    background: #e43d33;
    font-weight: bold;
  }
}

/* ===== 列表 ===== */
.list-scroll {
  flex: 1;
  padding: 20rpx 20rpx 0;
}

.list-item {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
}

.item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12rpx;
  gap: 12rpx;
}

.item-left {
  display: flex;
  align-items: center;
  gap: 12rpx;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
}

.item-name {
  font-size: 30rpx;
  font-weight: bold;
  color: #333;
}

.item-class {
  font-size: 22rpx;
  color: #999;
}

.item-status {
  flex-shrink: 0;
  font-size: 22rpx;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
  &.status-supplement { color: #7c3aed; background: #f3e8ff; }
  &.status-pending { color: #f3a044; background: #fef3e2; }
  &.status-approved { color: #18bc37; background: #e8f8ea; }
  &.status-rejected { color: #e43d33; background: #fef0f0; }
  &.status-forward { color: #2979ff; background: #e8f0ff; }
}

.item-body {
  margin-bottom: 8rpx;
}

.approval-flow {
  margin: 10rpx 0 4rpx;
  padding: 10rpx 14rpx;
  border-radius: 8rpx;
  background: #f8fafb;
}

.flow-line {
  display: flex;
  align-items: flex-start;
  gap: 10rpx;
  padding: 4rpx 0;
  font-size: 22rpx;
}

.flow-role {
  flex-shrink: 0;
  width: 70rpx;
  color: #8a94a3;
  line-height: 1.5;
}

.flow-name-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2rpx;
}

.flow-name {
  font-size: 23rpx;
  line-height: 1.45;
  color: #333;
  word-break: break-all;
}

.flow-phone {
  font-size: 20rpx;
  line-height: 1.4;
  color: #94a3b8;
  word-break: break-all;
}

.flow-state {
  flex-shrink: 0;
  font-size: 21rpx;
  line-height: 1.5;
}

.flow-state.is-ok {
  color: #18bc37;
}

.flow-state.is-warn {
  color: #f3a044;
}

.flow-state.is-danger {
  color: #e43d33;
}

.flow-state.is-muted {
  color: #999;
}

.item-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 6rpx;
}

.item-label {
  font-size: 24rpx;
  color: #999;
  width: 80rpx;
  flex-shrink: 0;
}

.item-value {
  font-size: 24rpx;
  color: #333;
  flex: 1;
  min-width: 0;
  line-height: 1.45;
  word-break: break-all;
}

.item-days {
  flex-shrink: 0;
  font-size: 24rpx;
  color: #e43d33;
  font-weight: bold;
  margin-left: 12rpx;
}

/* ===== 附件缩略图 ===== */
.item-attach {
  margin-top: 10rpx;
  padding-top: 10rpx;
  border-top: 1rpx solid #f5f5f5;
}

.attach-label {
  font-size: 22rpx;
  color: #999;
  margin-bottom: 8rpx;
  display: block;
}

.attach-thumbs {
  display: flex;
  gap: 12rpx;
  flex-wrap: wrap;
}

.attach-thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 10rpx;
}

.item-footer {
  padding-top: 10rpx;
  border-top: 1rpx solid #f5f5f5;
  margin-top: 10rpx;
}

.item-reason {
  font-size: 24rpx;
  color: #666;
}

.return-status {
  font-size: 24rpx;
  &.return-not_returned { color: #999; }
  &.return-returned { color: #18bc37; }
  &.return-overdue { color: #e43d33; font-weight: bold; }
  &.return-late_returned { color: #e43d33; font-weight: bold; }
}

/* ===== 操作按钮 ===== */
.item-actions {
  display: flex;
  gap: 16rpx;
  margin-top: 16rpx;
  padding-top: 12rpx;
  border-top: 1rpx solid #f5f5f5;
}

.action-btn {
  font-size: 24rpx;
  padding: 8rpx 24rpx;
  border-radius: 8rpx;
  font-weight: 500;
}

.approve-btn {
  color: #fff;
  background: #18bc37;
}

.reject-btn {
  color: #fff;
  background: #e43d33;
}

.detail-btn {
  color: #2979ff;
  background: #e8f0ff;
}

.forward-btn {
  color: #fff;
  background: #2979ff;
}

.empty-tip {
  text-align: center;
  padding: 60rpx 0;
  font-size: 28rpx;
  color: #999;
}

/* ===== 统计概览 ===== */
.stats-overview {
  margin: 16rpx 20rpx 0;
  background: #fff;
  border-radius: 16rpx;
  padding: 20rpx 24rpx;
}

.overview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}

.overview-title {
  font-size: 28rpx;
  font-weight: bold;
  color: #333;
}

.overview-toggle {
  font-size: 24rpx;
  color: #999;
}

.stats-overview-mini {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 16rpx 20rpx 0;
  background: #fff;
  border-radius: 12rpx;
  padding: 16rpx 24rpx;
}

.mini-title {
  font-size: 26rpx;
  font-weight: bold;
  color: #333;
}

.mini-toggle {
  font-size: 24rpx;
  color: #e43d33;
}

.counselor-stats-list {
  max-height: 500rpx;
  overflow-y: auto;
}

.counselor-stat-item {
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}

.counselor-stat-item:last-child {
  border-bottom: none;
}

.counselor-stat-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 8rpx;
}

.counselor-rank {
  width: 36rpx;
  height: 36rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22rpx;
  font-weight: bold;
  color: #999;
  background: #f5f5f5;
  &.rank-1 { background: #ffd700; color: #fff; }
  &.rank-2 { background: #c0c0c0; color: #fff; }
  &.rank-3 { background: #cd7f32; color: #fff; }
}

.counselor-stat-name {
  font-size: 28rpx;
  font-weight: 500;
  color: #333;
  flex: 1;
  min-width: 0;
  word-break: break-all;
}

.counselor-stat-badges {
  display: flex;
  gap: 8rpx;
  flex-wrap: wrap;
}

.stat-badge {
  font-size: 20rpx;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  &.blue { color: #2979ff; background: #e8f0ff; }
  &.orange { color: #f3a044; background: #fef3e2; }
  &.green { color: #18bc37; background: #e8f8ea; }
  &.red { color: #e43d33; background: #fef0f0; }
}

.counselor-stat-bar {
  height: 12rpx;
  background: #f5f5f5;
  border-radius: 6rpx;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 6rpx;
  transition: width 0.3s;
  &.bar-done { background: linear-gradient(90deg, #e43d33, #f56c6c); }
}

.personal-stats {
  padding: 8rpx 0;
}

.personal-stats-row {
  display: flex;
  justify-content: space-around;
  margin-bottom: 16rpx;
}

.personal-stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.ps-num {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
  &.orange { color: #f3a044; }
  &.green { color: #18bc37; }
  &.red { color: #e43d33; }
}

.ps-label {
  font-size: 22rpx;
  color: #999;
  margin-top: 6rpx;
}

.completion-bar {
  position: relative;
  height: 32rpx;
  background: #f5f5f5;
  border-radius: 16rpx;
  overflow: hidden;
}

.completion-fill {
  height: 100%;
  background: linear-gradient(90deg, #e43d33, #f56c6c);
  border-radius: 16rpx;
  transition: width 0.3s;
}

.completion-text {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 32rpx;
  line-height: 32rpx;
  text-align: center;
  font-size: 20rpx;
  color: #fff;
}
</style>
