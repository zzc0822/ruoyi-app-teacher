<template>
  <view class="page-container">
    <view class="form-section">
      <view class="section-title">点名范围</view>
      <view class="scope-tabs">
        <view
          v-for="tab in scopeTabs"
          :key="tab.value"
          class="scope-tab"
          :class="{ active: form.dormScopeType === tab.value }"
          @click="switchScope(tab.value)"
        >{{ tab.label }}</view>
      </view>

      <view v-if="form.dormScopeType === 'all'" class="scope-tip">
        覆盖你当前管辖的全部宿舍，后端按带班学生范围自动圈定房间
      </view>

      <view v-if="form.dormScopeType === 'class'">
        <view class="field-label">班级（可多选）</view>
        <view class="chip-wrap">
          <view
            v-for="item in scopeOptions.classes"
            :key="item.bjdm"
            class="chip"
            :class="{ active: form.dormClasses.includes(item.bjdm) }"
            @click="toggleClass(item.bjdm)"
          >{{ item.label }} · {{ item.occupied || 0 }}人</view>
        </view>
      </view>

      <view v-if="form.dormScopeType === 'building'">
        <view class="field-label">楼栋（可多选）</view>
        <view class="chip-wrap">
          <view
            v-for="item in scopeOptions.buildings"
            :key="item.buildingId"
            class="chip"
            :class="{ active: form.dormBuildings.includes(item.buildingId) }"
            @click="toggleBuilding(item.buildingId)"
          >{{ item.label }} · {{ item.occupied || 0 }}人</view>
        </view>
      </view>

      <view v-if="form.dormScopeType === 'room'">
        <view class="field-label">楼栋</view>
        <scroll-view scroll-x class="chip-scroll">
          <view class="chips">
            <view
              v-for="item in buildingOptions"
              :key="item.buildingId"
              class="chip"
              :class="{ active: String(buildingId) === String(item.buildingId) }"
              @click="pickBuilding(item)"
            >{{ item.label }}</view>
          </view>
        </scroll-view>

        <view v-if="buildingId">
          <view class="field-label">楼层</view>
          <scroll-view scroll-x class="chip-scroll">
            <view class="chips">
              <view
                v-for="item in floorOptions"
                :key="item.floorId"
                class="chip"
                :class="{ active: String(floorId) === String(item.floorId) }"
                @click="pickFloor(item)"
              >{{ item.label }}</view>
            </view>
          </scroll-view>
        </view>

        <view v-if="floorId">
          <view class="field-label">选择宿舍</view>
          <view class="room-grid">
            <view
              v-for="room in roomOptions"
              :key="room.roomId"
              class="room-item"
              :class="{ active: isRoomSelected(room.roomId) }"
              @click="toggleRoom(room)"
            >
              <text class="room-name">{{ room.label }}</text>
              <text class="room-state">{{ isRoomSelected(room.roomId) ? '已选' : '选择' }}</text>
            </view>
          </view>
        </view>
      </view>

      <view class="selected-box" v-if="form.dormScopeType === 'room' && selectedRooms.length">
        <view class="selected-head">
          <text>已选 {{ selectedRooms.length }} 间</text>
          <text class="clear-link" @click="clearRooms">清空</text>
        </view>
        <view class="selected-list">
          <text class="selected-tag" v-for="room in selectedRooms" :key="room.roomId" @click="toggleRoom(room)">
            {{ room.label }} ×
          </text>
        </view>
      </view>

      <view class="scope-summary" v-if="scopeSummaryText">{{ scopeSummaryText }}</view>
    </view>

    <view class="form-section">
      <view class="section-title">确认方式</view>
      <view class="mode-grid">
        <view class="mode-item" :class="{ active: form.signType === 'code' }" @click="form.signType = 'code'">
          <uni-icons type="compose" size="25" color="#4d68d8"></uni-icons>
          <text>签到码</text>
        </view>
        <view class="mode-item" :class="{ active: form.signType === 'qr' }" @click="form.signType = 'qr'">
          <uni-icons type="scan" size="25" color="#248a68"></uni-icons>
          <text>二维码</text>
        </view>
        <view class="mode-item" :class="{ active: form.signType === 'location' }" @click="form.signType = 'location'">
          <uni-icons type="location" size="25" color="#b56a20"></uni-icons>
          <text>楼栋定位</text>
        </view>
        <view class="mode-item" :class="{ active: form.signType === 'gesture' }" @click="pickSignType('gesture')">
          <uni-icons type="settings" size="25" color="#b04646"></uni-icons>
          <text>图形签到</text>
        </view>
        <view class="mode-item" :class="{ active: form.signType === 'photo' }" @click="pickSignType('photo')">
          <uni-icons type="camera" size="25" color="#3f7d5f"></uni-icons>
          <text>拍照签到</text>
        </view>
      </view>
      <view class="mode-note">
        {{ modeNote }}
      </view>
      <view class="form-item" v-if="form.signType === 'code'">
        <text class="field-label">4 位签到码</text>
        <view class="code-row">
          <input class="code-input" type="number" maxlength="4" v-model="form.signCode" />
          <view class="refresh-btn" @click="refreshCode">
            <uni-icons type="refresh" size="18" color="#4d68d8"></uni-icons>
          </view>
        </view>
      </view>
    </view>

    <view class="form-section">
      <view class="section-title">确认时限</view>
      <view class="duration-row">
        <view
          v-for="minute in [5, 10, 15, 20, 30, 60]"
          :key="minute"
          class="duration-item"
          :class="{ active: form.duration === minute }"
          @click="form.duration = minute"
        >
          {{ minute }} 分钟
        </view>
      </view>
      <view class="form-item">
        <text class="field-label">任务名称</text>
        <input class="text-input" v-model="form.sessionName" placeholder="如：10月24日晚寝确认" />
      </view>
    </view>

    <view class="bottom-bar">
      <button class="submit-btn" :loading="submitting" @click="submit">
        发起学生手机确认
      </button>
    </view>
  </view>
