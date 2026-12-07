<template>
  <view class="detail-page">
    <view v-if="loading && !item.id" class="loading-state">
      <text>正在加载事项</text>
    </view>

    <template v-else-if="item.id">
      <view class="hero-card" :class="{ 'is-overdue': item.overdue }">
        <view class="hero-top">
          <view class="status-line">
            <text class="status-chip">{{ item.statusLabel || '待处理' }}</text>
            <text v-if="item.overdue" class="overdue-chip">已超期</text>
            <text v-else-if="item.priority === 'crisis'" class="urgent-chip">紧急</text>
            <text v-else-if="item.priority === 'high'" class="focus-chip">关注</text>
          </view>
          <text class="item-no">{{ item.itemNo }}</text>
        </view>
        <text class="hero-title">{{ item.title }}</text>
        <text v-if="item.summary" class="hero-summary">{{ item.summary }}</text>
        <view class="hero-foot">
          <text class="hero-node">{{ nodeLabel }}</text>
          <text class="hero-deadline">{{ item.slaDeadline ? '截止 ' + formatTime(item.slaDeadline) : '未设置时限' }}</text>
        </view>
      </view>

      <view class="info-card">
        <view class="card-title">事项信息</view>
        <view v-if="item.studentName" class="info-row">
          <text class="info-label">学生</text>
          <text class="info-value">{{ item.studentName }}<text v-if="item.xh" class="info-sub"> {{ item.xh }}</text></text>
        </view>
        <view v-if="item.className" class="info-row">
          <text class="info-label">班级</text>
          <text class="info-value">{{ item.className }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">来源</text>
          <text class="info-value">{{ item.sourceModule || item.serviceCode || '统一事项' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">当前环节</text>
          <text class="info-value">{{ nodeLabel }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">处理人</text>
          <text class="info-value">{{ item.currentAssigneeName || '未分派' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">进入时间</text>
          <text class="info-value">{{ formatTime(item.createTime) }}</text>
        </view>
        <view v-if="businessPath" class="business-link" @click="openBusiness">
          <text>查看业务详情</text>
          <uni-icons type="right" size="15" color="#2f6fed"></uni-icons>
        </view>
      </view>

      <view class="info-card">
        <view class="card-head">
          <text class="card-title">证据材料</text>
          <text class="card-action" @click="uploadEvidence">补充附件</text>
        </view>
        <view v-if="evidenceList.length === 0" class="empty-inline">暂无附件，可在审批前补充材料</view>
        <view
          v-for="evidence in evidenceList"
          :key="evidence.id"
          class="evidence-item"
          @click="previewEvidence(evidence)"
        >
          <view class="file-icon">
            <uni-icons :type="isImage(evidence) ? 'image' : 'paperclip'" size="18" color="#2f6fed"></uni-icons>
          </view>
          <view class="file-main">
            <text class="file-name">{{ evidence.fileName || evidence.evidenceNo }}</text>
            <text class="file-meta">{{ evidence.uploaderName || '经办人' }} · {{ formatTime(evidence.createTime) }}</text>
          </view>
          <uni-icons type="right" size="14" color="#b4bcc8"></uni-icons>
        </view>
      </view>

      <view class="info-card">
        <view class="card-title">办理轨迹</view>
        <view v-if="events.length === 0" class="empty-inline">暂无办理记录</view>
        <view v-for="(event, index) in events" :key="index" class="timeline-item">
          <view class="timeline-rail">
            <view class="timeline-dot" :class="{ first: index === 0 }"></view>
            <view v-if="index < events.length - 1" class="timeline-line"></view>
          </view>
          <view class="timeline-main">
            <view class="timeline-head">
              <text class="timeline-title">{{ event.eventTitle || '办理记录' }}</text>
              <text class="timeline-time">{{ formatTime(event.eventTime || event.createTime) }}</text>
            </view>
            <text v-if="event.eventContent" class="timeline-content">{{ event.eventContent }}</text>
            <text v-if="event.operatorName" class="timeline-operator">{{ event.operatorName }}</text>
          </view>
        </view>
      </view>

      <view class="tool-row">
        <view class="tool-btn" @click="openTransfer">
          <uni-icons type="person" size="17" color="#435066"></uni-icons>
          <text>转办</text>
        </view>
        <view class="tool-btn" @click="doRemind">
          <uni-icons type="sound" size="17" color="#435066"></uni-icons>
          <text>催办</text>
        </view>
        <view class="tool-btn" @click="uploadEvidence">
          <uni-icons type="paperclip" size="17" color="#435066"></uni-icons>
          <text>附件</text>
        </view>
      </view>

      <view class="bottom-space"></view>

      <view class="action-bar">
        <template v-if="isApprovable">
          <button class="action-btn reject" @click="doApprove(false)">驳回</button>
          <button class="action-btn approve" @click="doApprove(true)">通过</button>
        </template>
        <template v-else-if="isNote">
          <button class="action-btn approve full" @click="completeNote">完成提醒</button>
        </template>
        <template v-else>
          <button class="action-btn neutral full" @click="openBusiness">进入业务办理</button>
        </template>
      </view>
    </template>

    <view v-else class="loading-state">
      <text>事项不存在或无权查看</text>
    </view>

    <view v-if="transferVisible" class="popup-mask" @click="closeTransfer">
      <view class="transfer-sheet" @click.stop>
        <view class="sheet-head">
          <text class="sheet-title">转办事项</text>
          <text class="sheet-close" @click="closeTransfer">关闭</text>
        </view>
        <view class="sheet-search">
          <uni-icons type="search" size="17" color="#8a94a6"></uni-icons>
          <input
            v-model="handlerKeyword"
            class="sheet-input"
            placeholder="搜索同事姓名"
            @confirm="loadHandlers"
          />
        </view>
        <scroll-view scroll-y class="handler-list">
          <view
            v-for="handler in handlers"
            :key="handler.userId"
            class="handler-item"
            @click="doTransfer(handler)"
          >
            <view class="handler-avatar">{{ initial(handler.nickName || handler.userName) }}</view>
            <view class="handler-main">
              <text class="handler-name">{{ handler.nickName || handler.userName }}</text>
              <text class="handler-dept">{{ handler.deptName || '未设置部门' }}</text>
            </view>
            <uni-icons type="right" size="14" color="#b4bcc8"></uni-icons>
          </view>
          <view v-if="handlers.length === 0" class="empty-inline">没有匹配的同事</view>
        </scroll-view>
      </view>
    </view>
  </view>
</template>

<script>
import { getInboxDetail, listInboxHandlers, transferInbox, remindInbox, completeInboxNote, addInboxEvidence } from '@/api/work/inbox'
import { approvalLeave } from '@/api/work/leave'
import { approveOffcampus } from '@/api/affair/offcampus'
import { uploadAttachment } from '@/api/affair/attachment'
import { resolveImg } from '@/utils/image'

const BUSINESS_PATHS = {
  stu_leave_apply: id => '/pages/sub-work/leave/detail?id=' + id,
  fd_offcampus_apply: id => '/pages/sub-work/offcampus/detail?id=' + id,
  cls_check_record: id => '/pages/sub-work/classcheck/confirm?id=' + id
}

export default {
  data() {
    return {
      id: null,
      loading: false,
      item: {},
      events: [],
      evidenceList: [],
      transferVisible: false,
      handlerKeyword: '',
      handlers: [],
      uploaded: false
    }
  },
  computed: {
    isNote() {
      return this.item.itemType === 'note'
    },
    isApprovable() {
      if (this.isNote) return false
      if (this.item.itemStatus === 'completed' || this.item.itemStatus === 'rejected'
        || this.item.itemStatus === 'cancelled') return false
      if (this.item.businessType === 'stu_leave_apply') {
        return ['counselor_audit', 'secretary_audit', 'student_affairs_audit'].includes(this.item.currentNode)
      }
      if (this.item.businessType === 'fd_offcampus_apply') {
        return ['secretary_audit', 'student_affairs_audit'].includes(this.item.currentNode)
      }
      return false
    },
    businessPath() {
      const builder = BUSINESS_PATHS[this.item.businessType]
      return builder && this.item.businessId ? builder(this.item.businessId) : ''
    },
    nodeLabel() {
      return this.formatNode(this.item.currentNode)
    }
  },
  onLoad(options) {
    this.id = options.id
    this.loadDetail()
  },
  methods: {
    loadDetail() {
      this.loading = true
      getInboxDetail(this.id).then(res => {
        const data = res.data || {}
        this.item = data.item || {}
        this.events = data.events || []
        this.evidenceList = data.evidenceList || []
      }).catch(() => {
        this.item = {}
      }).finally(() => {
        this.loading = false
      })
    },
    doApprove(approved) {
      const actionText = approved ? '通过' : '驳回'
      uni.showModal({
        title: '确认' + actionText,
        content: '确认' + actionText + '该' + (this.item.itemType === 'approval' ? '审批' : '事项') + '？',
        editable: !approved,
        placeholderText: approved ? '' : '请填写驳回理由',
        success: res => {
          if (!res.confirm) return
          const remark = (res.content || '').trim()
          if (!approved && !remark) {
            uni.showToast({ title: '请填写驳回理由', icon: 'none' })
            return
          }
          this.submitApproval(approved, remark || ('小程序' + actionText))
        }
      })
    },
    submitApproval(approved, remark) {
      let request
      if (this.item.businessType === 'stu_leave_apply') {
        request = approvalLeave({
          id: this.item.businessId,
          approvalStatus: approved ? 'approved' : 'rejected',
          approvalRemark: remark
        })
      } else {
        request = approveOffcampus({
          id: this.item.businessId,
          status: approved ? 'approved' : 'rejected',
          secretaryOpinion: remark,
          studentAffairsOpinion: remark
        })
      }
      uni.showLoading({ title: '正在提交' })
      request.then(() => {
        uni.showToast({ title: (approved ? '已通过' : '已驳回'), icon: 'success' })
        setTimeout(() => uni.navigateBack(), 1200)
      }).finally(() => {
        uni.hideLoading()
      })
    },
    completeNote() {
      uni.showModal({
        title: '完成提醒',
        content: '确认将该提醒标记为已完成？',
        success: res => {
          if (!res.confirm) return
          completeInboxNote(this.id).then(() => {
            uni.showToast({ title: '已完成', icon: 'success' })
            setTimeout(() => uni.navigateBack(), 1000)
          })
        }
      })
    },
    doRemind() {
      uni.showModal({
        title: '催办',
        content: '向当前处理人发送一次催办提醒？',
        success: res => {
          if (!res.confirm) return
          remindInbox(this.id).then(() => {
            uni.showToast({ title: '已发送催办', icon: 'success' })
          })
        }
      })
    },
    openTransfer() {
      this.transferVisible = true
      this.handlerKeyword = ''
      this.loadHandlers()
    },
    closeTransfer() {
      this.transferVisible = false
    },
    loadHandlers() {
      listInboxHandlers(this.handlerKeyword).then(res => {
        this.handlers = res.data || []
      }).catch(() => {
        this.handlers = []
      })
    },
    doTransfer(handler) {
      uni.showModal({
        title: '确认转办',
        content: '将事项转交给 ' + (handler.nickName || handler.userName) + '？',
        editable: true,
        placeholderText: '转办说明（选填）',
        success: res => {
          if (!res.confirm) return
          transferInbox(this.id, {
            targetUserId: handler.userId,
            reason: (res.content || '').trim() || '小程序转办'
          }).then(() => {
            this.transferVisible = false
            uni.showToast({ title: '已转办', icon: 'success' })
            setTimeout(() => uni.navigateBack(), 1000)
          })
        }
      })
    },
    uploadEvidence() {
      uni.showActionSheet({
        itemList: ['拍照或选择图片', '选择文件'],
        success: res => {
          if (res.tapIndex === 0) {
            this.chooseImage()
          } else {
            this.chooseFile()
          }
        }
      })
    },
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        success: res => {
          const path = res.tempFilePaths && res.tempFilePaths[0]
          if (path) this.uploadFile(path)
        }
      })
    },
    chooseFile() {
      if (!uni.chooseMessageFile) {
        uni.showToast({ title: '当前端不支持选择文件', icon: 'none' })
        return
      }
      uni.chooseMessageFile({
        count: 1,
        type: 'file',
        success: res => {
          const file = res.tempFiles && res.tempFiles[0]
          if (file) this.uploadFile(file.path)
        }
      })
    },
    uploadFile(filePath) {
      if (this.uploaded) return
      this.uploaded = true
      uni.showLoading({ title: '正在上传' })
      uploadAttachment({
        businessType: 'work_item_evidence',
        filePath
      }).then(res => {
        return addInboxEvidence(this.id, {
          fileUrl: res.data,
          fileName: res.fileName || '审批附件',
          evidenceType: 'approval'
        })
      }).then(() => {
        uni.showToast({ title: '附件已登记', icon: 'success' })
        this.loadDetail()
      }).catch(() => {}).finally(() => {
        uni.hideLoading()
        this.uploaded = false
      })
    },
    openBusiness() {
      if (!this.businessPath) {
        uni.showToast({ title: '该事项暂无独立业务页', icon: 'none' })
        return
      }
      uni.navigateTo({ url: this.businessPath })
    },
    previewEvidence(evidence) {
      if (!this.isImage(evidence)) {
        uni.showToast({ title: '该附件请在电脑端查看', icon: 'none' })
        return
      }
      const url = resolveImg(evidence.fileUrl)
      if (url) {
        uni.previewImage({ urls: [url], current: url })
      }
    },
    isImage(evidence) {
      const name = String(evidence.fileName || evidence.fileUrl || '').toLowerCase()
      return /\.(jpg|jpeg|png|gif)$/.test(name)
    },
    formatTime(value) {
      if (!value) return '-'
      const text = String(value).replace('T', ' ')
      return text.length >= 16 ? text.substring(0, 16) : text
    },
    formatNode(code) {
      const map = {
        counselor_audit: '辅导员审批',
        secretary_audit: '学院书记审批',
        student_affairs_audit: '学生处审批',
        counselor_confirm: '辅导员确认',
        on_site_verify: '现场核实',
        offcampus_active: '外宿生效中',
        rectify: '整改中',
        recheck: '整改复核',
        college_audit: '学院审核',
        college_approval: '学院审核',
        school_audit: '学生处审批',
        school_approval: '学校审定',
        class_review: '班级民主评议',
        publish_confirm: '公示确认',
        counselor_followup: '学费催缴跟进',
        return_confirm: '销假确认'
      }
      return map[code] || code || '未标记环节'
    },
    initial(name) {
      return name ? String(name).substring(0, 1) : '?'
    }
  }
}
</script>

<style lang="scss" scoped>
.detail-page {
  min-height: 100vh;
  background: #f3f5f8;
  padding: 20rpx 24rpx 0;
  box-sizing: border-box;
}

.loading-state {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8a94a6;
  font-size: 26rpx;
}

.hero-card {
  background: #fff;
  border: 1rpx solid #e7ebf1;
  border-top: 6rpx solid #2f6fed;
  border-radius: 12rpx;
  padding: 24rpx;
}

.hero-card.is-overdue {
  border-top-color: #d84a4a;
}

.hero-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.status-line {
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.status-chip,
.overdue-chip,
.urgent-chip,
.focus-chip {
  font-size: 21rpx;
  line-height: 1;
  padding: 8rpx 12rpx;
  border-radius: 6rpx;
}

.status-chip {
  color: #2f6fed;
  background: #eef4ff;
}

.overdue-chip,
.urgent-chip {
  color: #d84a4a;
  background: #fdeeee;
}

.focus-chip {
  color: #a87312;
  background: #fdf4e3;
}

.item-no {
  font-size: 20rpx;
  color: #9aa4b2;
}

.hero-title {
  display: block;
  margin-top: 16rpx;
  font-size: 34rpx;
  line-height: 1.4;
  color: #1f2d3d;
  font-weight: 600;
}

.hero-summary {
  display: block;
  margin-top: 10rpx;
  font-size: 25rpx;
  line-height: 1.6;
  color: #647186;
}

.hero-foot {
  margin-top: 18rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12rpx;
}

.hero-node {
  font-size: 24rpx;
  color: #435066;
}

.hero-deadline {
  font-size: 23rpx;
  color: #8a94a6;
}

.info-card {
  margin-top: 18rpx;
  background: #fff;
  border: 1rpx solid #e7ebf1;
  border-radius: 12rpx;
  padding: 24rpx;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-title {
  font-size: 28rpx;
  color: #1f2d3d;
  font-weight: 600;
  padding-left: 14rpx;
  border-left: 6rpx solid #2f6fed;
  margin-bottom: 16rpx;
  line-height: 1.2;
}

.card-head .card-title {
  margin-bottom: 0;
}

.card-action {
  font-size: 24rpx;
  color: #2f6fed;
}

.info-row {
  display: flex;
  align-items: flex-start;
  padding: 10rpx 0;
}

.info-label {
  width: 150rpx;
  flex-shrink: 0;
  font-size: 24rpx;
  color: #8a94a6;
}

.info-value {
  flex: 1;
  font-size: 25rpx;
  line-height: 1.5;
  color: #334155;
}

.info-sub {
  color: #8a94a6;
}

.business-link {
  margin-top: 12rpx;
  padding-top: 16rpx;
  border-top: 1rpx solid #f0f2f5;
  display: flex;
  align-items: center;
  gap: 4rpx;
  font-size: 24rpx;
  color: #2f6fed;
}

.empty-inline {
  padding: 24rpx 0;
  text-align: center;
  color: #9aa4b2;
  font-size: 24rpx;
}

.evidence-item {
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f1f3f6;
}

.evidence-item:last-child {
  border-bottom: none;
}

.file-icon {
  width: 64rpx;
  height: 64rpx;
  border-radius: 8rpx;
  background: #eef4ff;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.file-main {
  flex: 1;
  min-width: 0;
}

.file-name {
  display: block;
  font-size: 25rpx;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-meta {
  display: block;
  margin-top: 6rpx;
  font-size: 21rpx;
  color: #9aa4b2;
}

.timeline-item {
  display: flex;
  gap: 14rpx;
}

.timeline-rail {
  width: 18rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
}

.timeline-dot {
  width: 12rpx;
  height: 12rpx;
  border-radius: 50%;
  background: #c3cad6;
  margin-top: 10rpx;
}

.timeline-dot.first {
  background: #2f6fed;
}

.timeline-line {
  flex: 1;
  width: 2rpx;
  background: #e7ebf1;
  margin: 6rpx 0;
}

.timeline-main {
  flex: 1;
  padding-bottom: 22rpx;
}

.timeline-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
}

.timeline-title {
  font-size: 25rpx;
  color: #334155;
  font-weight: 600;
}

.timeline-time {
  flex-shrink: 0;
  font-size: 21rpx;
  color: #9aa4b2;
}

.timeline-content {
  display: block;
  margin-top: 8rpx;
  font-size: 24rpx;
  line-height: 1.55;
  color: #647186;
}

.timeline-operator {
  display: block;
  margin-top: 6rpx;
  font-size: 21rpx;
  color: #8a94a6;
}

.tool-row {
  margin-top: 18rpx;
  display: flex;
  background: #fff;
  border: 1rpx solid #e7ebf1;
  border-radius: 12rpx;
  overflow: hidden;
}

.tool-btn {
  flex: 1;
  height: 82rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  font-size: 25rpx;
  color: #435066;
  border-right: 1rpx solid #eef1f5;
}

.tool-btn:last-child {
  border-right: none;
}

.bottom-space {
  height: calc(150rpx + env(safe-area-inset-bottom));
}

.action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 18rpx 24rpx calc(18rpx + env(safe-area-inset-bottom));
  background: #fff;
  border-top: 1rpx solid #e7ebf1;
  display: flex;
  gap: 16rpx;
  z-index: 20;
}

.action-btn {
  flex: 1;
  height: 82rpx;
  line-height: 82rpx;
  border-radius: 10rpx;
  font-size: 28rpx;
  margin: 0;
  padding: 0;
  border: none;
}

.action-btn::after {
  border: none;
}

.action-btn.reject {
  background: #fff;
  border: 1rpx solid #d84a4a;
  color: #d84a4a;
}

.action-btn.approve {
  background: #2f6fed;
  color: #fff;
}

.action-btn.neutral {
  background: #eef4ff;
  color: #2f6fed;
}

.popup-mask {
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: 50;
  display: flex;
  align-items: flex-end;
}

.transfer-sheet {
  width: 100%;
  max-height: 78vh;
  background: #fff;
  border-radius: 20rpx 20rpx 0 0;
  padding: 24rpx 24rpx calc(20rpx + env(safe-area-inset-bottom));
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18rpx;
}

.sheet-title {
  font-size: 30rpx;
  color: #1f2d3d;
  font-weight: 600;
}

.sheet-close {
  font-size: 24rpx;
  color: #8a94a6;
}

.sheet-search {
  height: 72rpx;
  background: #f4f6f9;
  border-radius: 10rpx;
  padding: 0 18rpx;
  display: flex;
  align-items: center;
  gap: 10rpx;
}

.sheet-input {
  flex: 1;
  font-size: 25rpx;
}

.handler-list {
  margin-top: 12rpx;
  height: 52vh;
}

.handler-item {
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 18rpx 0;
  border-bottom: 1rpx solid #f1f3f6;
}

.handler-avatar {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: #eef4ff;
  color: #2f6fed;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 27rpx;
  font-weight: 600;
}

.handler-main {
  flex: 1;
  min-width: 0;
}

.handler-name {
  display: block;
  font-size: 27rpx;
  color: #1f2d3d;
}

.handler-dept {
  display: block;
  margin-top: 5rpx;
  font-size: 22rpx;
  color: #9aa4b2;
}
</style>
