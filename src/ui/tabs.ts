// Navegación del panel de listas: pestañas Cola, Escuchadas y Playlists (lista o una playlist abierta)

import { $ } from './dom.js'
import { notify } from '../core/state.js'

export type Tab = 'queue' | 'recent' | 'playlists'

const TABS: Record<Tab, [tab: string, panel: string]> = {
    queue: ['tabQueue', 'queuePanel'],
    recent: ['tabRecent', 'recentPanel'],
    playlists: ['tabPlaylists', 'playlistsPanel'],
}
const NAMES = Object.keys(TABS) as Tab[]
let current: Tab = 'queue'
let opened: string | null = null

export const isTab = (t: Tab) => current === t
// Id de la playlist abierta en la pestaña Playlists, o null si se ve la lista
export const openedPlaylist = () => (current === 'playlists' ? opened : null)

export function setTab(t: Tab, playlistId: string | null = null) {
    current = t
    opened = playlistId
    for (const name of NAMES) {
        const [tab, panel] = TABS[name]
        $(tab).setAttribute('aria-selected', String(name === t))
        $(panel).hidden = name !== t
    }
    notify()
}

export const openPlaylist = (id: string) => setTab('playlists', id)

export function init() {
    for (const name of NAMES) $(TABS[name][0]).addEventListener('click', () => setTab(name))
}
