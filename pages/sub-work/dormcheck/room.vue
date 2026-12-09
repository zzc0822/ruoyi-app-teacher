<template>
  <view class="room-page">
    <view class="room-head">
      <view class="rh-main">
        <text class="rh-no">{{ roomNo || detail.roomNo || '宿舍' }}</text>
        <text class="rh-loc">{{ buildingName }}{{ floorNo ? ' · ' + floorNo + 'F' : '' }}</text>
      </view>
      <view class="rh-score" v-if="lastRecord">
        <text v-if="lastRecord.checkResult === 'normal'" class="rh-score-num" :class="scoreClass(lastRecord.finalScore)">{{ lastRecord.finalScore }}</text>
        <text v-else class="rh-score-none">{{ lastRecord.checkResult === 'refused' ? '拒检' : '无人' }}</text>
        <text class="rh-score-label">{{ lastRecord.checkResult === 'normal' ? '最近得分' : '本次不计分' }}</text>
      </view>
      <view class="rh-score" v-else>
        <text class="rh-score-none">未检查</text>
        <text class="rh-score-label">暂无记录</text>
      </view>
    </view>

    <view class="stat-row">
      <view class="stat-item">
        <text class="stat-num">{{ students.length }}</text>
        <text class="stat-label">在住学生</text>
      </view>
      <view class="stat-item">
        <text class="stat-num danger">{{ openIssues.length }}</text>
        <text class="stat-label">未闭环异常</text>
      </view>
      <view class="stat-item">
        <text class="stat-num">{{ records.length }}</text>
        <text class="stat-label">检查记录</text>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">在住学生</text>
        <view class="section-ops">
          <text class="section-tip">点学生登记</text>
          <text class="section-link" @click="goNight">晚寝点名 ›</text>
        </view>
      </view>
      <view class="student-list" v-if="students.length">
        <view class="student-item" v-for="s in students" :key="s.assignId">
          <view class="stu-bed">{{ s.bedNo || '—' }}</view>
          <view class="stu-main" @click="canRegister(s) && openStudentIssue(s)">
            <view class="stu-name-row">
              <text class="stu-name">{{ s.studentName || '外院在住' }}</text>
              <text class="stu-head" v-if="s.dormHead">宿舍长</text>
              <text class="stu-masked" v-if="s.masked">视野外</text>
            </view>
            <text class="stu-class">{{ s.classShort || s.className || (s.masked ? '本院合住' : '—') }}</text>
            <view class="stu-last" v-if="latestStudentIssue(s)" @click.stop="goIssue(latestStudentIssue(s))">
              <text class="stu-last-dot" :class="'sev-' + latestStudentIssue(s).severity"></text>
              <text class="stu-last-text">{{ typeLabel(latestStudentIssue(s).issueType) }} · {{ severityLabel(latestStudentIssue(s).severity) }} · {{ fmtDate(latestStudentIssue(s).reportTime) }}</text>
              <text class="stu-last-status">{{ statusText(latestStudentIssue(s).status) }}</text>
            </view>
          </view>
          <view class="stu-reg" v-if="canRegister(s)" @click.stop="openStudentIssue(s)">
            <uni-icons type="compose" size="13" color="#2563eb" />
            <text>登记</text>
          </view>
          <text class="stu-xh" v-else-if="s.xh && !s.masked">{{ s.xh }}</text>
        </view>
      </view>
      <view class="empty-box" v-else>
        <text>视野内暂无在住学生</text>
      </view>
    </view>

    <view class="section" v-if="issues.length">
      <view class="section-head">
        <text class="section-title">异常与情况记录</text>
        <text class="section-tip">{{ openIssues.length }} 未闭环 · 共 {{ issues.length }} 条</text>
      </view>
      <view class="issue-item" v-for="it in issues" :key="it.issueId" @click="goIssue(it)">
        <view class="ii-top">
          <text class="ii-title">{{ it.title }}</text>
          <text class="ii-sev" :class="'sev-' + it.severity">{{ severityLabel(it.severity) }}</text>
        </view>
        <view class="ii-meta">
          <text v-if="it.relatedName">关联 {{ it.relatedName }}</text>
          <text>{{ typeLabel(it.issueType) }}</text>
          <text>{{ fmtDate(it.reportTime) }}</text>
          <text>{{ statusText(it.status) }}</text>
        </view>
      </view>
    </view>

    <view class="section">
      <view class="section-head">
        <text class="section-title">检查记录</text>
        <text class="section-tip">点击看扣分明细</text>
      </view>
      <view class="record-list" v-if="records.length">
        <view class="record-item" v-for="r in records" :key="r.recordId" @click="openRecord(r)">
          <view class="ri-score">
            <text v-if="r.checkResult === 'normal'" :class="scoreClass(r.finalScore)">{{ r.finalScore }}</text>
            <text v-else class="ri-score-none">—</text>
            <text class="ri-level">{{ levelLabel(r.level) }}</text>
          </view>
          <view class="ri-main">
            <text class="ri-date">{{ fmtDate(r.checkDate) }} · {{ taskTypeText(r.checkType) }}</text>
            <text class="ri-desc">{{ r.checkerName || '—' }}<text v-if="r.deductScore"> · 扣 {{ r.deductScore }} 分</text><text v-if="r.rectifyStatus && r.rectifyStatus !== 'none'"> · {{ rectifyText(r.rectifyStatus) }}</text></text>
          </view>
          <uni-icons type="right" size="14" color="#cbd5e1" />
        </view>
      </view>
      <view class="empty-box" v-else>
        <text>还没有检查记录</text>
      </view>
    </view>

    <view class="bottom-bar">
      <view class="bar-btn ghost" @click="goIssueAdd">
        <uni-icons type="plusempty" size="16" color="#d97706" />
        <text>登记异常</text>
      </view>
      <view class="bar-btn main" @click="goCheck">
        <uni-icons type="compose" size="16" color="#ffffff" />
        <text>现场巡查评分</text>
      </view>
    </view>

    <view class="mask" v-if="recordOpen" @click="recordOpen = false">
      <view class="record-panel" @click.stop="noop">
        <view class="rp-head">
          <text class="rp-title">检查单 · {{ fmtDate(selectedRecord.checkDate) }}</text>
          <text class="rp-close" @click="recordOpen = false">关闭</text>
        </view>
        <view class="rp-score-row">
          <text v-if="selectedRecord.checkResult === 'normal'" class="rp-score" :class="scoreClass(selectedRecord.finalScore)">{{ selectedRecord.finalScore }}</text>
          <text v-else class="rp-score is-muted">—</text>
          <text class="rp-level">{{ levelLabel(selectedRecord.level) }}</text>
          <text class="rp-base" v-if="selectedRecord.checkResult === 'normal'">基础 100 · 扣 {{ selectedRecord.deductScore || 0 }}</text>
          <text class="rp-base" v-else>本次不计分</text>
        </view>
        <text class="rp-remark" v-if="cleanRemark(selectedRecord.remark)">{{ cleanRemark(selectedRecord.remark) }}</text>
        <scroll-view scroll-y class="rp-body">
          <view class="rp-item" v-for="d in (selectedRecord.deductionList || [])" :key="d.deductionId">
            <view class="rp-item-top">
              <text class="rp-item-name">{{ d.itemName }}</text>
              <text class="rp-item-score" v-if="Number(d.deductScore) > 0">-{{ d.deductScore }}</text>
              <text class="rp-item-score is-muted" v-else>不计分</text>
            </view>
            <text class="rp-item-desc" v-if="d.description">{{ d.description }}</text>
            <text class="rp-item-desc" v-if="d.involveNames">涉及：{{ d.involveNames }}</text>
            <view class="rp-photos" v-if="d.attachmentList && d.attachmentList.length">
              <image v-for="(p, pi) in photoUrls(d.attachmentList)" :key="pi" :src="p" mode="aspectFill"
                     class="rp-photo" @click="preview(d.attachmentList, pi)" />
            </view>
          </view>
          <view class="rp-empty" v-if="!selectedRecord.deductionList || !selectedRecord.deductionList.length">
            <text>本间为满分，无扣分项</text>
          </view>
          <view class="rp-contraband" v-if="selectedRecord.contrabandList && selectedRecord.contrabandList.length">
            <text class="rp-sub-title">违禁品</text>
            <view class="rp-item" v-for="c in selectedRecord.contrabandList" :key="c.contrabandId">
              <view class="rp-item-top">
                <text class="rp-item-name">{{ c.itemName }} {{ c.spec || '' }}</text>
                <text class="rp-item-score">×{{ c.quantity || 1 }}</text>
              </view>
              <text class="rp-item-desc" v-if="c.handleDesc">{{ c.handleDesc }}</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <view class="mask" v-if="studentIssueOpen" @click="closeStudentIssue">
      <view class="student-issue-panel" @click.stop="noop">
        <view class="sip-head">
          <view class="sip-head-main">
            <text class="sip-title">{{ issueStudent.studentName || '学生' }} · 情况登记</text>
            <text class="sip-sub">{{ issueStudent.bedNo ? issueStudent.bedNo + '号床 · ' : '' }}{{ issueStudent.classShort || issueStudent.className || '—' }}</text>
          </view>
          <text class="rp-close" @click="closeStudentIssue">关闭</text>
        </view>
        <scroll-view scroll-y class="sip-body">
          <text class="sip-label">情况类型</text>
          <view class="sip-type-grid">
            <text class="sip-type" v-for="t in issueTypeOptions" :key="t.value"
                  :class="{ active: issueForm.issueType === t.value }"
                  @click="issueForm.issueType = t.value">{{ t.label }}</text>
          </view>
          <text class="sip-label">关注程度</text>
          <view class="sip-seg">
            <text class="sip-seg-item" v-for="s in issueSeverityOptions" :key="s.value"
                  :class="{ active: issueForm.severity === s.value }"
                  @click="issueForm.severity = s.value">{{ s.label }}</text>
          </view>
          <text class="sip-label">情况说明</text>
          <textarea v-model="issueForm.description" class="sip-textarea" maxlength="600"
                    placeholder="记录时间、经过、沟通或处理情况；如：22:40 未归，电话已联系，家长知情" />
          <view class="sip-photo-head">
            <text class="sip-label">现场照片</text>
            <text class="sip-photo-tip">最多 4 张，可拍照或相册</text>
          </view>
          <view class="sip-photo-row">
            <view class="sip-photo-thumb" v-for="(p, pi) in issuePhotos" :key="pi">
              <image :src="resolveImg(p)" mode="aspectFill" class="sip-photo-img" @click="previewIssuePhoto(pi)" />
              <text class="sip-photo-del" @click="removeIssuePhoto(pi)">×</text>
            </view>
            <view class="sip-photo-add" v-if="issuePhotos.length < 4" @click="chooseIssuePhoto">
              <uni-icons type="camera" size="20" color="#94a3b8" />
              <text>{{ issueUploading ? '上传中' : '拍照' }}</text>
            </view>
          </view>
        </scroll-view>
        <view class="sip-foot">
          <view class="sip-cancel" @click="closeStudentIssue">取消</view>
          <view class="sip-submit" :class="{ disabled: issueSaving || issueUploading }" @click="submitStudentIssue">
            {{ issueSaving ? '提交中...' : '保存登记' }}
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getRoomStudents, listCheckRecords, listDormIssues, getCheckRecord, addDormIssue } from '@/api/work/dormcheck'
import { uploadFileTo } from '@/utils/upload'
import { resolveImg } from '@/utils/image'

