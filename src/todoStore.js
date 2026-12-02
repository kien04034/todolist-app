import { pubsub } from './pubsub'

const STORAGE_KEY = 'todoflow.items.v1'
const API_KEY = 'todoflow.mockapi.url'
const DEMO_ITEMS = [
  { id: 'demo-1', title: 'Hoàn thiện giao diện trang chủ', completed: false },
  { id: 'demo-2', title: 'Gửi bản cập nhật cho nhóm', completed: false },
  { id: 'demo-3', title: 'Đọc 20 trang sách', completed: true },
  { id: 'demo-4', title: 'Chuẩn bị nội dung buổi họp', completed: false },
]

let items = []
let apiUrl = localStorage.getItem(API_KEY) || ''
let mode = apiUrl ? 'mockapi' : 'local'
let busy = false

const emit = (message = '') => pubsub.publish('todos:change', {
  items: [...items], mode, apiUrl, busy, message,
})
const persist = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
const normalize = (entry, index) => ({
  id: String(entry.id ?? crypto.randomUUID()),
  title: String(entry.title ?? entry.text ?? ''),
  completed: Boolean(entry.completed ?? entry.done),
  position: Number.isFinite(Number(entry.position)) ? Number(entry.position) : index,
})
const urlFor = (id) => `${apiUrl.replace(/\/$/, '')}/${encodeURIComponent(id)}`

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!response.ok) throw new Error(`MockAPI trả về lỗi ${response.status}`)
  return response.status === 204 ? null : response.json()
}

async function remoteWrite(item, method = 'PUT') {
  const { id, ...body } = item
  return request(urlFor(id), { method, body: JSON.stringify(body) })
}

export const todoStore = {
  getSnapshot() { return { items: [...items], mode, apiUrl, busy } },

  async init() {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    items = Array.isArray(saved) ? saved.map(normalize) : DEMO_ITEMS.map(normalize)
    if (apiUrl) {
      try {
        const result = await request(apiUrl)
        items = (Array.isArray(result) ? result : []).map(normalize).sort((a, b) => a.position - b.position)
        persist()
      } catch {
        mode = 'local'
        apiUrl = ''
        localStorage.removeItem(API_KEY)
        emit('Không kết nối được MockAPI. Dữ liệu đang được lưu cục bộ.')
        return
      }
    }
    emit()
  },

  async add(title) {
    const item = { id: crypto.randomUUID(), title: title.trim(), completed: false, position: items.length }
    if (!item.title) return
    items = [item, ...items].map((todo, index) => ({ ...todo, position: index }))
    persist(); emit()
    if (mode === 'mockapi') {
      try {
        const { id, ...body } = item
        const created = await request(apiUrl, { method: 'POST', body: JSON.stringify(body) })
        items = items.map((todo) => todo.id === item.id ? normalize(created, 0) : todo)
        persist(); emit()
      } catch (error) { emit(`Không thể thêm lên MockAPI: ${error.message}`) }
    }
  },

  async toggle(id) {
    const updated = items.find((todo) => todo.id === id)
    if (!updated) return
    updated.completed = !updated.completed
    items = [...items]; persist(); emit()
    if (mode === 'mockapi') {
      try { await remoteWrite(updated) }
      catch (error) { emit(`Không thể cập nhật MockAPI: ${error.message}`) }
    }
  },

  async remove(id) {
    const previous = items
    items = items.filter((todo) => todo.id !== id).map((todo, index) => ({ ...todo, position: index }))
    persist(); emit()
    if (mode === 'mockapi') {
      try { await request(urlFor(id), { method: 'DELETE' }) }
      catch (error) { items = previous; persist(); emit(`Không thể xóa trên MockAPI: ${error.message}`) }
    }
  },

  async reorder(orderedIds) {
    const byId = new Map(items.map((todo) => [todo.id, todo]))
    items = orderedIds.map((id, index) => ({ ...byId.get(id), position: index })).filter((todo) => todo.id)
    persist(); emit()
    if (mode === 'mockapi') {
      try { await Promise.all(items.map((todo) => remoteWrite(todo))) }
      catch (error) { emit(`Thứ tự đã lưu trên thiết bị nhưng chưa đồng bộ được: ${error.message}`) }
    }
  },

  async connect(url) {
    const cleanUrl = url.trim().replace(/\/$/, '')
    if (!/^https:\/\//i.test(cleanUrl)) throw new Error('Vui lòng nhập URL resource HTTPS của MockAPI.')
    busy = true; emit()
    try {
      const result = await request(cleanUrl)
      apiUrl = cleanUrl
      localStorage.setItem(API_KEY, apiUrl)
      mode = 'mockapi'
      items = (Array.isArray(result) ? result : []).map(normalize).sort((a, b) => a.position - b.position)
      if (!items.length) {
        items = (JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).map(normalize)
        for (const [index, item] of items.entries()) {
          const { id, ...body } = { ...item, position: index }
          const created = await request(apiUrl, { method: 'POST', body: JSON.stringify(body) })
          item.id = String(created.id)
        }
      }
      persist(); emit('Đã kết nối và đồng bộ với MockAPI.')
    } catch (error) {
      apiUrl = ''; mode = 'local'; localStorage.removeItem(API_KEY)
      emit()
      throw error
    } finally { busy = false; emit() }
  },

  async disconnect() {
    mode = 'local'; apiUrl = ''; localStorage.removeItem(API_KEY); persist(); emit('Đã chuyển sang lưu cục bộ.')
  },
}
