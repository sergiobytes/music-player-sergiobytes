// Estado que se guarda en el navegador (cola, historial y preferencias) y aviso de cambios a las vistas

import type { AppState, QueueItem, RecentEntry, Track, Undo } from '../types.js'

// Las claves de localStorage conservan el nombre anterior de la app (Rola): cambiarlas borraría lo ya guardado
const KEY = 'rola-state-v1'
export const RECENT_MAX = 50
export const LOADING = 'Cargando título…'

export const state: AppState = { queue: [], index: -1, shuffle: false, repeat: 'off', volume: 80, recent: [] }

// Primera visita: todavía no hay nada guardado. Deja de serlo en cuanto se guarda algo
let firstVisit = true
try {
    const raw = localStorage.getItem(KEY)
    firstVisit = raw === null
    const s = raw === null ? null : (JSON.parse(raw) as Partial<AppState> | null)
    if (s && Array.isArray(s.queue)) Object.assign(state, s)
    if (!Array.isArray(state.recent)) state.recent = []
} catch (e) { }
export const isFirstVisit = () => firstVisit

export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); firstVisit = false } catch (e) { } }

// Las vistas se suscriben y se vuelven a pintar con cada cambio
const listeners: (() => void)[] = []
export const subscribe = (fn: () => void) => { listeners.push(fn) }
export const notify = () => listeners.forEach((fn) => fn())
export const commit = () => { save(); notify() }

// Agrupa muchos cambios seguidos (por ejemplo, títulos que llegan de a uno) en un solo guardado
let soonT: ReturnType<typeof setTimeout> | undefined
export const commitSoon = () => { clearTimeout(soonT); soonT = setTimeout(commit, 150) }

export const newItem = (id: string, title = LOADING, author = ''): QueueItem => ({ id, title, author, uid: Math.random().toString(36).slice(2) })

// Historial de canciones que terminaron y salieron de la cola (la más reciente primero, sin repetir)
export function addRecent(it: Track) {
    const entry: RecentEntry = { id: it.id, title: it.title, author: it.author || '', at: Date.now() }
    state.recent = [entry, ...state.recent.filter((r) => r.id !== it.id)].slice(0, RECENT_MAX)
}

// Borra el historial y devuelve la función para deshacerlo
export function clearRecent(): Undo {
    const prev = state.recent
    state.recent = []
    commit()
    return () => {
        // Si mientras tanto terminó otra canción, queda arriba de las recuperadas
        const ids = new Set(state.recent.map((r) => r.id))
        state.recent = [...state.recent, ...prev.filter((r) => !ids.has(r.id))].slice(0, RECENT_MAX)
        commit()
    }
}
