// Doble de prueba de la API del reproductor IFrame de YouTube (window.YT).
// Registra las llamadas que hace Sergiofy y permite simular eventos del reproductor.

import { vi } from 'vitest'

type PlayerEvent = { target: FakePlayer; data?: number }
type Handler = (event: PlayerEvent) => void

export interface FakePlayerOptions {
    playerVars?: { list?: string; [key: string]: unknown }
    events?: { onReady?: Handler; onStateChange?: Handler; onError?: Handler }
}

export const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }

export class FakePlayer {
    // Reproductores creados en la prueba actual, en orden
    static instances: FakePlayer[] = []
    // Playlists que "existen" en YouTube: id de la lista → ids de video
    static playlists: Record<string, string[]> = {}

    readonly options: FakePlayerOptions
    currentTime = 0

    loadVideoById = vi.fn()
    cueVideoById = vi.fn()
    stopVideo = vi.fn()
    playVideo = vi.fn()
    pauseVideo = vi.fn()
    seekTo = vi.fn()
    setVolume = vi.fn()
    unMute = vi.fn()
    destroy = vi.fn()
    getCurrentTime = vi.fn(() => this.currentTime)
    getDuration = vi.fn(() => 200)
    getVideoData = vi.fn(() => ({}))
    getPlaylist = vi.fn((): string[] | null => {
        const list = this.options.playerVars?.list
        return list ? FakePlayer.playlists[list] ?? null : null
    })

    constructor(_element: unknown, options: FakePlayerOptions) {
        this.options = options
        FakePlayer.instances.push(this)
        // Como la API real, avisa que está listo después de construirse; una playlist inexistente da error
        queueMicrotask(() => {
            options.events?.onReady?.({ target: this })
            const list = options.playerVars?.list
            if (list && !(list in FakePlayer.playlists)) options.events?.onError?.({ target: this, data: 2 })
        })
    }

    // Simula un evento del reproductor, por ejemplo que la canción empezó o terminó
    emit(name: 'onStateChange' | 'onError', data: number) {
        this.options.events?.[name]?.({ target: this, data })
    }
}

// Instala el doble como window.YT. Se limpia con vi.unstubAllGlobals()
export function installFakeYouTube() {
    FakePlayer.instances = []
    FakePlayer.playlists = {}
    vi.stubGlobal('YT', { Player: FakePlayer, PlayerState })
    return FakePlayer
}

// Lo que haría el script de YouTube al terminar de cargar
export function youTubeApiReady() {
    (globalThis as unknown as { onYouTubeIframeAPIReady: () => void }).onYouTubeIframeAPIReady()
}

// Deja correr las tareas pendientes (por ejemplo, el onReady del reproductor)
export const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
