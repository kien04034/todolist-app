import { useEffect, useMemo, useRef, useState } from 'react'
import Sortable from 'sortablejs'
import {
  AlignJustify, ArrowDownUp, Check, CheckCheck, ChevronDown, CircleHelp,
  Cloud, CloudOff, Grip, ListTodo, Plus, Settings2, Sparkles, Trash2,
  X, Circle, CircleCheck,
} from 'lucide-react'
import { pubsub } from './pubsub'
import { todoStore } from './todoStore'

const dateText = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' })

function App() {
  const [snapshot, setSnapshot] = useState(todoStore.getSnapshot())
  const [filter, setFilter] = useState('all')
  const [draft, setDraft] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [apiDraft, setApiDraft] = useState(snapshot.apiUrl)
  const [toast, setToast] = useState('')
  const listRef = useRef(null)

  useEffect(() => {
    const unsubscribe = pubsub.subscribe('todos:change', (next) => {
      setSnapshot(next)
      if (next.apiUrl) setApiDraft(next.apiUrl)
      if (next.message) {
        setToast(next.message)
        window.clearTimeout(window.__todoToast)
        window.__todoToast = window.setTimeout(() => setToast(''), 3400)
      }
    })
    todoStore.init()
    return unsubscribe
  }, [])

  const all = snapshot.items
  const completedCount = all.filter((item) => item.completed).length
  const activeCount = all.length - completedCount
  const visible = useMemo(() => all.filter((item) => filter === 'active' ? !item.completed : filter === 'completed' ? item.completed : true), [all, filter])

  useEffect(() => {
    if (!listRef.current || filter !== 'all') return
    const sortable = Sortable.create(listRef.current, {
      animation: 180,
      handle: '.drag-handle',
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      onEnd: ({ oldIndex, newIndex }) => {
        if (oldIndex == null || newIndex == null || oldIndex === newIndex) return
        const next = [...visible]
        const [moved] = next.splice(oldIndex, 1)
        next.splice(newIndex, 0, moved)
        todoStore.reorder(next.map((item) => item.id))
      },
    })
    return () => sortable.destroy()
  }, [filter, visible])

  async function submit(event) {
    event.preventDefault()
    if (!draft.trim()) return
    await todoStore.add(draft)
    setDraft('')
  }

  async function saveApi(event) {
    event.preventDefault()
    try { await todoStore.connect(apiDraft) }
    catch (error) {
      setToast(error.message || 'Không thể kết nối MockAPI.')
      window.clearTimeout(window.__todoToast)
      window.__todoToast = window.setTimeout(() => setToast(''), 3400)
    }
  }

  return <main className="min-h-screen bg-[#f5f7f4] text-[#202b27]">
    <div className="app-shell mx-auto flex min-h-screen max-w-[1440px]">
      <aside className="sidebar hidden w-[252px] shrink-0 flex-col border-r border-[#e8ece7] bg-[#fbfcfa] px-6 py-7 md:flex">
        <div className="flex items-center gap-3 px-1">
          <div className="brand-mark flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#214e3d] text-white"><CheckCheck size={21} strokeWidth={2.5} /></div>
          <div><div className="font-display text-[17px] font-extrabold tracking-[-.04em]">to-do<span className="text-[#5c9b75]">flow</span></div><div className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#98a49e]">make space to think</div></div>
        </div>

        <div className="mt-11"><p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#a1aaa4]">Danh sách</p>
          <nav className="space-y-1" aria-label="Lọc công việc">
            <FilterButton active={filter === 'all'} icon={<AlignJustify size={17} />} title="Tất cả công việc" count={all.length} onClick={() => setFilter('all')} />
            <FilterButton active={filter === 'active'} icon={<Circle size={17} />} title="Chưa hoàn thành" count={activeCount} onClick={() => setFilter('active')} />
            <FilterButton active={filter === 'completed'} icon={<CircleCheck size={17} />} title="Đã hoàn thành" count={completedCount} onClick={() => setFilter('completed')} />
          </nav>
        </div>

        <div className="mt-auto rounded-[18px] bg-[#eff5ee] p-4">
          <div className="flex items-center gap-2 text-[#527d62]"><Sparkles size={15} /><span className="text-[11px] font-bold">Một việc mỗi lần</span></div>
          <p className="mt-2 text-[12px] leading-[1.65] text-[#74837a]">Mọi hành trình dài đều bắt đầu từ một việc nhỏ.</p>
          <div className="mt-4 h-[5px] overflow-hidden rounded-full bg-[#dce7dc]"><div className="h-full rounded-full bg-[#679476] transition-all" style={{ width: `${all.length ? completedCount / all.length * 100 : 0}%` }} /></div>
          <div className="mt-2 flex justify-between text-[10px] font-semibold text-[#8a9a8d]"><span>Tiến độ hôm nay</span><span>{all.length ? Math.round(completedCount / all.length * 100) : 0}%</span></div>
        </div>
      </aside>

      <section className="content-area relative mx-auto w-full max-w-[940px] px-5 pb-12 pt-6 sm:px-9 sm:pt-9 lg:px-[72px]">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2 md:hidden"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#214e3d] text-white"><CheckCheck size={19} /></div><span className="font-display font-extrabold tracking-tight">to-do<span className="text-[#5c9b75]">flow</span></span></div>
          <div className="hidden text-[11px] font-semibold capitalize tracking-wide text-[#9ba69f] md:block">{dateText.format(new Date())}</div>
          <button onClick={() => { setSettingsOpen(!settingsOpen); setApiDraft(snapshot.apiUrl) }} className="flex items-center gap-2 rounded-full border border-[#e7ebe6] bg-white/80 px-3.5 py-2 text-[11px] font-bold text-[#69776f] shadow-sm transition hover:border-[#cad8cd] hover:text-[#214e3d]" aria-expanded={settingsOpen}>
            {snapshot.mode === 'mockapi' ? <Cloud size={14} className="text-[#4d9069]" /> : <CloudOff size={14} />}
            <span>{snapshot.mode === 'mockapi' ? 'MockAPI đã kết nối' : 'Lưu trên thiết bị'}</span><ChevronDown size={13} className={`transition ${settingsOpen ? 'rotate-180' : ''}`} />
          </button>
        </header>

        {settingsOpen && <div className="api-panel absolute right-5 top-[76px] z-20 w-[min(390px,calc(100vw-40px))] rounded-2xl border border-[#e5eae4] bg-white p-5 shadow-[0_18px_50px_rgba(30,52,41,.15)] sm:right-9">
          <div className="flex items-start justify-between"><div><div className="flex items-center gap-2 font-display text-sm font-extrabold"><Settings2 size={16} className="text-[#548466]" /> Kết nối MockAPI</div><p className="mt-1.5 max-w-[290px] text-[11px] leading-relaxed text-[#829087]">Dán URL resource của bạn, ví dụ <span className="font-semibold text-[#607167]">https://…mockapi.io/api/v1/tasks</span></p></div><button onClick={() => setSettingsOpen(false)} className="rounded-md p-1 text-[#9aa59e] hover:bg-[#f3f6f2]" aria-label="Đóng"><X size={16} /></button></div>
          <form onSubmit={saveApi} className="mt-4 space-y-2.5"><input value={apiDraft} onChange={(e) => setApiDraft(e.target.value)} placeholder="https://••••.mockapi.io/api/v1/tasks" className="w-full rounded-xl border border-[#e3e9e3] bg-[#fbfcfa] px-3 py-2.5 text-[12px] outline-none transition placeholder:text-[#b5beb8] focus:border-[#75a587] focus:bg-white" aria-label="URL resource MockAPI" />
            <div className="flex items-center gap-2"><button disabled={snapshot.busy || !apiDraft.trim()} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#214e3d] px-3 py-2.5 text-[11px] font-bold text-white transition hover:bg-[#173e30] disabled:cursor-wait disabled:opacity-50">{snapshot.busy ? <span className="loader" /> : <Cloud size={14} />} Kết nối & đồng bộ</button>{snapshot.mode === 'mockapi' && <button type="button" onClick={() => todoStore.disconnect()} className="rounded-xl border border-[#e5eae4] px-3 py-2.5 text-[11px] font-bold text-[#77857b] hover:bg-[#f8faf7]">Ngắt kết nối</button>}</div>
          </form>
          <div className="mt-3 flex gap-2 rounded-xl bg-[#f6f8f5] p-3 text-[10px] leading-relaxed text-[#8a968e]"><CircleHelp size={14} className="mt-0.5 shrink-0 text-[#7e9d85]" /><span>Tạo resource <b>tasks</b> trong MockAPI trước. Ứng dụng dùng các trường <b>title</b>, <b>completed</b> và <b>position</b>.</span></div>
        </div>}

        <div className="mt-12 sm:mt-[66px]">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-[#75937d]"><span className="h-[6px] w-[6px] rounded-full bg-[#68a27a]" /> Không gian của bạn</div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-[34px] font-extrabold leading-tight tracking-[-.055em] text-[#20352b] sm:text-[42px]">Hôm nay của bạn<span className="text-[#78a786]">.</span></h1><p className="mt-2 text-[13px] text-[#89968d]">Tập trung vào điều quan trọng nhất.</p></div><div className="mb-1 flex items-center gap-2 rounded-full bg-[#edf4ed] px-3 py-1.5 text-[11px] font-bold text-[#5e8167]"><Check size={13} /> {completedCount} / {all.length} xong</div></div>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-2 rounded-[14px] bg-[#eaf0e9] p-1 sm:hidden" aria-label="Lọc công việc">
          {[['all','Tất cả',all.length],['active','Cần làm',activeCount],['completed','Đã xong',completedCount]].map(([key,label,count]) => <button key={key} onClick={() => setFilter(key)} className={`rounded-[10px] px-2 py-2 text-[10px] font-bold transition ${filter === key ? 'bg-white text-[#335f47] shadow-sm' : 'text-[#829087]'}`}>{label}<span className="ml-1 opacity-70">{count}</span></button>)}
        </div>

        <form onSubmit={submit} className="add-box mt-7 flex items-center gap-3 rounded-[17px] border border-[#e4eae3] bg-white p-2 pl-4 shadow-[0_4px_18px_rgba(32,53,43,.035)] transition focus-within:border-[#96b69c] focus-within:shadow-[0_6px_22px_rgba(40,83,57,.09)]">
          <Plus size={19} className="shrink-0 text-[#79a486]" /><input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Thêm việc bạn muốn hoàn thành…" className="min-w-0 flex-1 bg-transparent py-2 text-[13px] outline-none placeholder:text-[#aab4ad]" aria-label="Tên việc cần làm" /><button disabled={!draft.trim()} className="flex h-9 shrink-0 items-center gap-2 rounded-xl bg-[#214e3d] px-3.5 text-[11px] font-bold text-white transition hover:bg-[#173e30] disabled:cursor-not-allowed disabled:opacity-35 sm:px-4"><Plus size={15} /><span className="hidden sm:inline">Thêm việc</span><span className="sm:hidden">Thêm</span></button>
        </form>

        <div className="mb-3 mt-8 flex items-center justify-between"><div className="flex items-center gap-2"><h2 className="font-display text-[15px] font-extrabold tracking-[-.02em] text-[#31453a]">{filter === 'active' ? 'Cần hoàn thành' : filter === 'completed' ? 'Đã hoàn thành' : 'Danh sách công việc'}</h2><span className="rounded-md bg-[#edf1ec] px-1.5 py-0.5 text-[10px] font-bold text-[#87948b]">{visible.length}</span></div>{filter === 'all' && visible.length > 1 && <div className="flex items-center gap-1 text-[10px] text-[#a1aaa4]"><Grip size={13} /> Kéo để sắp xếp</div>}</div>

        {visible.length ? <div ref={listRef} className="task-list space-y-2" role="list" aria-label="Danh sách việc cần làm">
          {visible.map((item) => <TaskRow key={item.id} item={item} draggable={filter === 'all'} onToggle={() => todoStore.toggle(item.id)} onDelete={() => todoStore.remove(item.id)} />)}
        </div> : <div className="empty-state flex flex-col items-center rounded-[18px] border border-dashed border-[#d9e2d9] bg-white/55 px-6 py-12 text-center"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf4ed] text-[#6c9a78]"><ListTodo size={21} /></div><p className="mt-4 font-display text-sm font-extrabold text-[#52665a]">{filter === 'all' ? 'Chưa có việc nào' : filter === 'active' ? 'Bạn đã hoàn thành tất cả!' : 'Chưa có việc hoàn thành'}</p><p className="mt-1 max-w-[250px] text-[11px] leading-relaxed text-[#94a098]">{filter === 'all' ? 'Thêm việc đầu tiên để bắt đầu một ngày thật nhẹ nhàng.' : 'Các công việc của bạn sẽ xuất hiện ở đây.'}</p></div>}

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#e7ece6] pt-4 text-[10px] text-[#a0aaa3]"><span className="flex items-center gap-1.5">{snapshot.mode === 'mockapi' ? <><Cloud size={12} className="text-[#72a17d]" /> Dữ liệu đồng bộ với MockAPI</> : <><CloudOff size={12} /> Dữ liệu được lưu trên thiết bị này</>}</span><span>{activeCount ? `Còn ${activeCount} việc cần làm` : 'Bạn đã hoàn thành mọi việc 🎉'}</span></footer>
      </section>
    </div>
    {toast && <div role="status" className="toast fixed bottom-5 left-1/2 z-30 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2 rounded-xl bg-[#263c30] px-4 py-3 text-[11px] font-semibold text-white shadow-xl"><Check size={15} className="shrink-0 text-[#9ed0a8]" />{toast}</div>}
  </main>
}

function FilterButton({ active, icon, title, count, onClick }) {
  return <button onClick={onClick} className={`flex w-full items-center justify-between rounded-xl px-3 py-[11px] text-left transition ${active ? 'bg-[#edf4ed] text-[#2c6041]' : 'text-[#7e8982] hover:bg-[#f4f7f3] hover:text-[#425c4c]'}`}><span className="flex items-center gap-3">{icon}<span className="text-[12px] font-semibold">{title}</span></span><span className={`text-[10px] font-bold ${active ? 'text-[#6a9274]' : 'text-[#a6afa8]'}`}>{count}</span></button>
}

function TaskRow({ item, draggable, onToggle, onDelete }) {
  return <article className={`task-row group flex min-h-[62px] items-center gap-3 rounded-[15px] border border-[#e8ece7] bg-white px-3 py-3 transition hover:border-[#d6e1d6] hover:shadow-[0_4px_16px_rgba(35,57,43,.045)] ${item.completed ? 'is-complete' : ''}`} role="listitem">
    <button onClick={onToggle} className={`flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border transition ${item.completed ? 'border-[#6d9e79] bg-[#6d9e79] text-white' : 'border-[#cbd5cd] text-transparent hover:border-[#78a384] hover:text-[#78a384]'}`} aria-label={item.completed ? `Mark ${item.title} as not complete` : `Mark ${item.title} as complete`}>{item.completed ? <Check size={13} strokeWidth={3} /> : <Check size={12} />}</button>
    <span className={`min-w-0 flex-1 text-[12px] font-medium leading-relaxed ${item.completed ? 'text-[#a1aaa4] line-through decoration-[#b8c2ba] decoration-[1.5px]' : 'text-[#43564a]'}`}>{item.title}</span>
    {item.completed && <span className="hidden rounded-md bg-[#f0f6ef] px-2 py-1 text-[9px] font-bold text-[#79a083] sm:inline">Hoàn thành</span>}
    <button onClick={onDelete} className="rounded-lg p-2 text-[#b5beb8] opacity-100 transition hover:bg-[#fff1ef] hover:text-[#c67568] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100" aria-label={`Xóa ${item.title}`}><Trash2 size={15} /></button>
    {draggable && <button className="drag-handle cursor-grab rounded-lg p-1.5 text-[#b5beb8] transition hover:bg-[#f4f6f3] hover:text-[#77877c] active:cursor-grabbing" aria-label="Kéo để đổi thứ tự"><Grip size={16} /></button>}
  </article>
}

export default App
