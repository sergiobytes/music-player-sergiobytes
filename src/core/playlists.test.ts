import { describe, it, expect, beforeEach, vi, onTestFinished } from 'vitest'

const KEY = 'rola-playlists-v1'
const song = (id: string, title = `Canción ${id}`) => ({ id, title, author: 'Artista' })
const A = 'aaaaaaaaaaa', B = 'bbbbbbbbbbb', C = 'ccccccccccc'

// El módulo lee localStorage al importarse; cada prueba lo importa de nuevo
async function load() {
    vi.resetModules()
    return import('./playlists.js')
}

function must<T>(value: T | null | undefined): T {
    if (value == null) throw new Error('se esperaba un valor')
    return value
}

const saved = () => JSON.parse(localStorage.getItem(KEY) ?? '[]')

// Simula que el navegador no puede guardar (por ejemplo, almacenamiento lleno) solo en esta prueba
function fullStorage() {
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError') })
    onTestFinished(() => spy.mockRestore())
}

describe('playlists', () => {
    let pl: Awaited<ReturnType<typeof load>>
    beforeEach(async () => {
        localStorage.clear()
        pl = await load()
    })

    describe('crear', () => {
        it('guarda nombre y canciones (solo id, título y autor); la más nueva queda primero', () => {
            pl.create('Primera', [song(A)])
            const p = must(pl.create('  Trabajo  ', [{ ...song(A), uid: 'x1' }, song(B)]))
            expect(p.name).toBe('Trabajo')
            expect(p.items).toEqual([song(A), song(B)])
            expect(pl.playlists.map((x) => x.name)).toEqual(['Trabajo', 'Primera'])
            expect(saved().map((x: { name: string }) => x.name)).toEqual(['Trabajo', 'Primera'])
        })

        it('puede crearse vacía', () => {
            const p = must(pl.create('Vacía'))
            expect(p.items).toEqual([])
        })

        it('recorta los nombres largos a 60 caracteres', () => {
            const p = must(pl.create('x'.repeat(80)))
            expect(p.name).toHaveLength(pl.NAME_MAX)
        })

        it('si el navegador no puede guardar, no la crea y devuelve null', () => {
            fullStorage()
            expect(pl.create('No cabe', [song(A)])).toBeNull()
            expect(pl.playlists).toEqual([])
        })

        it('se conservan al recargar la página', async () => {
            const p = must(pl.create('Persistente', [song(A), song(B)]))
            const reloaded = await load()
            expect(reloaded.playlists).toEqual([p])
        })
    })

    describe('renombrar', () => {
        it('cambia el nombre, actualiza la fecha y lo guarda', () => {
            const p = must(pl.create('Viejo'))
            const before = p.updated
            const now = vi.spyOn(Date, 'now').mockReturnValue(before + 1000)
            onTestFinished(() => now.mockRestore())
            expect(pl.rename(p.id, '  Nuevo  ')).toBe(true)
            expect(pl.find(p.id)?.name).toBe('Nuevo')
            expect(pl.find(p.id)?.updated).toBe(before + 1000)
            expect(saved()[0].name).toBe('Nuevo')
        })

        it('si no se puede guardar, conserva el nombre anterior', () => {
            const p = must(pl.create('Original'))
            fullStorage()
            expect(pl.rename(p.id, 'Otro')).toBe(false)
            expect(pl.find(p.id)?.name).toBe('Original')
        })
    })

    describe('eliminar', () => {
        it('la quita y deshacer la devuelve a su lugar', () => {
            const a = must(pl.create('A'))
            const b = must(pl.create('B'))
            const c = must(pl.create('C'))
            const undo = pl.remove(b.id)
            expect(pl.playlists.map((x) => x.id)).toEqual([c.id, a.id])
            expect(saved()).toHaveLength(2)
            undo()
            expect(pl.playlists.map((x) => x.id)).toEqual([c.id, b.id, a.id])
            expect(saved()).toHaveLength(3)
        })
    })

    describe('canciones de una playlist', () => {
        it('agregar salta las repetidas y deshacer quita exactamente las agregadas', () => {
            const p = must(pl.create('Mix', [song(A)]))
            const { added, skipped } = pl.addTracks(p.id, [song(A), song(B), song(C), song(B)])
            expect(must(added).map((x) => x.id)).toEqual([B, C])
            expect(skipped).toBe(2)
            pl.removeTracks(p.id, must(added))
            expect(pl.find(p.id)?.items.map((x) => x.id)).toEqual([A])
        })

        it('quitar una canción y deshacer', () => {
            const p = must(pl.create('Mix', [song(A), song(B), song(C)]))
            const undo = pl.removeTrack(p.id, 1)
            expect(pl.find(p.id)?.items.map((x) => x.id)).toEqual([A, C])
            undo()
            expect(pl.find(p.id)?.items.map((x) => x.id)).toEqual([A, B, C])
        })
    })

    describe('exportar e importar', () => {
        // Lo que importa de cada playlist; el id se genera de nuevo al importar a propósito
        const content = (list: { name: string; items: unknown[]; created: number; updated: number }[]) =>
            list.map(({ name, items, created, updated }) => ({ name, items, created, updated }))

        it('importar lo exportado en otro navegador devuelve los mismos datos', async () => {
            pl.create('Trabajo', [song(A), song(B)])
            pl.create('Vacía')
            pl.create('Fiesta', [song(C, 'Título con "comillas" y ñ')])
            const backup = JSON.parse(JSON.stringify(pl.exportData()))
            expect(backup.app).toBe('sergiofy')
            expect(backup.version).toBe(1)

            localStorage.clear()
            const other = await load()
            expect(other.importData(backup)).toEqual({ added: 3, skipped: 0 })
            expect(content(other.playlists)).toEqual(content(backup.playlists))
            expect(content(saved())).toEqual(content(backup.playlists))
        })

        it('importar el mismo respaldo dos veces no duplica', () => {
            pl.create('Trabajo', [song(A)])
            const backup = JSON.parse(JSON.stringify(pl.exportData()))
            expect(pl.importData(backup)).toEqual({ added: 0, skipped: 1 })
            expect(pl.playlists).toHaveLength(1)
        })

        it('importa respaldos hechos antes del cambio de nombre (app: "rola")', () => {
            const old = { app: 'rola', version: 1, exported: '2026-10-20T00:00:00.000Z', playlists: [{ id: 'p1', name: 'De antes', items: [song(A)], created: 1, updated: 2 }] }
            expect(pl.importData(old)).toEqual({ added: 1, skipped: 0 })
            expect(content(pl.playlists)).toEqual([{ name: 'De antes', items: [song(A)], created: 1, updated: 2 }])
        })

        it('también acepta una lista de playlists sin envoltorio', () => {
            expect(pl.importData([{ name: 'Suelta', items: [song(A)] }])).toEqual({ added: 1, skipped: 0 })
            expect(pl.playlists[0].items).toEqual([song(A)])
        })

        it('descarta canciones con ids inválidos', () => {
            pl.importData({ playlists: [{ name: 'Mezcla', items: [song(A), { id: 'corto' }, null, song(B)] }] })
            expect(pl.playlists[0].items.map((x) => x.id)).toEqual([A, B])
        })

        it.each([
            ['un objeto cualquiera', { hola: 1 }],
            ['null', null],
            ['playlists sin forma válida', { playlists: [{ nombre: 'x' }] }],
            ['una lista vacía', { playlists: [] }],
        ])('rechaza %s', (_name, data) => {
            expect(() => pl.importData(data)).toThrow('invalid')
            expect(pl.playlists).toEqual([])
        })
    })
})
