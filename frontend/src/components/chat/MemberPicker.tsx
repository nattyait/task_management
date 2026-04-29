import { useState, useMemo } from 'react'
import type { User } from '../../types'

interface Props {
  users: User[]
  selectedIds: Set<number>
  onToggle: (id: number) => void
}

type DrillLevel = 'dept' | 'div' | 'people'

function normalize(s: string) {
  return s.toLowerCase().replace(/\s+/g, '')
}

function UserRow({ user, selected, onToggle }: { user: User; selected: boolean; onToggle: (id: number) => void }) {
  return (
    <button
      onClick={() => onToggle(user.id)}
      className={`w-full flex items-center gap-3 px-4 py-3 transition-colors ${
        selected ? 'bg-blue-50' : 'hover:bg-gray-50'
      }`}
    >
      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
        selected ? 'bg-blue-600 text-white' : 'bg-gradient-to-br from-sky-400 to-blue-600 text-white'
      }`}>
        {user.name.charAt(0)}
      </div>
      <div className="flex-1 text-left min-w-0">
        <p className="text-sm font-medium text-gray-800 truncate">{user.name}</p>
        <p className="text-xs text-gray-400 truncate">{user.position}</p>
      </div>
      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
        selected ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
      }`}>
        {selected && (
          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
    </button>
  )
}

export default function MemberPicker({ users, selectedIds, onToggle }: Props) {
  const [search, setSearch]         = useState('')
  const [activeDept, setActiveDept] = useState<string | null>(null)
  const [activeDiv,  setActiveDiv]  = useState<string | null>(null)

  // Build org tree
  const depts = useMemo(() => {
    const map = new Map<string, { divisions: Map<string, User[]>; direct: User[] }>()
    for (const u of users) {
      const dept = u.department ?? 'ไม่ระบุฝ่าย'
      if (!map.has(dept)) map.set(dept, { divisions: new Map(), direct: [] })
      const deptNode = map.get(dept)!
      if (u.division) {
        if (!deptNode.divisions.has(u.division)) deptNode.divisions.set(u.division, [])
        deptNode.divisions.get(u.division)!.push(u)
      } else {
        deptNode.direct.push(u)
      }
    }
    return map
  }, [users])

  // Search mode — flat filtered list
  if (search.trim()) {
    const q = normalize(search)
    const filtered = users.filter(u =>
      normalize(u.name).includes(q) ||
      normalize(u.position).includes(q) ||
      normalize(u.department ?? '').includes(q)
    )
    return (
      <div>
        <SearchBar value={search} onChange={setSearch} />
        {filtered.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">ไม่พบผลการค้นหา</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map(u => (
              <UserRow key={u.id} user={u} selected={selectedIds.has(u.id)} onToggle={onToggle} />
            ))}
          </div>
        )}
      </div>
    )
  }

  // Drill: people level
  if (activeDept && activeDiv) {
    const people = depts.get(activeDept)?.divisions.get(activeDiv) ?? []
    return (
      <div>
        <SearchBar value={search} onChange={setSearch} />
        <Breadcrumb
          parts={[activeDept, activeDiv]}
          onBack={() => setActiveDiv(null)}
        />
        <div className="divide-y divide-gray-50">
          {people.map(u => (
            <UserRow key={u.id} user={u} selected={selectedIds.has(u.id)} onToggle={onToggle} />
          ))}
        </div>
      </div>
    )
  }

  // Drill: division level (or direct people if no divisions)
  if (activeDept) {
    const node = depts.get(activeDept)!
    const divs  = Array.from(node.divisions.entries())  // [divName, users[]]
    const directs = node.direct
    return (
      <div>
        <SearchBar value={search} onChange={setSearch} />
        <Breadcrumb parts={[activeDept]} onBack={() => setActiveDept(null)} />
        <div className="divide-y divide-gray-50">
          {divs.map(([div, members]) => {
            const selectedCount = members.filter(u => selectedIds.has(u.id)).length
            return (
              <button key={div} onClick={() => setActiveDiv(div)}
                className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 flex-shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
                  </svg>
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{div}</p>
                  <p className="text-xs text-gray-400">{members.length} คน{selectedCount > 0 ? ` · เลือก ${selectedCount}` : ''}</p>
                </div>
                <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )
          })}
          {/* Direct members (no division) */}
          {directs.map(u => (
            <UserRow key={u.id} user={u} selected={selectedIds.has(u.id)} onToggle={onToggle} />
          ))}
        </div>
      </div>
    )
  }

  // Top level: list departments
  return (
    <div>
      <SearchBar value={search} onChange={setSearch} />
      <div className="divide-y divide-gray-50">
        {Array.from(depts.entries()).map(([dept, node]) => {
          const allMembers = [...node.direct, ...Array.from(node.divisions.values()).flat()]
          const selectedCount = allMembers.filter(u => selectedIds.has(u.id)).length
          const hasDivisions = node.divisions.size > 0
          return (
            <button key={dept} onClick={() => setActiveDept(dept)}
              className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors">
              <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 flex-shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm font-semibold text-gray-800">{dept}</p>
                <p className="text-xs text-gray-400">
                  {allMembers.length} คน
                  {hasDivisions ? ` · ${node.divisions.size} แผนก` : ''}
                  {selectedCount > 0 ? ` · เลือก ${selectedCount}` : ''}
                </p>
              </div>
              <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="px-4 py-2 border-b border-gray-100">
      <div className="flex items-center gap-2 bg-gray-100 rounded-xl px-3 py-2">
        <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="ค้นหาชื่อหรือตำแหน่ง..."
          className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
        />
        {value && (
          <button onClick={() => onChange('')} className="text-gray-400">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

function Breadcrumb({ parts, onBack }: { parts: string[]; onBack: () => void }) {
  return (
    <div className="flex items-center gap-1.5 px-4 py-2 bg-blue-50 border-b border-blue-100">
      <button onClick={onBack} className="text-blue-500">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      {parts.map((p, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <svg className="w-3 h-3 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>}
          <span className={`text-xs font-medium ${i === parts.length - 1 ? 'text-blue-700' : 'text-blue-400'}`}>{p}</span>
        </span>
      ))}
    </div>
  )
}
