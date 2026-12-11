// Tipos compartidos de Sergiofy

/** Una canción de YouTube: lo mínimo para mostrarla y reproducirla */
export interface Track {
    /** ID del video en YouTube (11 caracteres) */
    id: string
    title: string
    author: string
}

/** Una canción dentro de la cola. El uid la distingue aunque el mismo video esté dos veces */
export interface QueueItem extends Track {
    uid: string
    /** YouTube no permite reproducirla fuera de su sitio */
    error?: boolean
}

/** Canción que terminó de sonar y salió de la cola (pestaña Escuchadas) */
export interface RecentEntry extends Track {
    /** Cuándo terminó, en milisegundos */
    at: number
}

export type RepeatMode = 'off' | 'all' | 'one'

/** Estado que se guarda en localStorage (clave rola-state-v1) */
export interface AppState {
    queue: QueueItem[]
    /** Posición de la canción actual en la cola, o -1 si no hay ninguna */
    index: number
    shuffle: boolean
    repeat: RepeatMode
    /** 0 a 100 */
    volume: number
    recent: RecentEntry[]
}

/** Playlist guardada (clave rola-playlists-v1) */
export interface Playlist {
    id: string
    name: string
    items: Track[]
    created: number
    updated: number
}

/** Respaldo que se descarga al exportar las playlists */
export interface PlaylistBackup {
    app: 'sergiofy'
    version: 1
    exported: string
    playlists: Playlist[]
}

/** Resultado de leer texto con enlaces de YouTube */
export interface LinkResult {
    /** IDs de video encontrados, en orden */
    ids: string[]
    /** Playlists de YouTube leídas: su nombre (si se pudo obtener) y cuántos videos aportaron */
    lists: { title: string | null; count: number }[]
    /** Enlaces no reconocidos */
    bad: number
    /** Playlists que no se pudieron leer */
    badLists: number
    /** Alguna playlist llegó al tope de 200 videos */
    capped: boolean
}

/** Revierte una acción (por ejemplo, desde el botón "Deshacer" de un aviso) */
export type Undo = () => void

/** Botón opcional de un aviso */
export interface ToastAction {
    label: string
    run: () => void
}
