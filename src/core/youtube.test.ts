import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { parseId, parseList, hasLinks, resolveLinks } from './youtube.js'
import { installFakeYouTube, FakePlayer } from '../test/fake-youtube.js'

const ID = 'dQw4w9WgXcQ'
const LIST = 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'

describe('parseId: formatos de video del README', () => {
    it.each([
        ['video normal', `https://www.youtube.com/watch?v=${ID}`],
        ['video sin www', `https://youtube.com/watch?v=${ID}`],
        ['video desde el celular', `https://m.youtube.com/watch?v=${ID}`],
        ['video con más parámetros', `https://www.youtube.com/watch?t=42s&v=${ID}&feature=share`],
        ['enlace corto', `https://youtu.be/${ID}`],
        ['enlace corto con parámetros', `https://youtu.be/${ID}?si=abc123&t=10`],
        ['shorts', `https://www.youtube.com/shorts/${ID}`],
        ['YouTube Music', `https://music.youtube.com/watch?v=${ID}&si=xyz`],
        ['embed', `https://www.youtube.com/embed/${ID}`],
        ['live', `https://www.youtube.com/live/${ID}?si=xyz`],
        ['embed sin cookies', `https://www.youtube-nocookie.com/embed/${ID}`],
        ['ID del video solo', ID],
        ['con espacios alrededor', `  https://youtu.be/${ID}  `],
    ])('%s', (_name, link) => {
        expect(parseId(link)).toBe(ID)
    })

    it('un video abierto desde una playlist (&list=) da solo el video', () => {
        expect(parseId(`https://www.youtube.com/watch?v=${ID}&list=${LIST}&index=3`)).toBe(ID)
    })

    it.each([
        ['texto vacío', ''],
        ['solo espacios', '   '],
        ['texto cualquiera', 'hola mundo'],
        ['ID con largo incorrecto', 'abc123'],
        ['otro sitio', `https://vimeo.com/${ID}`],
        ['página de playlist (no es un video)', `https://www.youtube.com/playlist?list=${LIST}`],
        ['watch sin v=', 'https://www.youtube.com/watch'],
        ['v= con largo incorrecto', 'https://www.youtube.com/watch?v=abc'],
        ['enlace corto con un ID de largo incorrecto', 'https://youtu.be/abc'],
        ['enlace corto sin ID (youtu.be/watch?v=…)', `https://youtu.be/watch?v=${ID}`],
        ['enlace corto con texto pegado al ID', `https://youtu.be/${ID}extra`],
        ['shorts con texto pegado al ID', `https://www.youtube.com/shorts/${ID}extra`],
        ['un dominio que solo termina en youtube.com', `https://notyoutube.com/watch?v=${ID}`],
        ['un dominio parecido', `https://evil-youtube.com/shorts/${ID}`],
    ])('rechaza %s', (_name, link) => {
        expect(parseId(link)).toBeNull()
    })

    it('acepta el enlace corto con barra final', () => {
        expect(parseId(`https://youtu.be/${ID}/`)).toBe(ID)
    })
})

describe('parseList: playlists', () => {
    it.each([
        ['playlist', `https://www.youtube.com/playlist?list=${LIST}`],
        ['playlist sin www', `https://youtube.com/playlist?list=${LIST}`],
        ['playlist desde el celular', `https://m.youtube.com/playlist?list=${LIST}`],
        ['playlist de YouTube Music', `https://music.youtube.com/playlist?list=${LIST}`],
        ['playlist con parámetros', `https://www.youtube.com/playlist?list=${LIST}&si=abc`],
    ])('%s', (_name, link) => {
        expect(parseList(link)).toBe(LIST)
    })

    it.each([
        ['un video con &list= (se agrega solo el video)', `https://www.youtube.com/watch?v=${ID}&list=${LIST}`],
        ['un enlace corto con ?list=', `https://youtu.be/${ID}?list=${LIST}`],
        ['playlist sin list=', 'https://www.youtube.com/playlist'],
        ['list= con caracteres inválidos', 'https://www.youtube.com/playlist?list=PL<script>'],
        ['un ID de video solo', ID],
        ['texto cualquiera', 'hola'],
    ])('no es playlist: %s', (_name, link) => {
        expect(parseList(link)).toBeNull()
    })
})

describe('hasLinks', () => {
    it('detecta si hay al menos un enlace útil', () => {
        expect(hasLinks(`hola https://youtu.be/${ID}`)).toBe(true)
        expect(hasLinks(`https://www.youtube.com/playlist?list=${LIST}`)).toBe(true)
        expect(hasLinks('nada que ver, otra cosa')).toBe(false)
    })
})

describe('resolveLinks', () => {
    beforeEach(() => {
        const Player = installFakeYouTube()
        Player.playlists[LIST] = ['aaaaaaaaaaa', 'bbbbbbbbbbb']
        // Nombre de la playlist que devolvería oEmbed
        vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ title: 'Mi playlist' }))))
    })
    afterEach(() => vi.unstubAllGlobals())

    it('un enlace con &list= agrega solo ese video, sin leer la playlist', async () => {
        const r = await resolveLinks(`https://www.youtube.com/watch?v=${ID}&list=${LIST}&index=3`)
        expect(r.ids).toEqual([ID])
        expect(r.lists).toEqual([])
        expect(FakePlayer.instances).toHaveLength(0)
    })

    it('una playlist agrega todos sus videos y avisa que la está leyendo', async () => {
        const onPlaylist = vi.fn()
        const r = await resolveLinks(`https://www.youtube.com/playlist?list=${LIST}`, onPlaylist)
        expect(r.ids).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb'])
        expect(r.lists).toEqual([{ title: 'Mi playlist', count: 2 }])
        expect(onPlaylist).toHaveBeenCalledOnce()
        // El reproductor auxiliar se destruye al terminar
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(FakePlayer.instances[0].destroy).toHaveBeenCalled()
    })

    it('respeta el orden y separa por espacios, comas o saltos de línea', async () => {
        const r = await resolveLinks(`https://youtu.be/${ID},https://www.youtube.com/playlist?list=${LIST}\nccccccccccc`)
        expect(r.ids).toEqual([ID, 'aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'])
    })

    it('un enlace corto con un ID inválido cuenta como no reconocido, no como canción', async () => {
        const r = await resolveLinks('https://youtu.be/abc')
        expect(r.ids).toEqual([])
        expect(r.bad).toBe(1)
    })

    it('cuenta los enlaces no reconocidos y las playlists que no se pudieron leer', async () => {
        const r = await resolveLinks(`basura https://www.youtube.com/playlist?list=PLnoexiste https://youtu.be/${ID}`)
        expect(r.ids).toEqual([ID])
        expect(r.bad).toBe(1)
        expect(r.badLists).toBe(1)
    })

    it('marca cuando una playlist llega al tope de 200 videos', async () => {
        FakePlayer.playlists[LIST] = Array.from({ length: 200 }, (_, i) => String(i).padStart(11, 'x'))
        const r = await resolveLinks(`https://www.youtube.com/playlist?list=${LIST}`)
        expect(r.ids).toHaveLength(200)
        expect(r.capped).toBe(true)
    })
})
