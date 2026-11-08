import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { installFakeYouTube, youTubeApiReady, flush, PlayerState, FakePlayer } from '../test/fake-youtube.js'

// Cada prueba arranca con módulos nuevos (el estado es un singleton), localStorage vacío
// y el reproductor de YouTube simulado y listo
async function setup() {
    vi.resetModules()
    localStorage.clear()
    const Player = installFakeYouTube()
    const { state, newItem } = await import('./state.js')
    const player = await import('./player.js')
    const queue = await import('./queue.js')
    player.initPlayer({ onVideoError: () => {}, onApiError: () => {} })
    youTubeApiReady()
    await flush()
    const yt: FakePlayer = Player.instances[0]
    const songs = (...ids: string[]) => ids.map((id) => newItem(id, `Canción ${id}`, 'Artista'))
    const ids = () => state.queue.map((it) => it.id)
    const current = () => state.queue[state.index]?.id ?? null
    return { state, player, queue, yt, songs, ids, current }
}

const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb', C = 'ccccccccccc', D = 'ddddddddddd'

describe('cola', () => {
    let t: Awaited<ReturnType<typeof setup>>
    beforeEach(async () => { t = await setup() })
    afterEach(() => vi.unstubAllGlobals())

    describe('agregar', () => {
        it('si no suena nada, agrega al final y arranca con la primera agregada', () => {
            t.queue.append(t.songs(A, B))
            expect(t.ids()).toEqual([A, B])
            expect(t.current()).toBe(A)
            expect(t.yt.loadVideoById).toHaveBeenCalledWith(A)
        })

        it('no interrumpe lo que está sonando', () => {
            t.queue.append(t.songs(A))
            t.yt.loadVideoById.mockClear()
            t.queue.append(t.songs(B, C))
            expect(t.ids()).toEqual([A, B, C])
            expect(t.current()).toBe(A)
            expect(t.yt.loadVideoById).not.toHaveBeenCalled()
        })

        it('con autoplay: false solo agrega, sin reproducir', () => {
            t.queue.append(t.songs(A, B), { autoplay: false })
            expect(t.ids()).toEqual([A, B])
            expect(t.state.index).toBe(-1)
            expect(t.yt.loadVideoById).not.toHaveBeenCalled()
        })

        it('guarda la cola en localStorage', () => {
            t.queue.append(t.songs(A))
            const saved = JSON.parse(localStorage.getItem('rola-state-v1') ?? '{}')
            expect(saved.queue.map((it: { id: string }) => it.id)).toEqual([A])
        })
    })

    describe('quitar', () => {
        beforeEach(() => {
            t.queue.append(t.songs(A, B, C, D))
            t.player.playAt(2) // suena C
        })

        it('una canción antes de la actual: la actual sigue sonando', () => {
            const { item } = t.queue.removeAt(0)
            expect(item.id).toBe(A)
            expect(t.ids()).toEqual([B, C, D])
            expect(t.current()).toBe(C)
        })

        it('deshacer la devuelve a su lugar sin cambiar la que suena', () => {
            const { undo } = t.queue.removeAt(0)
            undo()
            expect(t.ids()).toEqual([A, B, C, D])
            expect(t.current()).toBe(C)
        })

        it('la que suena: pasa a la siguiente y la carga', () => {
            t.yt.loadVideoById.mockClear()
            t.queue.removeAt(2)
            expect(t.ids()).toEqual([A, B, D])
            expect(t.current()).toBe(D)
            expect(t.yt.loadVideoById).toHaveBeenCalledWith(D)
        })

        it('deshacer la que sonaba la retoma desde el mismo segundo', () => {
            t.yt.currentTime = 42
            const { undo } = t.queue.removeAt(2)
            undo()
            expect(t.ids()).toEqual([A, B, C, D])
            expect(t.current()).toBe(C)
            expect(t.yt.loadVideoById).toHaveBeenLastCalledWith({ videoId: C, startSeconds: 42 })
        })

        it('la última que suena: se detiene en vez de volver a la anterior', () => {
            t.player.playAt(3)
            t.queue.removeAt(3)
            expect(t.ids()).toEqual([A, B, C])
            expect(t.state.index).toBe(-1)
            expect(t.yt.stopVideo).toHaveBeenCalled()
        })
    })

    describe('vaciar', () => {
        beforeEach(() => {
            t.queue.append(t.songs(A, B, C))
            t.player.playAt(1)
            t.yt.currentTime = 30
        })

        it('vacía la cola y detiene la reproducción', () => {
            t.queue.clear()
            expect(t.ids()).toEqual([])
            expect(t.state.index).toBe(-1)
            expect(t.yt.stopVideo).toHaveBeenCalled()
            expect(t.player.pb.playing).toBe(false)
        })

        it('deshacer devuelve la cola y deja lista la canción en el segundo donde iba', () => {
            const undo = t.queue.clear()
            undo()
            expect(t.ids()).toEqual([A, B, C])
            expect(t.current()).toBe(B)
            expect(t.yt.cueVideoById).toHaveBeenLastCalledWith({ videoId: B, startSeconds: 30 })
        })

        it('si se agregaron canciones después, las anteriores vuelven antes que ellas', () => {
            const undo = t.queue.clear()
            t.queue.append(t.songs(D)) // empieza a sonar D
            undo()
            expect(t.ids()).toEqual([A, B, C, D])
            expect(t.current()).toBe(D)
        })
    })

    describe('reordenar', () => {
        it('mueve una canción y la que suena sigue siendo la misma', () => {
            t.queue.append(t.songs(A, B, C, D))
            t.player.playAt(1) // suena B
            t.queue.move(0, 3)
            expect(t.ids()).toEqual([B, C, D, A])
            expect(t.current()).toBe(B)
            t.queue.move(0, 2)
            expect(t.ids()).toEqual([C, D, B, A])
            expect(t.current()).toBe(B)
        })
    })

    describe('reemplazar', () => {
        beforeEach(() => {
            t.queue.append(t.songs(A, B))
            t.yt.emit('onStateChange', PlayerState.PLAYING)
            t.yt.currentTime = 12
        })

        it('cambia toda la cola y empieza desde la canción indicada', () => {
            t.queue.replace(t.songs(C, D), 1)
            expect(t.ids()).toEqual([C, D])
            expect(t.current()).toBe(D)
            expect(t.yt.loadVideoById).toHaveBeenLastCalledWith(D)
        })

        it('deshacer deja la cola como estaba y retoma lo que sonaba', () => {
            const undo = t.queue.replace(t.songs(C, D))
            undo()
            expect(t.ids()).toEqual([A, B])
            expect(t.current()).toBe(A)
            expect(t.yt.loadVideoById).toHaveBeenLastCalledWith({ videoId: A, startSeconds: 12 })
        })

        it('si no sonaba nada, deshacer solo deja la canción lista', () => {
            t.yt.emit('onStateChange', PlayerState.PAUSED)
            const undo = t.queue.replace(t.songs(C))
            undo()
            expect(t.current()).toBe(A)
            expect(t.yt.cueVideoById).toHaveBeenLastCalledWith({ videoId: A, startSeconds: 12 })
        })
    })
})