export default {
  data() {
    return {
      roomId: null,
      roomNo: '',
      buildingName: '',
      floorNo: '',
      students: [],
      records: [],
      issues: [],
      recordOpen: false,
      selectedRecord: {},
      studentIssueOpen: false,
      issueStudent: {},
      issueSaving: false,
      issueUploading: false,
      issuePhotos: [],
      issueForm: {
        issueType: '',
        severity: 'medium',
        description: ''
      },
      issueTypeOptions: [
        { value: 'discipline', label: '违纪苗头' },
        { value: 'conflict', label: '宿舍矛盾' },
        { value: 'psych', label: '心理关注' },
        { value: 'hygiene', label: '卫生问题' },
        { value: 'safety', label: '安全隐患' },
        { value: 'facility', label: '设施故障' },
        { value: 'other', label: '其他情况' }
      ],
      issueSeverityOptions: [
        { value: 'low', label: '一般' },
        { value: 'medium', label: '关注' },
        { value: 'high', label: '紧急' }
      ]
    }
  },
  computed: {
    lastRecord() {
      return this.records.length ? this.records[0] : null
    },
    openIssues() {
      return this.issues.filter(it => it.status === 'open' || it.status === 'processing')
    }
  },
  onLoad(options) {
    this.roomId = options && options.roomId ? Number(options.roomId) : null
    this.roomNo = options && options.roomNo ? decodeURIComponent(options.roomNo) : ''
    this.buildingName = options && options.buildingName ? decodeURIComponent(options.buildingName) : ''
    this.floorNo = options && options.floorNo ? decodeURIComponent(options.floorNo) : ''
    if (this.roomId) this.loadAll()
  },
  methods: {
    noop() {},
    loadAll() {
      Promise.all([
        getRoomStudents(this.roomId),
        listCheckRecords({ roomId: this.roomId, pageNum: 1, pageSize: 20 }),
        listDormIssues({ roomId: this.roomId, pageNum: 1, pageSize: 20 })
      ]).then(([studentsRes, recordsRes, issuesRes]) => {
        this.students = studentsRes.code === 200 ? (studentsRes.data || []) : []
        this.records = recordsRes.code === 200 ? (recordsRes.rows || []) : []
        this.issues = issuesRes.code === 200 ? (issuesRes.rows || []) : []
        if (!this.buildingName && this.records.length && this.records[0].buildingName) {
          this.buildingName = this.records[0].buildingName
        }
        if (!this.roomNo && this.records.length && this.records[0].roomNo) {
          this.roomNo = this.records[0].roomNo
        }
      }).catch(() => {})
    },
    openRecord(row) {
      getCheckRecord(row.recordId).then(res => {
        if (res.code === 200) {
          this.selectedRecord = res.data || {}
          this.recordOpen = true
        }
      }).catch(() => {})
    },
    loadIssues() {
      listDormIssues({ roomId: this.roomId, pageNum: 1, pageSize: 20 }).then(res => {
        if (res.code === 200) this.issues = res.rows || []
      }).catch(() => {})
    },
    canRegister(student) {
      return !!(student && !student.masked && student.xh)
    },
    studentIssues(student) {
      if (!student || !student.xh) return []
      return (this.issues || [])
        .filter(it => it.relatedXh === student.xh)
        .sort((a, b) => String(b.reportTime || '').localeCompare(String(a.reportTime || '')))
    },
    latestStudentIssue(student) {
      return this.studentIssues(student)[0] || null
    },
    openStudentIssue(student) {
      if (!this.canRegister(student)) {
        uni.showToast({ title: '视野外床位不能登记', icon: 'none' })
        return
      }
      this.issueStudent = student
      this.issueForm = { issueType: '', severity: 'medium', description: '' }
      this.issuePhotos = []
      this.studentIssueOpen = true
    },
    closeStudentIssue() {
      if (this.issueSaving) return
      this.studentIssueOpen = false
    },
    issueTypeLabel(value) {
      const hit = this.issueTypeOptions.find(t => t.value === value)
      return hit ? hit.label : '其他情况'
    },
    chooseIssuePhoto() {
      if (this.issueUploading) return
      const remain = 4 - this.issuePhotos.length
      if (remain <= 0) return
      uni.chooseImage({
        count: remain,
        sizeType: ['compressed'],
        sourceType: ['camera', 'album'],
        success: res => {
          const files = res.tempFilePaths || []
          if (!files.length) return
          this.issueUploading = true
          uni.showLoading({ title: '上传中' })
          Promise.all(files.map(path => uploadFileTo('/api/teacher/dorm/issue/upload/image', path, null, { timeout: 30000 })))
            .then(list => {
              list.forEach(r => {
                if (r && r.url && this.issuePhotos.length < 4) this.issuePhotos.push(r.url)
              })
              uni.hideLoading()
            })
            .catch(() => {
              uni.hideLoading()
              uni.showToast({ title: '照片上传失败', icon: 'none' })
            })
            .finally(() => {
              this.issueUploading = false
            })
        }
      })
    },
    removeIssuePhoto(index) {
      this.issuePhotos.splice(index, 1)
    },
    previewIssuePhoto(index) {
      const urls = this.issuePhotos.map(resolveImg)
      uni.previewImage({ current: urls[index], urls })
    },
    submitStudentIssue() {
      if (this.issueSaving || this.issueUploading) return
      if (!this.issueForm.issueType) {
        uni.showToast({ title: '请选择情况类型', icon: 'none' })
        return
      }
      if (!String(this.issueForm.description || '').trim() && !this.issuePhotos.length) {
        uni.showToast({ title: '请填写情况说明或拍照', icon: 'none' })
        return
      }
      this.issueSaving = true
      uni.showLoading({ title: '提交中' })
      addDormIssue({
        roomId: this.roomId,
        issueType: this.issueForm.issueType,
        severity: this.issueForm.severity,
        title: this.issueTypeLabel(this.issueForm.issueType) + ' · ' + (this.issueStudent.studentName || '学生'),
        description: String(this.issueForm.description || '').trim(),
        relatedXh: this.issueStudent.xh,
        attachmentUrls: this.issuePhotos
      }).then(res => {
        uni.hideLoading()
        this.issueSaving = false
        if (res.code === 200) {
          this.studentIssueOpen = false
          uni.showToast({ title: '情况已登记', icon: 'success' })
          this.loadIssues()
        } else {
          uni.showToast({ title: res.msg || '登记失败', icon: 'none' })
        }
      }).catch(() => {
        uni.hideLoading()
        this.issueSaving = false
        uni.showToast({ title: '登记失败', icon: 'none' })
      })
    },
    photoUrls(list) {
      return (list || []).map(a => resolveImg(a.filePath)).filter(u => !!u)
    },
    resolveImg,
    preview(list, idx) {
      const urls = this.photoUrls(list)
      uni.previewImage({ current: urls[idx], urls })
    },
    scoreClass(score) {
      const n = Number(score)
      if (n >= 95) return 'is-excellent'
      if (n >= 85) return 'is-good'
      if (n >= 60) return 'is-pass'
      return 'is-fail'
    },
    levelLabel(value) {
      return { excellent: '优秀', good: '良好', pass: '合格', fail: '不合格', empty: '无人', refused: '拒检' }[value] || value || '—'
    },
    cleanRemark(v) {
      return String(v || '').replace(/^\[导入\]\s*/, '').trim()
    },
    taskTypeText(value) {
      return { periodic: '定期检查', spot: '辅导员抽查', self: '自查' }[value] || value || '现场检查'
    },
    rectifyText(value) {
      return { pending: '待整改', submitted: '待复核', rejected: '已打回', overdue: '已逾期', passed: '已通过', closed: '已关闭' }[value] || value
    },
    severityLabel(value) {
      return { low: '一般', medium: '关注', high: '紧急' }[value] || '一般'
    },
    typeLabel(value) {
      return { facility: '设施故障', safety: '安全隐患', discipline: '违纪苗头', conflict: '宿舍矛盾', hygiene: '卫生问题', psych: '心理关注', other: '其他' }[value] || value || '其他'
    },
    statusText(value) {
      return { open: '待处理', processing: '处理中', resolved: '已解决', closed: '已关闭' }[value] || value
    },
    fmtDate(value) {
      return value ? String(value).substring(0, 10) : '—'
    },
    goCheck() {
      uni.navigateTo({
        url: '/pages/sub-work/dormcheck/checkRecord?roomId=' + this.roomId +
          '&roomNo=' + encodeURIComponent(this.roomNo) +
          '&buildingName=' + encodeURIComponent(this.buildingName)
      })
    },
    goIssue(it) {
      uni.navigateTo({ url: '/pages/sub-work/dormcheck/issueDetail?issueId=' + it.issueId })
    },
    goNight() {
      uni.navigateTo({
        url: '/pages/sub-work/dormcheck/night?roomId=' + this.roomId +
          '&roomNo=' + encodeURIComponent(this.roomNo) +
          '&buildingName=' + encodeURIComponent(this.buildingName)
      })
    },
    goIssueAdd() {
      uni.navigateTo({
        url: '/pages/sub-work/dormcheck/issue?action=add&roomId=' + this.roomId +
          '&roomNo=' + encodeURIComponent(this.roomNo) +
          '&buildingName=' + encodeURIComponent(this.buildingName)
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.room-page {
  min-height: 100vh;
  background: #f4f6fa;
  padding: 24rpx 24rpx 160rpx;
}
.room-head {
  display: flex;
  align-items: flex-start;
  padding: 24rpx;
  background: #fff;
  border: 1rpx solid #e2e8f0;
  border-radius: 14rpx;
}
.rh-main { flex: 1; min-width: 0; }
.rh-no { display: block; font-size: 44rpx; font-weight: 700; color: #1e293b; line-height: 54rpx; }
.rh-loc { display: block; margin-top: 2rpx; font-size: 22rpx; color: #94a3b8; }
.rh-score { text-align: right; flex: none; margin-left: 16rpx; }
.rh-score-num { display: block; font-size: 44rpx; font-weight: 700; line-height: 50rpx; }
.rh-score-num.is-excellent { color: #059669; }
.rh-score-num.is-good { color: #2563eb; }
.rh-score-num.is-pass { color: #d97706; }
.rh-score-num.is-fail { color: #dc2626; }
.rh-score-none { display: block; font-size: 24rpx; color: #94a3b8; line-height: 50rpx; }
.rh-score-label { display: block; font-size: 19rpx; color: #94a3b8; }
.stat-row {
  display: flex;
  margin-top: 14rpx;
  background: #fff;
  border: 1rpx solid #e2e8f0;
  border-radius: 14rpx;
  overflow: hidden;
}
.stat-item { flex: 1; padding: 16rpx 0; text-align: center; }
.stat-item + .stat-item { border-left: 1rpx solid #f1f5f9; }
.stat-num { display: block; font-size: 32rpx; font-weight: 700; color: #334155; line-height: 40rpx; }
.stat-num.danger { color: #dc2626; }
.stat-label { display: block; font-size: 19rpx; color: #94a3b8; }
.section {
  margin-top: 16rpx;
  padding: 20rpx;
  background: #fff;
  border: 1rpx solid #e2e8f0;
  border-radius: 14rpx;
}
.section-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 12rpx; }
.section-title { font-size: 27rpx; font-weight: 600; color: #1e293b; }
.section-tip { font-size: 19rpx; color: #94a3b8; }
.section-ops { display: flex; align-items: baseline; gap: 14rpx; flex: none; }
.section-link { font-size: 19rpx; color: #2563eb; }
.student-list { display: flex; flex-direction: column; }
.student-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 14rpx 0;
  border-top: 1rpx solid #f1f5f9;
}
.student-item:first-child { border-top: 0; }
.stu-bed {
  width: 52rpx;
  height: 52rpx;
  line-height: 52rpx;
  text-align: center;
  border-radius: 10rpx;
  background: #f1f5f9;
  color: #475569;
  font-size: 22rpx;
  font-weight: 600;
  flex: none;
}
.stu-main { flex: 1; min-width: 0; }
.stu-name-row { display: flex; align-items: center; gap: 8rpx; }
.stu-name { font-size: 25rpx; font-weight: 600; color: #1e293b; }
.stu-head { padding: 1rpx 7rpx; border-radius: 7rpx; background: #dbeafe; color: #2563eb; font-size: 17rpx; }
.stu-masked { padding: 1rpx 7rpx; border-radius: 7rpx; background: #fef3c7; color: #b45309; font-size: 17rpx; }
.stu-class { display: block; margin-top: 2rpx; font-size: 20rpx; color: #94a3b8; }
.stu-last {
  display: flex;
  align-items: center;
  gap: 6rpx;
  margin-top: 6rpx;
  padding: 6rpx 9rpx;
  border-radius: 8rpx;
  background: #f8fafc;
}
.stu-last-dot { width: 8rpx; height: 8rpx; border-radius: 50%; flex: none; }
.stu-last-dot.sev-low { background: #94a3b8; }
.stu-last-dot.sev-medium { background: #d97706; }
.stu-last-dot.sev-high { background: #dc2626; }
.stu-last-text { flex: 1; min-width: 0; overflow: hidden; font-size: 18rpx; color: #64748b; text-overflow: ellipsis; white-space: nowrap; }
.stu-last-status { flex: none; font-size: 17rpx; color: #94a3b8; }
.stu-reg {
  flex: none;
  display: flex;
  align-items: center;
  gap: 3rpx;
  padding: 8rpx 10rpx;
  border-radius: 10rpx;
  background: #eff6ff;
  color: #2563eb;
  font-size: 19rpx;
}
.stu-xh { font-size: 19rpx; color: #cbd5e1; flex: none; }
.empty-box { padding: 30rpx 0; text-align: center; font-size: 22rpx; color: #94a3b8; }
.issue-item { padding: 14rpx 0; border-top: 1rpx solid #f1f5f9; }
.issue-item:first-of-type { border-top: 0; }
.ii-top { display: flex; align-items: center; gap: 8rpx; }
.ii-title { flex: 1; min-width: 0; font-size: 24rpx; font-weight: 600; color: #1e293b; }
.ii-sev { flex: none; padding: 2rpx 8rpx; border-radius: 8rpx; font-size: 18rpx; }
.sev-low { background: #f1f5f9; color: #64748b; }
.sev-medium { background: #fef3c7; color: #b45309; }
.sev-high { background: #fee2e2; color: #b91c1c; }
.ii-meta { display: flex; gap: 14rpx; margin-top: 5rpx; font-size: 19rpx; color: #94a3b8; }
.record-item {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 14rpx 0;
  border-top: 1rpx solid #f1f5f9;
}
.record-item:first-child { border-top: 0; }
.ri-score { width: 78rpx; text-align: center; flex: none; }
.ri-score text:first-child { display: block; font-size: 28rpx; font-weight: 700; line-height: 34rpx; }
.ri-score-none { display: block; font-size: 24rpx; font-weight: 600; line-height: 34rpx; color: #94a3b8; }
.is-excellent { color: #059669; }
.is-good { color: #2563eb; }
.is-pass { color: #d97706; }
.is-fail { color: #dc2626; }
.ri-level { display: block; font-size: 17rpx; color: #94a3b8; }
.ri-main { flex: 1; min-width: 0; }
.ri-date { display: block; font-size: 23rpx; color: #334155; }
.ri-desc { display: block; margin-top: 2rpx; font-size: 19rpx; color: #94a3b8; }
.bottom-bar {
  position: fixed;
  left: 24rpx;
  right: 24rpx;
  bottom: 30rpx;
  display: flex;
  gap: 12rpx;
}
.bar-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6rpx;
  height: 84rpx;
  border-radius: 42rpx;
  font-size: 26rpx;
}
.bar-btn.ghost { flex: 1; background: #fff; border: 1rpx solid #e2e8f0; color: #475569; }
.bar-btn.main { flex: 1.5; background: #2563eb; color: #fff; box-shadow: 0 8rpx 24rpx rgba(37, 99, 235, 0.28); }
.mask {
  position: fixed;
  inset: 0;
  z-index: 99;
  background: rgba(15, 23, 42, 0.46);
  display: flex;
  align-items: flex-end;
}
.record-panel {
  width: 100%;
  max-height: 78vh;
  padding: 24rpx 24rpx 40rpx;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  display: flex;
  flex-direction: column;
}
.rp-head { display: flex; align-items: center; justify-content: space-between; }
.rp-title { font-size: 28rpx; font-weight: 600; color: #1e293b; }
.rp-close { font-size: 22rpx; color: #2563eb; }
.rp-score-row { display: flex; align-items: baseline; gap: 12rpx; margin: 14rpx 0 10rpx; }
.rp-score { font-size: 48rpx; font-weight: 700; }
.rp-score.is-muted { color: #94a3b8; }
.rp-level { font-size: 24rpx; color: #64748b; }
.rp-base { font-size: 20rpx; color: #94a3b8; }
.rp-remark { display: block; margin-bottom: 10rpx; font-size: 21rpx; line-height: 1.5; color: #b45309; }
.rp-body { flex: 1; min-height: 0; }
.rp-item { padding: 14rpx 0; border-top: 1rpx solid #f1f5f9; }
.rp-item-top { display: flex; align-items: center; justify-content: space-between; }
.rp-item-name { font-size: 24rpx; font-weight: 600; color: #1e293b; }
.rp-item-score { font-size: 24rpx; font-weight: 700; color: #dc2626; }
.rp-item-score.is-muted { color: #94a3b8; font-weight: 500; }
.rp-item-desc { display: block; margin-top: 4rpx; font-size: 21rpx; color: #64748b; }
.rp-photos { display: flex; gap: 8rpx; margin-top: 8rpx; }
.rp-photo { width: 100rpx; height: 100rpx; border-radius: 8rpx; }
.rp-empty { padding: 40rpx 0; text-align: center; font-size: 22rpx; color: #94a3b8; }
.rp-sub-title { display: block; margin-top: 14rpx; font-size: 24rpx; font-weight: 600; color: #1e293b; }
.student-issue-panel {
  width: 100%;
  max-height: 88vh;
  padding: 24rpx 24rpx 34rpx;
  background: #fff;
  border-radius: 24rpx 24rpx 0 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.sip-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16rpx; }
.sip-head-main { flex: 1; min-width: 0; }
.sip-title { display: block; font-size: 30rpx; font-weight: 700; color: #1e293b; line-height: 40rpx; }
.sip-sub { display: block; margin-top: 2rpx; font-size: 21rpx; color: #94a3b8; }
.sip-body { height: 48vh; margin-top: 14rpx; flex: none; }
.sip-label { display: block; margin: 12rpx 0 8rpx; font-size: 23rpx; font-weight: 600; color: #334155; }
.sip-type-grid { display: flex; flex-wrap: wrap; gap: 10rpx; }
.sip-type {
  padding: 9rpx 18rpx;
  border-radius: 10rpx;
  background: #f1f5f9;
  color: #475569;
  font-size: 22rpx;
}
.sip-type.active { background: #2563eb; color: #fff; }
.sip-seg {
  display: flex;
  padding: 4rpx;
  border-radius: 10rpx;
  background: #f1f5f9;
}
.sip-seg-item {
  flex: 1;
  padding: 8rpx 0;
  text-align: center;
  border-radius: 8rpx;
  font-size: 21rpx;
  color: #64748b;
}
.sip-seg-item.active { background: #fff; color: #2563eb; font-weight: 600; }
.sip-textarea {
  width: 100%;
  height: 150rpx;
  padding: 14rpx;
  border: 1rpx solid #e2e8f0;
  border-radius: 10rpx;
  background: #f8fafc;
  font-size: 22rpx;
  line-height: 32rpx;
  box-sizing: border-box;
}
.sip-photo-head { display: flex; align-items: baseline; justify-content: space-between; }
.sip-photo-tip { font-size: 18rpx; color: #94a3b8; }
.sip-photo-row { display: flex; flex-wrap: wrap; gap: 10rpx; padding-bottom: 10rpx; }
.sip-photo-thumb { position: relative; width: 112rpx; height: 112rpx; }
.sip-photo-img { width: 112rpx; height: 112rpx; border-radius: 8rpx; }
.sip-photo-del {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
  width: 30rpx;
  height: 30rpx;
  line-height: 28rpx;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.72);
  color: #fff;
  font-size: 20rpx;
  text-align: center;
}
.sip-photo-add {
  width: 112rpx;
  height: 112rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3rpx;
  border: 1rpx dashed #cbd5e1;
  border-radius: 8rpx;
  background: #f8fafc;
  color: #94a3b8;
  font-size: 18rpx;
}
.sip-foot { display: flex; gap: 12rpx; padding-top: 14rpx; }
.sip-cancel {
  flex: 1;
  height: 78rpx;
  line-height: 78rpx;
  text-align: center;
  border-radius: 39rpx;
  background: #f1f5f9;
  color: #475569;
  font-size: 25rpx;
}
.sip-submit {
  flex: 1.8;
  height: 78rpx;
  line-height: 78rpx;
  text-align: center;
  border-radius: 39rpx;
  background: #2563eb;
  color: #fff;
  font-size: 25rpx;
  font-weight: 600;
}
.sip-submit.disabled { opacity: 0.55; }
</style>
