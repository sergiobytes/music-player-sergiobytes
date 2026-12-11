// Playlists guardadas. Van en una clave aparte del estado: se escriben poco y perderlas duele más que perder la cola

import type { Playlist, PlaylistBackup, QueueItem, Track, Undo } from '../types.js'

// Conserva el nombre anterior de la app (Rola) para no perder las playlists ya guardadas
const KEY = 'rola-playlists-v1'
export const NAME_MAX = 60
const VIDEO_ID = /^[\w-]{11}$/

const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const track = (it: Track): Track => ({ id: it.id, title: it.title, author: it.author || '' })

// Forma de lo que llega de localStorage o de un respaldo: no se puede confiar en nada
type Loose = Record<string, unknown> | null | undefined

// Normaliza una playlist guardada o importada; devuelve null si no tiene la forma esperada
function clean(value: unknown): Playlist | null {
    const p = value as Loose
    if (!p || typeof p.name !== 'string' || !Array.isArray(p.items)) return null
    const items = (p.items as Loose[])
        .filter((it) => it && VIDEO_ID.test(String(it.id)))
        .map((it) => ({
            id: String(it?.id),
            title: typeof it?.title === 'string' ? it.title : 'Sin título',
            author: typeof it?.author === 'string' ? it.author : '',
        }))
    const now = Date.now()
    return {
        id: typeof p.id === 'string' ? p.id : newId(),
        name: p.name.trim().slice(0, NAME_MAX) || 'Sin nombre',
        items,
        created: Number(p.created) || now,
        updated: Number(p.updated) || now,
    }
}

export const playlists: Playlist[] = []
try {
    const raw = localStorage.getItem(KEY)
    const saved: unknown = raw === null ? null : JSON.parse(raw)
    if (Array.isArray(saved)) playlists.push(...saved.map(clean).filter((p) => p !== null))
} catch (e) { }

// A diferencia del estado, aquí sí se informa si no se pudo guardar (por ejemplo, almacenamiento lleno)
function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(playlists)); return true } catch (e) { return false }
}

// Para cambios que llegan de a poco, como los títulos que se terminan de cargar
let soonT: ReturnType<typeof setTimeout> | undefined
export const persistSoon = (done?: () => void) => { clearTimeout(soonT); soonT = setTimeout(() => { persist(); done?.() }, 300) }

export const find = (id: string | null | undefined) => playlists.find((p) => p.id === id)

// Para operaciones que reciben el id de una playlist que debe existir
function get(id: string) {
    const p = find(id)
    if (!p) throw new Error(`No existe la playlist ${id}`)
    return p
}

export const has = (p: Playlist, videoId: string) => p.items.some((it) => it.id === videoId)

// Crea una playlist (la más nueva queda primero), vacía o con canciones. Devuelve null si no se pudo guardar
export function create(name: string, items: readonly (Track | QueueItem)[] = []): Playlist | null {
    const now = Date.now()
    const p: Playlist = { id: newId(), name: name.trim().slice(0, NAME_MAX), items: items.map(track), created: now, updated: now }
    playlists.unshift(p)
    if (persist()) return p
    playlists.shift()
    return null
}

export function rename(id: string, name: string) {
    const p = get(id)
    const prev = p.name
    p.name = name.trim().slice(0, NAME_MAX)
    p.updated = Date.now()
    if (persist()) return true
    p.name = prev
    return false
}

// Agrega canciones al final, saltando las que ya estaban. Devuelve las agregadas (null si no se pudo guardar)
// y cuántas se saltaron
export function addTracks(id: string, items: readonly (Track | QueueItem)[]): { added: Track[] | null; skipped: number } {
    const p = get(id)
    const seen = new Set(p.items.map((it) => it.id))
    const added: Track[] = []
    for (const it of items) {
        if (seen.has(it.id)) continue
        seen.add(it.id)
        added.push(track(it))
    }
    p.items.push(...added)
    p.updated = Date.now()
    if (persist()) return { added, skipped: items.length - added.length }
    p.items.splice(p.items.length - added.length)
    return { added: null, skipped: 0 }
}

// Deshace un addTracks: quita exactamente esas canciones
export function removeTracks(id: string, items: readonly Track[]) {
    const p = find(id)
    if (!p) return
    const drop = new Set(items)
    p.items = p.items.filter((it) => !drop.has(it))
    persist()
}

// Quita una canción y devuelve la función para deshacerlo
export function removeTrack(id: string, index: number): Undo {
    const p = get(id)
    const [it] = p.items.splice(index, 1)
    p.updated = Date.now()
    persist()
    return () => { p.items.splice(Math.min(index, p.items.length), 0, it); persist() }
}

// Elimina y devuelve la función para deshacerlo
export function remove(id: string): Undo {
    const i = playlists.findIndex((p) => p.id === id)
    const [p] = playlists.splice(i, 1)
    persist()
    return () => { playlists.splice(Math.min(i, playlists.length), 0, p); persist() }
}

// importData no mira el campo app, así que los respaldos hechos antes del cambio de nombre ("rola") siguen sirviendo
export const exportData = (): PlaylistBackup => ({ app: 'sergiofy', version: 1, exported: new Date().toISOString(), playlists })

// Misma playlist = mismo nombre y mismas canciones en el mismo orden
const signature = (p: Playlist) => p.name + '\n' + p.items.map((it) => it.id).join(',')

// Agrega las playlists de un respaldo sin tocar las existentes y salta las que ya están idénticas.
// Devuelve { added, skipped }; lanza un error si el archivo no sirve o no se pudo guardar
export function importData(data: unknown): { added: number; skipped: number } {
    const list = Array.isArray(data) ? data : (data as Loose)?.playlists
    if (!Array.isArray(list)) throw new Error('invalid')
    const found = list.map(clean).filter((p) => p !== null)
    if (!found.length) throw new Error('invalid')
    const existing = new Set(playlists.map(signature))
    // Ids nuevos para no chocar con playlists que ya existan
    const fresh = found.filter((p) => !existing.has(signature(p))).map((p) => ({ ...p, id: newId() }))
    const result = { added: fresh.length, skipped: found.length - fresh.length }
    if (!fresh.length) return result
    playlists.push(...fresh)
    if (persist()) return result
    playlists.splice(playlists.length - fresh.length)
    throw new Error('storage')
}