</template>

<script>
import {
  addSignSession,
  getSignDormScopeOptions,
  listSignDormFloors,
  listSignDormRooms,
  previewSignDormScope
} from '@/api/work/sign'

function pad(value) {
  return String(value).padStart(2, '0')
}

function formatDateTime(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
    ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
}

export default {
  data() {
    return {
      scopeTabs: [
        { value: 'all', label: '全部' },
        { value: 'class', label: '按班级' },
        { value: 'building', label: '按楼栋' },
        { value: 'room', label: '按宿舍' }
      ],
      scopeOptions: { classes: [], buildings: [] },
      buildingId: '',
      buildingName: '',
      floorId: '',
      buildingOptions: [],
      floorOptions: [],
      roomOptions: [],
      selectedRooms: [],
      scopePreview: null,
      scopePreviewError: '',
      previewTimer: null,
      form: {
        scene: 'dorm',
        sessionName: '',
        signType: 'code',
        signCode: '',
        duration: 15,
        dormScopeType: 'all',
        dormClasses: [],
        dormBuildings: []
      },
      submitting: false
    }
  },
  computed: {
    selectedRoomIds() {
      return this.selectedRooms.map(room => room.roomId)
    },
    scopeSummaryText() {
      if (this.scopePreviewError) return this.scopePreviewError
      if (!this.scopePreview) return ''
      return '预计 ' + this.scopePreview.roomCount + ' 间宿舍、' +
        this.scopePreview.studentCount + ' 名在住学生'
    },
    modeNote() {
      if (this.form.signType === 'location') {
        return '学生确认时按本人所在楼栋的夜间考勤中心校验定位。'
      }
      if (this.form.signType === 'gesture') {
        return '系统随机下发一个手势，学生现场比出手势并拍照后确认本人在寝。'
      }
      if (this.form.signType === 'photo') {
        return '学生现场拍照上传后确认本人在寝。'
      }
      if (this.form.signType === 'qr') {
        return '教师展示二维码，学生扫码后只确认本人；二维码仅本任务有效。'
      }
      return '教师口头告知签到码，学生输入后确认本人。'
    }
  },
  onLoad() {
    this.refreshCode()
    this.form.sessionName = '晚寝确认 ' + formatDateTime(new Date()).substring(0, 10)
    this.loadScopeOptions()
  },
  onUnload() {
    this.clearPreviewTimer()
  },
  methods: {
    async loadScopeOptions() {
      try {
        const res = await getSignDormScopeOptions()
        this.scopeOptions = res.data || { classes: [], buildings: [] }
        this.buildingOptions = this.scopeOptions.buildings || []
        if (this.buildingOptions.length) {
          this.pickBuilding(this.buildingOptions[0])
        }
      } catch (e) {}
    },
    switchScope(scopeType) {
      if (this.form.dormScopeType === scopeType) return
      this.form.dormScopeType = scopeType
      this.scopePreview = null
      this.scopePreviewError = ''
      if (scopeType === 'room' && this.buildingOptions.length && !this.buildingId) {
        this.pickBuilding(this.buildingOptions[0])
      }
      this.refreshPreview()
    },
    toggleClass(bjdm) {
      const index = this.form.dormClasses.indexOf(bjdm)
      if (index >= 0) this.form.dormClasses.splice(index, 1)
      else this.form.dormClasses.push(bjdm)
      this.refreshPreview()
    },
    toggleBuilding(buildingId) {
      const index = this.form.dormBuildings.indexOf(buildingId)
      if (index >= 0) this.form.dormBuildings.splice(index, 1)
      else this.form.dormBuildings.push(buildingId)
      this.refreshPreview()
    },
    pickSignType(signType) {
      this.form.signType = signType
      this.refreshPreview()
    },
    pickBuilding(building) {
      const nextId = String(building.buildingId)
      if (this.buildingId === nextId) return
      this.buildingId = nextId
      this.buildingName = building.label || building.buildingName || ''
      this.floorId = ''
      this.floorOptions = []
      this.roomOptions = []
      listSignDormFloors(building.buildingId).then(res => {
        this.floorOptions = res.data || []
        if (this.floorOptions.length) this.pickFloor(this.floorOptions[0])
      }).catch(() => {})
    },
    pickFloor(floor) {
      this.floorId = String(floor.floorId)
      this.roomOptions = []
      listSignDormRooms(this.buildingId, floor.floorId).then(res => {
        this.roomOptions = res.data || []
      }).catch(() => {})
    },
    isRoomSelected(roomId) {
      return this.selectedRooms.some(room => String(room.roomId) === String(roomId))
    },
    toggleRoom(room) {
      const index = this.selectedRooms.findIndex(item => String(item.roomId) === String(room.roomId))
      if (index >= 0) {
        this.selectedRooms.splice(index, 1)
      } else {
        this.selectedRooms.push({
          roomId: room.roomId,
          label: (room.label || room.roomNo || room.roomId) +
            (this.buildingName ? '·' + this.buildingName : '')
        })
      }
      this.refreshPreview()
    },
    clearRooms() {
      this.selectedRooms = []
      this.refreshPreview()
    },
    refreshCode() {
      this.form.signCode = String(Math.floor(1000 + Math.random() * 9000))
    },
    scopePayload() {
      return {
        dormScopeType: this.form.dormScopeType,
        dormClasses: this.form.dormClasses.join(','),
        dormBuildings: this.form.dormBuildings.join(','),
        dormRooms: this.selectedRoomIds.join(','),
        startTime: formatDateTime(new Date())
      }
    },
    refreshPreview() {
      this.clearPreviewTimer()
      this.scopePreviewError = ''
      if (this.form.dormScopeType === 'class' && !this.form.dormClasses.length) {
        this.scopePreview = null
        return
      }
      if (this.form.dormScopeType === 'building' && !this.form.dormBuildings.length) {
        this.scopePreview = null
        return
      }
      if (this.form.dormScopeType === 'room' && !this.selectedRoomIds.length) {
        this.scopePreview = null
        return
      }
      this.previewTimer = setTimeout(async () => {
        try {
          const res = await previewSignDormScope(this.scopePayload())
          this.scopePreview = res.data || null
        } catch (e) {
          this.scopePreview = null
          this.scopePreviewError = (e && e.message) || '范围解析失败'
        }
      }, 300)
    },
    clearPreviewTimer() {
      if (this.previewTimer) {
        clearTimeout(this.previewTimer)
        this.previewTimer = null
      }
    },
    submit() {
      if (this.submitting) return
      if (this.form.dormScopeType === 'class' && !this.form.dormClasses.length) {
        uni.showToast({ title: '请选择要晚寝点名的班级', icon: 'none' })
        return
      }
      if (this.form.dormScopeType === 'building' && !this.form.dormBuildings.length) {
        uni.showToast({ title: '请选择要晚寝点名的楼栋', icon: 'none' })
        return
      }
      if (this.form.dormScopeType === 'room' && !this.selectedRooms.length) {
        uni.showToast({ title: '请选择晚寝确认宿舍', icon: 'none' })
        return
      }
      if (this.form.signType === 'code' && !/^\d{4}$/.test(this.form.signCode)) {
        uni.showToast({ title: '请输入 4 位签到码', icon: 'none' })
        return
      }
      const now = new Date()
      const end = new Date(now.getTime() + this.form.duration * 60000)
      this.submitting = true
      addSignSession({
        scene: 'dorm',
        sessionName: this.form.sessionName,
        signType: this.form.signType,
        signCode: this.form.signType === 'code' ? this.form.signCode : null,
        duration: this.form.duration,
        startTime: formatDateTime(now),
        endTime: formatDateTime(end),
        dormScopeType: this.form.dormScopeType,
        dormClasses: this.form.dormClasses.join(','),
        dormBuildings: this.form.dormBuildings.join(','),
        dormRooms: this.selectedRoomIds.join(','),
        classRoom: this.form.dormScopeType === 'all'
          ? '全部管辖宿舍'
          : this.form.dormScopeType === 'class'
            ? '按班级'
            : this.form.dormScopeType === 'building' ? '按楼栋' : '按宿舍'
      }).then(res => {
        uni.showToast({ title: '晚寝确认已发起', icon: 'success' })
        const sessionId = res.sessionId || (typeof res.data === 'number' ? res.data : null)
        setTimeout(() => {
          if (sessionId) {
            uni.redirectTo({ url: '/pages/sub-work/sign/detail?sessionId=' + sessionId })
          } else {
            uni.redirectTo({ url: '/pages/sub-work/sign/index' })
          }
        }, 600)
      }).catch(() => {}).finally(() => {
        this.submitting = false
      })
    }
  }
}
</script>

