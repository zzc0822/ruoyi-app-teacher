<template>
  <view class="page-container">
    <!-- 头部学生卡片 -->
    <view class="header-card">
      <image v-if="stu.photo && !photoError" class="header-avatar" :src="stuPhotoUrl(stu.photo)" mode="aspectFill" @error="photoError = true"></image>
      <view v-else class="header-avatar header-avatar-fallback">{{ (stu.studentName || '-').substring(0, 1) }}</view>
      <view class="header-info">
        <view class="header-name-row">
          <text class="header-name">{{ stu.studentName || '-' }}</text>
          <text class="header-gender" :class="String(stu.gender).trim() === '1' ? 'male' : (String(stu.gender).trim() === '2' ? 'female' : 'unknown')">{{ formatGender(stu.gender) }}</text>
        </view>
        <text class="header-xh">学号：{{ stu.xh || '-' }}</text>
        <text class="header-major">{{ stu.collegeName || '-' }} · {{ stu.majorName || '-' }} · {{ stu.className || '-' }}</text>
      </view>
    </view>

    <!-- 提示条 -->
    <view class="notice-bar" v-if="!fullAccess">
      <uni-icons type="info-filled" size="16" color="#ff9900"></uni-icons>
      <text>非本人所带学生，仅展示校内基本信息</text>
    </view>

    <!-- 一级视图：概览 / 档案 / 表现 -->
    <view v-if="viewTabs.length > 1" class="view-switch">
      <view
        v-for="item in viewTabs"
        :key="item.key"
        class="view-item"
        :class="{ active: activeView === item.key }"
        @click="switchView(item.key)"
      >
        <text>{{ item.label }}</text>
        <view class="view-line" v-if="activeView === item.key"></view>
      </view>
    </view>

    <!-- 内容区 -->
    <scroll-view scroll-y class="content-scroll">
      <!-- 概览 -->
      <view v-if="activeView === 'overview'" class="info-card overview-card">
        <view class="archive-overview overview-grid">
          <view class="archive-stat">
            <text class="archive-stat-value">{{ dormSummary.totalChecks || 0 }}</text>
            <text class="archive-stat-label">宿舍检查</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ attendanceSummary.totalCount || 0 }}</text>
            <text class="archive-stat-label">出勤异常</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ academicSummary.gpa || '-' }}</text>
            <text class="archive-stat-label">学期绩点</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value money">{{ money(aidSummary.totalAmount) }}</text>
            <text class="archive-stat-label">资助总额</text>
          </view>
        </view>
        <view class="archive-current">
          <text class="archive-current-label">当前宿舍</text>
          <text class="archive-current-value">{{ stu.sssh || '未安排' }}</text>
          <text v-if="dormSummary.latestCheckDate" class="archive-current-extra">最近检查 {{ dormSummary.latestCheckDate }}</text>
        </view>
        <view class="overview-row">
          <text class="overview-row-label">辅导员</text>
          <text class="overview-row-value">{{ stu.counselorName || '-' }}</text>
        </view>
        <view class="overview-row">
          <text class="overview-row-label">最近资助</text>
          <text class="overview-row-value">{{ aidSummary.recordCount ? aidSummary.recordCount + ' 项记录' : '暂无记录' }}</text>
        </view>
        <view v-if="archiveLoading" class="archive-state">在校表现加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
      </view>

      <!-- 基本信息 -->
      <view v-if="showBasicSection" class="info-card section-card">
        <view class="section-title">基本信息</view>
        <view class="info-row">
          <text class="info-label">学号</text>
          <text class="info-value">{{ stu.xh || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">姓名</text>
          <text class="info-value">{{ stu.studentName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">英文名</text>
          <text class="info-value">{{ stu.englishName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">性别</text>
          <text class="info-value">{{ formatGender(stu.gender) }}</text>
        </view>
        <view v-if="!isFieldHidden('sfzh')" class="info-row">
          <text class="info-label">身份证号</text>
          <text class="info-value">{{ stu.sfzh || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">政治面貌</text>
          <text class="info-value">{{ zzmmText(stu) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">学籍状态</text>
          <text class="info-value">{{ xjztText(stu.xjzt) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">学院</text>
          <text class="info-value">{{ stu.collegeName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">专业</text>
          <text class="info-value">{{ stu.majorName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">班级</text>
          <text class="info-value">{{ stu.className || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">年级</text>
          <text class="info-value">{{ stu.grade || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">培养层次</text>
          <text class="info-value">{{ dictLabel(pyccOptions, stu.pycc) }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">校区</text>
          <text class="info-value">{{ dictLabel(campusOptions, stu.campus) }}</text>
        </view>
        <view v-if="!isFieldHidden('phone')" class="info-row">
          <text class="info-label">手机号</text>
          <text class="info-value">{{ stu.phone || '-' }}</text>
        </view>
        <view v-if="!isFieldHidden('email')" class="info-row">
          <text class="info-label">邮箱</text>
          <text class="info-value" selectable>{{ stu.email || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">辅导员</text>
          <text class="info-value">{{ stu.counselorName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">辅导员电话</text>
          <text class="info-value" selectable>{{ stu.counselorPhone || '-' }}</text>
        </view>
      </view>

      <!-- 家庭信息 -->
      <view v-if="showFamilySection" class="info-card section-card">
        <view class="section-title">家庭与联系</view>
        <view v-if="!isFieldHidden('jtlxr')" class="info-row">
          <text class="info-label">家庭联系人</text>
          <text class="info-value">{{ stu.jtlxr || '-' }}</text>
        </view>
        <view v-if="!isFieldHidden('jtdh')" class="info-row">
          <text class="info-label">家庭联系电话</text>
          <text class="info-value" selectable>{{ stu.jtdh || '-' }}</text>
        </view>
        <view v-if="!isFieldHidden('jtdz')" class="info-row">
          <text class="info-label">家庭地址</text>
          <text class="info-value">{{ stu.jtdz || '-' }}</text>
        </view>
      </view>

      <!-- 个人信息 -->
      <view v-if="showPersonalSection" class="info-card section-card">
        <view class="section-title">个人与银行</view>
        <view v-if="!isFieldHidden('csrq')" class="info-row">
          <text class="info-label">出生日期</text>
          <text class="info-value">{{ stu.csrq || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">民族</text>
          <text class="info-value">{{ nzText(stu.nz) }}</text>
        </view>
        <view v-if="!isFieldHidden('sysf')" class="info-row">
          <text class="info-label">生源地</text>
          <text class="info-value">{{ stu.sysf || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">身高</text>
          <text class="info-value">{{ stu.sg ? stu.sg + ' cm' : '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">宿舍号</text>
          <text class="info-value">{{ stu.sssh || '-' }}</text>
        </view>
        <view v-if="!isFieldHidden('yhkkh')" class="info-row">
          <text class="info-label">银行卡号</text>
          <text class="info-value" selectable>{{ stu.yhkkh || '-' }}</text>
        </view>
        <view v-if="!isFieldHidden('khh')" class="info-row">
          <text class="info-label">开户行</text>
          <text class="info-value">{{ stu.khh || '-' }}</text>
        </view>
        <view v-if="!isFieldHidden('yhkBz')" class="info-row">
          <text class="info-label">银行卡备注</text>
          <text class="info-value">{{ stu.yhkBz || '-' }}</text>
        </view>
      </view>

      <!-- 住宿与检查 -->
      <view v-if="showDormSection" class="info-card archive-card section-card">
        <view class="section-title">住宿与检查</view>
        <view class="archive-overview">
          <view class="archive-stat">
            <text class="archive-stat-value">{{ dormSummary.totalChecks || 0 }}</text>
            <text class="archive-stat-label">检查次数</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ dormSummary.avgScore || 0 }}</text>
            <text class="archive-stat-label">平均分</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value warning">{{ dormSummary.problemCount || 0 }}</text>
            <text class="archive-stat-label">问题次数</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value danger">{{ dormSummary.contrabandCount || 0 }}</text>
            <text class="archive-stat-label">违禁品</text>
          </view>
        </view>
        <view class="archive-current">
          <text class="archive-current-label">当前宿舍</text>
          <text class="archive-current-value">{{ stu.sssh || '未安排' }}</text>
          <text v-if="dormSummary.latestCheckDate" class="archive-current-extra">最近检查 {{ dormSummary.latestCheckDate }}</text>
        </view>
        <view v-if="archiveLoading" class="archive-state">宿舍检查加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
        <template v-else>
          <view v-if="dormRecords.length" class="archive-section">
            <text class="archive-section-title">检查记录</text>
            <view v-for="item in dormRecords" :key="item.recordId" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.checkDate }} · {{ item.roomNo || item.roomCode || '宿舍' }}</text>
                <text class="record-score" :class="dormLevelTone(item.level)">{{ item.finalScore }}分</text>
              </view>
              <view class="record-meta">
                <text>{{ dormLevelText(item.level) }}</text>
                <text v-if="item.taskName">{{ item.taskName }}</text>
                <text v-if="item.checkerName">{{ item.checkerName }}</text>
                <text v-if="item.checkResult === 'refused'" class="danger">拒检</text>
                <text v-else-if="item.checkResult === 'empty'" class="muted">无人</text>
              </view>
              <view v-if="item.deductionSummary" class="record-detail">扣分：{{ item.deductionSummary }}</view>
              <view v-if="item.contrabandSummary" class="record-detail danger">违禁品：{{ item.contrabandSummary }}</view>
              <view v-if="item.rectifyStatus && item.rectifyStatus !== 'none'" class="record-detail">
                整改：{{ rectifyStatusText(item.rectifyStatus) }}
              </view>
              <view v-if="item.remark" class="record-detail">{{ item.remark }}</view>
            </view>
          </view>
          <view v-else class="archive-state">暂无宿舍检查记录</view>
        </template>
      </view>

      <!-- 晚归记录 -->
      <view v-if="showLateSection" class="info-card archive-card section-card">
        <view class="section-title">晚归记录</view>
        <view class="archive-overview">
          <view class="archive-stat">
            <text class="archive-stat-value">{{ lateSummary.totalCount || 0 }}</text>
            <text class="archive-stat-label">晚归次数</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value warning">{{ lateSummary.pendingCount || 0 }}</text>
            <text class="archive-stat-label">待核实</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ lateSummary.confirmedCount || 0 }}</text>
            <text class="archive-stat-label">晚归属实</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ lateSummary.historyCount || 0 }}</text>
            <text class="archive-stat-label">历史晚归</text>
          </view>
        </view>
        <view v-if="archiveLoading" class="archive-state">晚归记录加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
        <template v-else>
          <view v-if="lateRecords.length" class="archive-section">
            <text class="archive-section-title">晚归明细</text>
            <view v-for="item in lateRecords" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ lateTimeText(item) }} · {{ item.lateType || '其他' }}</text>
                <text class="attendance-tag" :class="lateTone(item)">{{ lateVerifyText(item) }}</text>
              </view>
              <view class="record-meta">
                <text v-if="lateRoomText(item)">{{ lateRoomText(item) }}</text>
                <text v-if="item.followBy">跟踪教育 {{ item.followBy }}</text>
              </view>
              <view class="record-detail">{{ item.lateReason || '未填写原因' }}</view>
              <view v-if="lateDeductText(item) !== '不扣分'" class="record-detail danger">{{ lateDeductText(item) }}</view>
            </view>
          </view>
          <view v-else class="archive-state">暂无晚归记录</view>
        </template>
      </view>

      <!-- 车辆登记 -->
      <view v-if="showVehicleSection" class="info-card archive-card section-card">
        <view class="section-title">车辆登记</view>
        <view class="archive-overview">
          <view class="archive-stat">
            <text class="archive-stat-value">{{ vehicleSummary.totalCount || 0 }}</text>
            <text class="archive-stat-label">登记车辆</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ vehicleSummary.verifiedCount || 0 }}</text>
            <text class="archive-stat-label">已通过</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value warning">{{ vehicleSummary.pendingCount || 0 }}</text>
            <text class="archive-stat-label">待核实</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value danger">{{ vehicleSummary.rejectedCount || 0 }}</text>
            <text class="archive-stat-label">已驳回</text>
          </view>
        </view>
        <view v-if="archiveLoading" class="archive-state">车辆登记加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
        <template v-else>
          <view v-if="vehicleRecords.length" class="archive-section">
            <text class="archive-section-title">登记明细</text>
            <view v-for="item in vehicleRecords" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ vehicleTypeLabel(item.vehicleType) }} · {{ item.plateNo || '未填车牌' }}</text>
                <text class="attendance-tag" :class="vehicleTone(item.verifyStatus)">{{ vehicleStatusLabel(item.verifyStatus) }}</text>
              </view>
              <view class="record-meta">
                <text v-if="item.createTime">登记 {{ item.createTime }}</text>
                <text v-if="item.verifyTime">核实 {{ item.verifyTime }}</text>
              </view>
              <view v-if="item.verifyRemark || item.applyReason" class="record-detail">{{ item.verifyRemark || item.applyReason }}</view>
            </view>
          </view>
          <view v-else class="archive-state">暂无车辆登记记录</view>
        </template>
      </view>

      <!-- 上课出勤 -->
      <view v-if="showAttendanceSection" class="info-card archive-card section-card">
        <view class="section-title">上课出勤</view>
        <view class="archive-overview attendance-overview">
          <view class="archive-stat">
            <text class="archive-stat-value">{{ attendanceSummary.totalCount || 0 }}</text>
            <text class="archive-stat-label">异常次数</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value warning">{{ attendanceSummary.lateCount || 0 }}</text>
            <text class="archive-stat-label">迟到</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value warning">{{ attendanceSummary.earlyLeaveCount || 0 }}</text>
            <text class="archive-stat-label">早退</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value danger">{{ attendanceSummary.truantCount || 0 }}</text>
            <text class="archive-stat-label">旷课</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ attendanceSummary.leaveCount || 0 }}</text>
            <text class="archive-stat-label">请假</text>
          </view>
        </view>
        <view v-if="archiveLoading" class="archive-state">出勤记录加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
        <template v-else>
          <view v-if="attendanceRecords.length" class="archive-section">
            <text class="archive-section-title">异常明细</text>
            <view v-for="(item, idx) in attendanceRecords" :key="idx" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.checkDate }} · {{ item.courseName || item.className || '课堂' }}</text>
                <text class="attendance-tag" :class="absentTypeTone(item.absentType)">{{ absentTypeText(item.absentType) }}</text>
              </view>
              <view class="record-meta">
                <text v-if="item.lessonNo">第{{ item.lessonNo }}节</text>
                <text v-if="item.classRoom">{{ item.classRoom }}</text>
                <text v-if="item.className">{{ item.className }}</text>
              </view>
              <view v-if="item.remark" class="record-detail">{{ item.remark }}</view>
            </view>
          </view>
          <view v-else class="archive-state">暂无上课出勤异常记录</view>
        </template>
      </view>

      <!-- 学习成绩 -->
      <view v-if="showAcademicSection" class="info-card archive-card section-card">
        <view class="section-title">学习成绩</view>
        <view class="archive-overview">
          <view class="archive-stat">
            <text class="archive-stat-value">{{ academicSummary.gpa || '-' }}</text>
            <text class="archive-stat-label">学期绩点</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ academicSummary.weightedAvg || '-' }}</text>
            <text class="archive-stat-label">加权平均</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ academicSummary.creditEarned || 0 }}</text>
            <text class="archive-stat-label">已获学分</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value" :class="{ danger: academicSummary.failCnt > 0 }">{{ academicSummary.failCnt || 0 }}</text>
            <text class="archive-stat-label">不及格</text>
          </view>
        </view>
        <view v-if="archiveLoading" class="archive-state">学习成绩加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
        <template v-else>
          <view v-if="academicStats.length" class="archive-section">
            <text class="archive-section-title">学期统计</text>
            <view v-for="item in academicStats" :key="item.semesterId || item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.semesterId || '累计' }}</text>
                <text class="record-score">{{ item.gpa || '-' }} 绩点</text>
              </view>
              <view class="record-meta">
                <text>加权 {{ item.weightedAvg || '-' }}</text>
                <text>已获 {{ item.creditEarned || 0 }} 学分</text>
                <text v-if="item.failCnt">不及格 {{ item.failCnt }} 门</text>
                <text v-if="item.bjRank">班级第 {{ item.bjRank }}</text>
              </view>
            </view>
          </view>
          <view v-if="academicRecords.length" class="archive-section">
            <text class="archive-section-title">最近学期课程</text>
            <view v-for="item in academicRecords" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.courseName }}</text>
                <text class="record-amount">{{ item.score != null ? item.score + '分' : (item.gradeLevel || '-') }}</text>
              </view>
              <view class="record-meta">
                <text v-if="item.semesterId">{{ item.semesterId }}</text>
                <text v-if="item.credit">{{ item.credit }} 学分</text>
                <text v-if="item.gpa">{{ item.gpa }} 绩点</text>
                <text v-if="item.examType">{{ item.examType }}</text>
              </view>
            </view>
          </view>
          <view v-if="!academicStats.length && !academicRecords.length" class="archive-state">暂无学习成绩记录</view>
        </template>
      </view>

      <!-- 奖助学金 -->
      <view v-if="showAidSection" class="info-card archive-card section-card">
        <view class="section-title">奖助学金</view>
        <view class="archive-overview aid-overview">
          <view class="archive-stat archive-stat-wide">
            <text class="archive-stat-value money">{{ money(aidSummary.totalAmount) }}</text>
            <text class="archive-stat-label">资助总额</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ money(aidSummary.scholarshipAmount) }}</text>
            <text class="archive-stat-label">奖助学金</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ money(aidSummary.grantAmount) }}</text>
            <text class="archive-stat-label">补助</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ money(aidSummary.loanAmount) }}</text>
            <text class="archive-stat-label">助学贷款</text>
          </view>
          <view class="archive-stat">
            <text class="archive-stat-value">{{ money(aidSummary.workAmount) }}</text>
            <text class="archive-stat-label">勤工助学</text>
          </view>
        </view>
        <view v-if="archiveLoading" class="archive-state">奖助学金加载中...</view>
        <view v-else-if="archiveError" class="archive-state archive-state-error" @click="loadArchive(true)">{{ archiveError }}，点击重试</view>
        <template v-else>
          <view v-if="aidScholarships.length" class="archive-section">
            <text class="archive-section-title">奖助学金</text>
            <view v-for="item in aidScholarships" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.academicYear }} · {{ scholarshipCategoryText(item.category) }}</text>
                <text class="record-amount">{{ money(item.amount) }}</text>
              </view>
              <view class="record-meta">
                <text class="aid-status" :class="aidStatusTone('scholar', item.status)">{{ aidStatusText('scholar', item.status) }}</text>
                <text v-if="item.grantDate">发放 {{ item.grantDate }}</text>
                <text v-if="item.apprLevel">认定 {{ item.apprLevel }}</text>
              </view>
            </view>
          </view>
          <view v-if="aidGrants.length" class="archive-section">
            <text class="archive-section-title">临时补助</text>
            <view v-for="item in aidGrants" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.academicYear }} · {{ grantTypeText(item.grantType) }}</text>
                <text class="record-amount">{{ money(item.amount) }}</text>
              </view>
              <view class="record-meta">
                <text class="aid-status" :class="aidStatusTone('grant', item.status)">{{ aidStatusText('grant', item.status) }}</text>
                <text v-if="item.grantDate">发放 {{ item.grantDate }}</text>
              </view>
              <view v-if="item.reason" class="record-detail">{{ item.reason }}</view>
            </view>
          </view>
          <view v-if="aidLoans.length" class="archive-section">
            <text class="archive-section-title">助学贷款</text>
            <view v-for="item in aidLoans" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.academicYear }} · {{ loanTypeText(item.loanType) }}</text>
                <text class="record-amount">{{ money(item.amount) }}</text>
              </view>
              <view class="record-meta">
                <text class="aid-status" :class="aidStatusTone('loan', item.status)">{{ aidStatusText('loan', item.status) }}</text>
                <text v-if="item.bankName">{{ item.bankName }}</text>
                <text v-if="item.disburseDate">放款 {{ item.disburseDate }}</text>
              </view>
              <view v-if="item.contractNo" class="record-detail">合同号：{{ item.contractNo }}</view>
            </view>
          </view>
          <view v-if="aidWorks.length" class="archive-section">
            <text class="archive-section-title">勤工助学</text>
            <view v-for="item in aidWorks" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.academicYear }} · {{ item.postName || '勤工助学' }}</text>
                <text class="record-amount">{{ money(item.amount) }}</text>
              </view>
              <view class="record-meta">
                <text class="aid-status" :class="aidStatusTone('work', item.status)">{{ aidStatusText('work', item.status) }}</text>
                <text v-if="item.employer">{{ item.employer }}</text>
                <text v-if="item.workHours">{{ item.workHours }} 小时</text>
              </view>
            </view>
          </view>
          <view v-if="aidAppraisals.length" class="archive-section">
            <text class="archive-section-title">困难认定</text>
            <view v-for="item in aidAppraisals" :key="item.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ item.academicYear }} · 家庭经济困难认定</text>
                <text class="aid-status" :class="aidStatusTone('appr', item.status)">{{ aidStatusText('appr', item.status) }}</text>
              </view>
              <view class="record-meta">
                <text v-if="item.applyLevel">申请 {{ item.applyLevel }}</text>
                <text v-if="item.apprLevel">认定 {{ item.apprLevel }}</text>
                <text v-if="item.familyPerCapita">人均年收入 {{ money(item.familyPerCapita) }}</text>
              </view>
              <view v-if="item.hardshipTypes" class="record-detail">{{ item.hardshipTypes }}</view>
            </view>
          </view>
          <view v-if="!hasAidRecords" class="archive-state">暂无奖助学金记录</view>
        </template>
      </view>

      <!-- 成长记录 -->
      <view v-if="showGrowthSection" class="info-card archive-card section-card">
        <view class="section-title">成长记录</view>
        <view v-if="growthLoading" class="archive-state">成长记录加载中...</view>
        <view v-else-if="growthError" class="archive-state archive-state-error" @click="loadGrowth(true)">{{ growthError }}，点击重试</view>
        <template v-else>
          <view class="archive-overview growth-overview">
            <view class="archive-stat">
              <text class="archive-stat-value">{{ growthTimeline.length }}</text>
              <text class="archive-stat-label">成长记录</text>
            </view>
            <view class="archive-stat">
              <text class="archive-stat-value">{{ growthTags.length }}</text>
              <text class="archive-stat-label">在标标签</text>
            </view>
            <view class="archive-stat">
              <text class="archive-stat-value danger">{{ growthWarnings.length }}</text>
              <text class="archive-stat-label">预警记录</text>
            </view>
          </view>
          <view v-if="growthWarnings.length" class="archive-section">
            <text class="archive-section-title">预警记录</text>
            <view v-for="warning in growthWarnings.slice(0, 8)" :key="warning.id" class="archive-record">
              <view class="record-head">
                <text class="record-title">{{ warning.warningContent || warning.warningReason || '预警待复核' }}</text>
                <text class="aid-status" :class="warningTone(warning.warningLevel)">{{ warningLevelText(warning.warningLevel) }}</text>
              </view>
              <view class="record-meta">
                <text v-if="warning.warningDate">{{ warning.warningDate }}</text>
                <text v-if="Number(warning.isConfirmed) === 1">已处置</text>
                <text v-else>待处置</text>
              </view>
            </view>
          </view>
          <view v-if="growthTimeline.length" class="archive-section">
            <text class="archive-section-title">成长时间轴</text>
            <view v-for="(event, idx) in growthTimeline" :key="idx" class="timeline-item">
              <view class="timeline-line"></view>
              <view class="timeline-dot"></view>
              <view class="timeline-body">
                <view class="record-head">
                  <text class="record-title">{{ event.eventTitle || eventTypeText(event.eventType) }}</text>
                  <text class="timeline-time">{{ event.occurredTime || event.createTime || '' }}</text>
                </view>
                <view class="record-meta">
                  <text>{{ event.source || eventTypeText(event.eventType) }}</text>
                </view>
                <view v-if="event.eventDetail" class="record-detail">{{ event.eventDetail }}</view>
              </view>
            </view>
          </view>
          <view v-if="!growthTimeline.length && !growthWarnings.length" class="archive-state">暂无成长记录</view>
        </template>
      </view>

      <!-- 校内信息（非本人所带学生只显示此页） -->
      <view v-if="!fullAccess" class="info-card">
        <view class="info-row">
          <text class="info-label">学院</text>
          <text class="info-value">{{ stu.collegeName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">专业</text>
          <text class="info-value">{{ stu.majorName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">班级</text>
          <text class="info-value">{{ stu.className || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">学号</text>
          <text class="info-value">{{ stu.xh || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">辅导员</text>
          <text class="info-value">{{ stu.counselorName || '-' }}</text>
        </view>
        <view class="info-row">
          <text class="info-label">辅导员电话</text>
          <text class="info-value" selectable>{{ stu.counselorPhone || '-' }}</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script>
import { getStuinfoDetail, getStudentArchive, getStudentPortrait } from '@/api/student/stuinfo'
import { getDicts } from '@/api/system/dict/data'

export default {
  data() {
    return {
      xh: '',
      scene: '',
      stu: {},
      fullAccess: false,
      detailPolicy: null,
      photoError: false,
      activeView: 'overview',
      archive: null,
      archiveLoading: false,
      archiveError: '',
      growth: null,
      growthLoading: false,
      growthError: '',
      growthLoaded: false,
      mzOptions: [],
      xjztOptions: [],
      zzmmOptions: [],
      pyccOptions: [],
      campusOptions: []
    }
  },
  computed: {
    viewModules() {
      const policy = this.archive && this.archive.viewPolicy
      if (policy && Array.isArray(policy.modules) && policy.modules.length) {
        return policy.modules
      }
      if (this.detailPolicy && Array.isArray(this.detailPolicy.modules) && this.detailPolicy.modules.length) {
        return this.detailPolicy.modules
      }
      if (this.archive && this.archive.fullAccess) {
        return [
          'profile.basic', 'profile.family', 'profile.personal', 'profile.bank',
          'performance.dorm', 'performance.late', 'performance.vehicle',
          'performance.attendance', 'performance.academic',
          'performance.aid', 'performance.growth'
        ]
      }
      return ['profile.basic']
    },
    hiddenFields() {
      const policy = (this.archive && this.archive.viewPolicy) || this.detailPolicy
      return (policy && policy.hiddenFields) || []
    },
    showPerformance() {
      return this.viewModules.some(code => code.indexOf('performance.') === 0)
    },
    viewTabs() {
      const tabs = []
      if (this.showPerformance) tabs.push({ key: 'overview', label: '概览' })
      tabs.push({ key: 'profile', label: '档案' })
      if (this.showPerformance) tabs.push({ key: 'performance', label: '表现' })
      return tabs
    },
    showBasicSection() {
      return this.activeView === 'profile' && this.viewModules.includes('profile.basic')
    },
    showFamilySection() {
      return this.activeView === 'profile' && this.viewModules.includes('profile.family')
    },
    showPersonalSection() {
      return this.activeView === 'profile' && this.viewModules.includes('profile.personal')
    },
    showDormSection() {
      return this.activeView === 'performance' && this.viewModules.includes('performance.dorm')
    },
    showLateSection() {
      return this.activeView === 'performance'
        && (this.viewModules.includes('performance.late') || this.viewModules.includes('performance.dorm'))
    },
    showVehicleSection() {
      return this.activeView === 'performance'
        && (this.viewModules.includes('performance.vehicle') || this.viewModules.includes('performance.dorm'))
    },
    showAttendanceSection() {
      return this.activeView === 'performance' && this.viewModules.includes('performance.attendance')
    },
    showAcademicSection() {
      return this.activeView === 'performance' && this.viewModules.includes('performance.academic')
    },
    showAidSection() {
      return this.activeView === 'performance' && this.viewModules.includes('performance.aid')
    },
    showGrowthSection() {
      return this.activeView === 'performance' && this.viewModules.includes('performance.growth')
    },
    dormSummary() {
      return (this.archive && this.archive.dorm && this.archive.dorm.summary) || {}
    },
    dormRecords() {
      return (this.archive && this.archive.dorm && this.archive.dorm.records) || []
    },
    lateSummary() {
      return (this.archive && this.archive.late && this.archive.late.summary) || {}
    },
    lateRecords() {
      return (this.archive && this.archive.late && this.archive.late.records) || []
    },
    vehicleSummary() {
      return (this.archive && this.archive.vehicle && this.archive.vehicle.summary) || {}
    },
    vehicleRecords() {
      return (this.archive && this.archive.vehicle && this.archive.vehicle.records) || []
    },
    attendanceSummary() {
      return (this.archive && this.archive.attendance && this.archive.attendance.summary) || {}
    },
    attendanceRecords() {
      return (this.archive && this.archive.attendance && this.archive.attendance.records) || []
    },
    academicSummary() {
      return (this.archive && this.archive.academic && this.archive.academic.summary) || {}
    },
    academicStats() {
      return (this.archive && this.archive.academic && this.archive.academic.semesters) || []
    },
    academicRecords() {
      return (this.archive && this.archive.academic && this.archive.academic.records) || []
    },
    aidSummary() {
      return (this.archive && this.archive.aid && this.archive.aid.summary) || {}
    },
    aidScholarships() {
      return (this.archive && this.archive.aid && this.archive.aid.scholarships) || []
    },
    aidGrants() {
      return (this.archive && this.archive.aid && this.archive.aid.grants) || []
    },
    aidLoans() {
      return (this.archive && this.archive.aid && this.archive.aid.loans) || []
    },
    aidWorks() {
      return (this.archive && this.archive.aid && this.archive.aid.works) || []
    },
    aidAppraisals() {
      return (this.archive && this.archive.aid && this.archive.aid.appraisals) || []
    },
    hasAidRecords() {
      return this.aidScholarships.length > 0 || this.aidGrants.length > 0 ||
        this.aidLoans.length > 0 || this.aidWorks.length > 0 || this.aidAppraisals.length > 0
    },
    growthTimeline() {
      return (this.growth && (this.growth.archiveTimeline || this.growth.timeline)) || []
    },
    growthTags() {
      return (this.growth && this.growth.tags) || []
    },
    growthWarnings() {
      return (this.growth && this.growth.warnings) || []
    }
  },
  onLoad(options) {
    this.xh = options.xh || ''
    this.scene = options.scene || ''
    this.loadDicts()
    if (this.xh) {
      this.loadDetail()
    }
  },
  methods: {
    loadDicts() {
      getDicts('base_mz').then(res => {
        const options = (res.data || []).map(d => ({ label: d.dictLabel, value: d.dictValue }))
        if (options.length) this.mzOptions = options
      }).catch(() => {})
      getDicts('base_xj_status').then(res => {
        const options = (res.data || []).map(d => ({ label: d.dictLabel, value: d.dictValue }))
        if (options.length) this.xjztOptions = options
      }).catch(() => {})
      getDicts('sys_zzmm').then(res => {
        const options = (res.data || []).map(d => ({ label: d.dictLabel, value: d.dictValue }))
        if (options.length) this.zzmmOptions = options
      }).catch(() => {})
      getDicts('base_pycc').then(res => {
        const options = (res.data || []).map(d => ({ label: d.dictLabel, value: d.dictValue }))
        if (options.length) this.pyccOptions = options
      }).catch(() => {})
      getDicts('base_campus').then(res => {
        const options = (res.data || []).map(d => ({ label: d.dictLabel, value: d.dictValue }))
        if (options.length) this.campusOptions = options
      }).catch(() => {})
    },
    dictLabel(options, value) {
      if (value == null || value === '') return '-'
      const key = String(value).trim()
      const hit = options.find(o => String(o.value) === key)
      return hit ? hit.label : value
    },
    zzmmText(stu) {
      if (!stu) return '-'
      return stu.zzmmName || this.dictLabel(this.zzmmOptions, stu.zzmmEff || stu.zzmm)
    },
    nzText(nz) {
      if (!nz) return '-'
      return this.dictLabel(this.mzOptions, nz)
    },
    xjztText(xjzt) {
      if (!xjzt) return '-'
      return this.dictLabel(this.xjztOptions, xjzt)
    },
    loadDetail() {
      uni.showLoading({ title: '加载中' })
      getStuinfoDetail(this.xh, this.scene).then(res => {
        this.stu = res.data.stu || {}
        this.fullAccess = res.data.fullAccess === true
        this.detailPolicy = res.data.viewPolicy || null
        if (!this.fullAccess) {
          this.activeView = 'profile'
        } else {
          this.activeView = this.showPerformance ? 'overview' : 'profile'
        }
        this.loadArchive()
      }).catch(err => {
        uni.showToast({ title: err.message || '加载失败', icon: 'none' })
      }).finally(() => {
        uni.hideLoading()
      })
    },
    switchView(key) {
      this.activeView = key
      if (key === 'performance' && this.fullAccess && !this.growthLoaded) {
        this.loadGrowth()
      }
    },
    isFieldHidden(field) {
      return this.hiddenFields.indexOf(field) !== -1
    },
    loadArchive(force = false) {
      if (!this.fullAccess || this.archiveLoading) return
      if (this.archive && !force) return
      this.archiveLoading = true
      this.archiveError = ''
      getStudentArchive(this.xh, this.scene).then(res => {
        this.archive = res.data || {}
        if (!this.showPerformance && this.activeView !== 'profile') {
          this.activeView = 'profile'
        }
      }).catch(err => {
        this.archive = null
        this.archiveError = (err && (err.msg || err.message)) || '档案加载失败'
      }).finally(() => {
        this.archiveLoading = false
      })
    },
    loadGrowth(force = false) {
      if (!this.fullAccess || this.growthLoading) return
      if (this.growthLoaded && !force) return
      this.growthLoading = true
      this.growthError = ''
      getStudentPortrait(this.xh).then(res => {
        this.growth = res.data || null
        this.growthLoaded = true
      }).catch(err => {
        this.growth = null
        this.growthError = (err && (err.msg || err.message)) || '成长记录加载失败'
      }).finally(() => {
        this.growthLoading = false
      })
    },
    money(value) {
      if (value === null || value === undefined || value === '') return '0.00'
      const num = Number(value)
      if (isNaN(num)) return String(value)
      return num.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    dormLevelText(level) {
      return { excellent: '优秀', good: '良好', pass: '合格', fail: '不合格' }[level] || '已检查'
    },
    dormLevelTone(level) {
      if (level === 'fail') return 'danger'
      if (level === 'excellent') return 'excellent'
      if (level === 'good') return 'good'
      return ''
    },
    rectifyStatusText(status) {
      return {
        pending: '待整改',
        submitted: '待复核',
        rejected: '复核打回',
        overdue: '已逾期',
        passed: '整改通过',
        closed: '已关闭'
      }[status] || status || '-'
    },
    lateTimeText(row) {
      if (!row) return '-'
      return row.lateTime || row.lateDate || '-'
    },
    lateRoomText(row) {
      if (!row) return ''
      return [row.buildingName, row.roomNo].filter(v => v).join(' ')
    },
    lateVerifyText(row) {
      if (!row) return '-'
      if (row.recordStatus === '1' || row.verifyResult === '2') {
        return '历史晚归'
      }
      if (row.verifyResult === '1') {
        return '晚归属实'
      }
      return row.followTalkId ? '已核实' : '待核实'
    },
    lateTone(row) {
      if (!row) return ''
      if (row.recordStatus === '1' || row.verifyResult === '2') {
        return 'danger'
      }
      if (row.verifyResult === '1') {
        return 'success'
      }
      return 'warning'
    },
    lateDeductText(row) {
      if (!row || row.recordStatus === '1' || row.verifyResult === '2') {
        return '不扣分'
      }
      const points = Math.abs(Number(row.deductPoints || 0))
      return points > 0 ? '扣 ' + points + ' 分' : '不扣分'
    },
    vehicleTypeLabel(type) {
      return { motorcycle: '摩托车', electric_bike: '电动车', bicycle: '自行车', car: '汽车' }[type] || type || '-'
    },
    vehicleStatusLabel(status) {
      return { pending: '待核实', verified: '已通过', rejected: '已驳回' }[status] || status || '-'
    },
    vehicleTone(status) {
      if (status === 'verified') return 'success'
      if (status === 'rejected') return 'danger'
      return 'warning'
    },
    absentTypeText(type) {
      return { late: '迟到', early_leave: '早退', truant: '旷课', leave: '请假', absent: '缺勤' }[type] || '异常'
    },
    absentTypeTone(type) {
      if (type === 'truant') return 'danger'
      if (type === 'late' || type === 'early_leave') return 'warning'
      return ''
    },
    scholarshipCategoryText(category) {
      return {
        NATIONAL: '国家奖学金',
        INSPIRE: '国家励志奖学金',
        GRANT: '国家助学金',
        SOCIAL: '社会奖助',
        OTHER: '其他奖助'
      }[category] || category || '奖助学金'
    },
    grantTypeText(type) {
      return {
        TEMP: '临时困难补助',
        MEAL: '餐补',
        TRAFFIC: '交通补助',
        TEXTBOOK: '教材补助',
        OTHER: '其他补助'
      }[type] || type || '临时补助'
    },
    loanTypeText(type) {
      return { SOURCE: '生源地信用助学贷款', CAMPUS: '校园地助学贷款' }[type] || type || '助学贷款'
    },
    aidStatusText(kind, status) {
      const maps = {
        scholar: { 0: '申报', 1: '院评', 2: '校评', 3: '公示', 4: '已发放', 5: '退回' },
        grant: { 0: '申请', 1: '审批中', 2: '已发放', 3: '驳回' },
        loan: { 0: '申请', 1: '已受理', 2: '已放款', 3: '已结清', 4: '作废' },
        work: { 0: '待上岗', 1: '在岗', 2: '已结束', 3: '终止' },
        appr: { 0: '草稿', 1: '班级评议', 2: '院审', 3: '校审', 4: '公示', 5: '已认定', 6: '已退回' }
      }
      return (maps[kind] && maps[kind][status]) || '状态未记录'
    },
    aidStatusTone(kind, status) {
      const success = {
        scholar: ['4'],
        grant: ['2'],
        loan: ['2', '3'],
        work: ['1', '2'],
        appr: ['5']
      }
      const danger = {
        scholar: ['5'],
        grant: ['3'],
        loan: ['4'],
        work: ['3'],
        appr: ['6']
      }
      const warning = {
        scholar: ['1', '2', '3'],
        grant: ['0', '1'],
        loan: ['0', '1'],
        work: ['0'],
        appr: ['1', '2', '3', '4']
      }
      const key = String(status)
      if (success[kind] && success[kind].indexOf(key) >= 0) return 'success'
      if (danger[kind] && danger[kind].indexOf(key) >= 0) return 'danger'
      if (warning[kind] && warning[kind].indexOf(key) >= 0) return 'warning'
      return ''
    },
    warningLevelText(level) {
      return { red: '红色预警', orange: '橙色预警', yellow: '黄色预警' }[level] || '预警'
    },
    warningTone(level) {
      if (level === 'red') return 'danger'
      if (level === 'orange' || level === 'yellow') return 'warning'
      return ''
    },
    eventTypeText(type) {
      return {
        LEAVE: '请销假',
        OFFCAMPUS: '外宿登记',
        TALK: '谈心谈话',
        WARNING: '预警提醒',
        AID: '资助认定',
        CHANGE: '学籍异动',
        DORM: '宿舍整改',
        PSYCH: '心理关注',
        ENROLL: '入学',
        CLASS_CHANGE: '班级变更',
        STATUS_CHANGE: '学籍变更',
        ARCHIVE: '归档',
        EXCEPTION_IN: '异动转入',
        EXCEPTION_OUT: '异动转出'
      }[type] || type || '成长记录'
    },
    stuPhotoUrl(photo) {
      if (!photo) return ''
      if (photo.startsWith('http')) return photo
      return require('@/config.js').baseUrl + photo
    },
    formatGender(gender) {
      const val = gender == null ? '' : String(gender).trim()
      if (val === '1') return '男'
      if (val === '2') return '女'
      return '未知'
    },
    genderClass(gender) {
      const val = gender == null ? '' : String(gender).trim()
      if (val === '1') return 'male'
      if (val === '2') return 'female'
      return 'unknown'
    }
  }
}
</script>

<style lang="scss" scoped>
.page-container {
  min-height: 100vh;
  background: #f5f6f7;
}

.header-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #2979ff, #1a5cd8);
  padding: 40rpx 30rpx;
}

.header-avatar {
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  border: 4rpx solid rgba(255, 255, 255, 0.3);
  background: #eee;
  flex-shrink: 0;
}

.header-avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  color: #fff;
  font-size: 52rpx;
  font-weight: bold;
  background: rgba(255, 255, 255, 0.18);
}

.header-info {
  flex: 1;
  margin-left: 30rpx;
}

.header-name-row {
  display: flex;
  align-items: center;
}

.header-name {
  font-size: 40rpx;
  font-weight: bold;
  color: #fff;
}

.header-gender {
  margin-left: 16rpx;
  font-size: 22rpx;
  padding: 4rpx 14rpx;
  border-radius: 12rpx;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.header-xh {
  display: block;
  margin-top: 12rpx;
  font-size: 28rpx;
  color: rgba(255, 255, 255, 0.9);
}

.header-major {
  display: block;
  margin-top: 8rpx;
  font-size: 26rpx;
  color: rgba(255, 255, 255, 0.85);
}

.notice-bar {
  display: flex;
  align-items: center;
  background: #fffbe6;
  padding: 20rpx 30rpx;
  color: #ff9900;
  font-size: 26rpx;
  text {
    margin-left: 10rpx;
  }
}

.tab-scroll {
  width: 100%;
  background: #fff;
  border-bottom: 1rpx solid #eee;
  white-space: nowrap;
}

.tab-bar {
  display: inline-flex;
  min-width: 100%;
  box-sizing: border-box;
}

.tab-item {
  flex: 0 0 auto;
  width: 136rpx;
  box-sizing: border-box;
  text-align: center;
  padding: 22rpx 0;
  font-size: 24rpx;
  color: #666;
  position: relative;
  white-space: nowrap;
}

.tab-bar.single-tab {
  display: flex;
}

.tab-bar.single-tab .tab-item {
  width: auto;
  flex: 1;
  font-size: 28rpx;
}

.tab-item.active {
  color: #2979ff;
  font-weight: bold;
}

.tab-line {
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 40rpx;
  height: 4rpx;
  background: #2979ff;
  border-radius: 2rpx;
}

.content-scroll {
  padding: 20rpx 24rpx;
}

.info-card {
  background: #fff;
  border-radius: 16rpx;
  padding: 0 24rpx;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.info-row:last-child {
  border-bottom: none;
}

.info-label {
  font-size: 28rpx;
  color: #666;
}

.info-value {
  font-size: 28rpx;
  color: #333;
  max-width: 60%;
  text-align: right;
  word-break: break-all;
}

.archive-card {
  padding: 0 24rpx 28rpx;
}

.archive-overview {
  display: flex;
  flex-wrap: wrap;
  padding: 20rpx 0 6rpx;
  border-bottom: 1rpx solid #f0f0f0;
}

.archive-stat {
  width: 25%;
  padding: 14rpx 0;
  text-align: center;
  box-sizing: border-box;
}

.archive-stat-wide {
  width: 50%;
}

.attendance-overview .archive-stat {
  width: 20%;
}

.aid-overview .archive-stat {
  width: 25%;
}

.aid-overview .archive-stat-wide {
  width: 100%;
}

.growth-overview .archive-stat {
  width: 33.333%;
}

.archive-stat-value {
  display: block;
  font-size: 32rpx;
  font-weight: 700;
  color: #1f2d3d;
  font-variant-numeric: tabular-nums;
}

.archive-stat-value.warning {
  color: #b45309;
}

.archive-stat-value.danger {
  color: #b91c1c;
}

.archive-stat-value.money {
  color: #0f766e;
}

.archive-stat-label {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #8a94a6;
}

.archive-current {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
  font-size: 25rpx;
}

.archive-current-label {
  color: #8a94a6;
  margin-right: 12rpx;
}

.archive-current-value {
  color: #1f2d3d;
  font-weight: 600;
}

.archive-current-extra {
  margin-left: 18rpx;
  color: #8a94a6;
  font-size: 22rpx;
}

.archive-section {
  margin-top: 26rpx;
}

.archive-section-title {
  display: block;
  margin-bottom: 14rpx;
  font-size: 26rpx;
  font-weight: 600;
  color: #1f2d3d;
}

.archive-record {
  background: #f8fafc;
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: 16rpx;
}

.record-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.record-title {
  flex: 1;
  margin-right: 14rpx;
  font-size: 26rpx;
  font-weight: 600;
  line-height: 1.45;
  color: #1f2d3d;
  word-break: break-all;
}

.record-score {
  flex-shrink: 0;
  font-size: 26rpx;
  font-weight: 700;
  color: #2563eb;
}

.record-score.excellent {
  color: #15803d;
}

.record-score.good {
  color: #0f766e;
}

.record-score.danger {
  color: #b91c1c;
}

.record-amount {
  flex-shrink: 0;
  font-size: 26rpx;
  font-weight: 700;
  color: #0f766e;
}

.record-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #7b8794;
}

.record-meta text {
  margin-right: 16rpx;
  margin-bottom: 4rpx;
}

.record-detail {
  margin-top: 10rpx;
  font-size: 23rpx;
  line-height: 1.55;
  color: #4b5563;
  word-break: break-all;
}

.record-detail.danger,
.record-meta text.danger {
  color: #b91c1c;
}

.record-meta text.muted {
  color: #9ca3af;
}

.attendance-tag,
.aid-status {
  display: inline-block;
  flex-shrink: 0;
  padding: 4rpx 14rpx;
  border-radius: 8rpx;
  font-size: 22rpx;
  line-height: 1.4;
  color: #475569;
  background: #e2e8f0;
}

.attendance-tag.warning,
.aid-status.warning {
  color: #b45309;
  background: #fef3c7;
}

.attendance-tag.danger,
.aid-status.danger {
  color: #b91c1c;
  background: #fee2e2;
}

.attendance-tag.success {
  color: #15803d;
  background: #dcfce7;
}

.aid-status.success {
  color: #15803d;
  background: #dcfce7;
}

.archive-state {
  padding: 56rpx 0;
  text-align: center;
  font-size: 25rpx;
  color: #94a3b8;
}

.archive-state-error {
  color: #b45309;
}

.timeline-item {
  position: relative;
  padding: 0 0 24rpx 30rpx;
}

.timeline-line {
  position: absolute;
  left: 7rpx;
  top: 10rpx;
  bottom: 0;
  width: 2rpx;
  background: #e2e8f0;
}

.timeline-dot {
  position: absolute;
  left: 0;
  top: 10rpx;
  width: 16rpx;
  height: 16rpx;
  border-radius: 50%;
  background: #2979ff;
  box-shadow: 0 0 0 4rpx #e8f0ff;
}

.timeline-body {
  background: #f8fafc;
  border-radius: 12rpx;
  padding: 18rpx 20rpx;
}

.timeline-time {
  flex-shrink: 0;
  max-width: 220rpx;
  font-size: 21rpx;
  color: #94a3b8;
  text-align: right;
  word-break: break-all;
}
</style>
