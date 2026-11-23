import config from '@/config'

/**
 * 上传文件由后端 /profile/** 映射直接提供，不经过 /prod-api 前缀。
 * 线上地址形如 https://host/profile/leave/2026/11/15/x.jpg。
 */
function serverOrigin() {
  const protocol = config.protocol || 'https'
  const port = config.port
  const defaultPort = (protocol === 'https' && Number(port) === 443)
    || (protocol === 'http' && Number(port) === 80)
  return protocol + '://' + config.host + (port && !defaultPort ? ':' + port : '')
}

/**
 * 库里存的是相对路径（/leave/...、/profile/upload/...），统一归一到 /profile 根路径；
 * 历史数据里混有完整 URL，遇到 http/data 前缀直接返回。
 */
export function resolveImg(path) {
  if (!path) return ''
  const url = String(path).trim()
  if (/^(https?:|data:|blob:|wxfile:|file:)/i.test(url)) return url
  const rel = url
    .replace(/^\/?prod-api(?=\/|$)/i, '')
    .replace(/^\/?profile(?=\/|$)/i, '')
    .replace(/^\/+/, '')
  return serverOrigin() + '/profile/' + rel
}

/**
 * 照片字段兼容三种存法：JSON 数组、逗号分隔串、单个路径
 */
export function parsePhotoList(raw) {
  if (!raw) return []
  let list = []
  try {
    const parsed = JSON.parse(raw)
    list = Array.isArray(parsed) ? parsed : [String(parsed)]
  } catch (e) {
    list = String(raw).split(',')
  }
  return list.filter(u => u)
}

/**
 * 多个照片字段合并成一组可显示 URL，按原值去重
 */
export function mergePhotoFields(...fields) {
  const seen = {}
  return fields
    .reduce((all, f) => all.concat(parsePhotoList(f)), [])
    .filter(u => {
      if (seen[u]) return false
      seen[u] = true
      return true
    })
    .map(resolveImg)
}
