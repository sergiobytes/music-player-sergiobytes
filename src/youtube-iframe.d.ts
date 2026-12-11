// Tipos mínimos de la API del reproductor IFrame de YouTube: solo lo que usa Sergiofy.
// https://developers.google.com/youtube/iframe_api_reference

declare namespace YT {
    interface PlayerEvent {
        target: Player
        data?: number
    }

    interface PlayerOptions {
        width?: number | string
        height?: number | string
        playerVars?: {
            playsinline?: 0 | 1
            rel?: 0 | 1
            listType?: 'playlist'
            list?: string
        }
        events?: {
            onReady?: (event: PlayerEvent) => void
            onStateChange?: (event: PlayerEvent & { data: number }) => void
            onError?: (event: PlayerEvent & { data: number }) => void
        }
    }

    interface VideoByIdOptions {
        videoId: string
        startSeconds?: number
    }

    interface VideoData {
        title?: string
        author?: string
    }

    class Player {
        constructor(element: string | HTMLElement, options: PlayerOptions)
        loadVideoById(videoId: string): void
        loadVideoById(options: VideoByIdOptions): void
        cueVideoById(videoId: string): void
        cueVideoById(options: VideoByIdOptions): void
        playVideo(): void
        pauseVideo(): void
        stopVideo(): void
        seekTo(seconds: number, allowSeekAhead?: boolean): void
        setVolume(volume: number): void
        unMute(): void
        getCurrentTime(): number
        getDuration(): number
        // No están documentados como garantizados en todas las versiones del reproductor
        getVideoData?(): VideoData
        getPlaylist?(): string[] | null
        destroy(): void
    }

    const PlayerState: {
        UNSTARTED: -1
        ENDED: 0
        PLAYING: 1
        PAUSED: 2
        BUFFERING: 3
        CUED: 5
    }
}

interface Window {
    YT?: typeof YT
    /** La API de YouTube la llama al terminar de cargar */
    onYouTubeIframeAPIReady?: () => void
}