<style scoped>
.page-container {
  min-height: 100vh;
  background: #f4f6fa;
  padding: 12px 12px 90px;
  box-sizing: border-box;
}
.form-section {
  background: #ffffff;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 12px;
}
.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #253047;
  padding-left: 9px;
  border-left: 3px solid #4d68d8;
  margin-bottom: 16px;
}
.field-label {
  display: block;
  font-size: 13px;
  color: #667085;
  margin: 12px 0 8px;
}
.scope-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.scope-tab {
  text-align: center;
  padding: 9px 4px;
  border-radius: 8px;
  background: #f3f5f9;
  color: #5f6b7a;
  font-size: 13px;
}
.scope-tab.active {
  background: #4d68d8;
  color: #ffffff;
  font-weight: 600;
}
.scope-tip {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f7f9fd;
  color: #7a8494;
  font-size: 12px;
  line-height: 1.6;
}
.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.scope-summary {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f0f6ff;
  color: #415bc5;
  font-size: 12px;
  line-height: 1.6;
}
.chip-scroll {
  width: 100%;
  white-space: nowrap;
}
.chips {
  display: inline-flex;
  gap: 8px;
  padding-bottom: 4px;
}
.chip {
  padding: 8px 14px;
  border-radius: 8px;
  background: #f3f5f9;
  color: #5f6b7a;
  font-size: 13px;
}
.chip.active {
  background: #e8edff;
  color: #415bc5;
  font-weight: 600;
}
.room-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.room-item {
  border: 1px solid #e6eaf1;
  border-radius: 8px;
  padding: 11px 8px;
  text-align: center;
  background: #fafbfc;
}
.room-item.active {
  border-color: #4d68d8;
  background: #eef1ff;
}
.room-name {
  display: block;
  font-size: 13px;
  color: #2f3a4d;
}
.room-state {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  color: #8d98a8;
}
.room-item.active .room-state {
  color: #415bc5;
}
.selected-box {
  margin-top: 14px;
  padding: 12px;
  border-radius: 8px;
  background: #f7f9fd;
}
.selected-head {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: #445066;
}
.clear-link {
  color: #c14f4f;
}
.selected-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.selected-tag {
  padding: 5px 9px;
  border-radius: 6px;
  background: #e8edff;
  color: #415bc5;
  font-size: 12px;
}
.mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}
.mode-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 14px 6px;
  border: 1px solid #e6eaf1;
  border-radius: 9px;
  font-size: 12px;
  color: #5c6879;
}
.mode-item.active {
  border-color: #4d68d8;
  background: #f5f7ff;
  color: #334db8;
}
.mode-note {
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f7f9fd;
  color: #7a8494;
  font-size: 12px;
  line-height: 1.6;
}
.form-item {
  margin-top: 14px;
}
.code-row {
  display: flex;
  gap: 10px;
  align-items: center;
}
.code-input,
.text-input {
  height: 42px;
  border: 1px solid #e3e8f0;
  border-radius: 8px;
  background: #fafbfc;
  padding: 0 12px;
  font-size: 15px;
  box-sizing: border-box;
}
.code-input {
  flex: 1;
  font-size: 22px;
  letter-spacing: 8px;
  text-align: center;
}
.text-input {
  width: 100%;
}
.refresh-btn {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #edf1ff;
  border-radius: 8px;
}
.duration-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.duration-item {
  text-align: center;
  padding: 10px 4px;
  border-radius: 8px;
  background: #f3f5f9;
  color: #667085;
  font-size: 13px;
}
.duration-item.active {
  background: #4d68d8;
  color: #ffffff;
}
.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
  background: #ffffff;
  box-shadow: 0 -2px 10px rgba(37, 48, 71, 0.08);
}
.submit-btn {
  height: 46px;
  line-height: 46px;
  border: none;
  border-radius: 10px;
  background: #4d68d8;
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
}
.submit-btn::after {
  border: none;
}
</style>
