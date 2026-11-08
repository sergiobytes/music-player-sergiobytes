// Diálogo de playlist: crear (vacía, con la cola o con enlaces), guardar, renombrar o eliminar

import { $, plural } from './dom.js'
import { hasLinks } from '../core/youtube.js'

export type PlaylistSource = 'empty' | 'queue' | 'links'

export interface AskOptions {
    title: string
    text?: string
    name?: string
    // Para crear: muestra la elección de origen y el nombre pasa a ser opcional
    create?: { queueCount: number; defaultName: string } | null
    withDelete?: boolean
    ok?: string
}

export interface AskResult {
    action: 'ok' | 'delete' | 'cancel'
    name: string
    source: PlaylistSource
    links: string
}

const LINKS_HINT = 'Pega al menos un enlace de YouTube: un video o una playlist.'
let queueName = ''

const nameField = () => $<HTMLInputElement>('plName')
const linksField = () => $<HTMLTextAreaElement>('plLinks')

// Muestra el campo de enlaces solo si se eligió ese origen, y valida que traiga al menos uno
function sync() {
    const creating = !$('plSource').hidden
    const links = creating && $<HTMLInputElement>('plSrcLinks').checked
    linksField().hidden = !links
    linksField().required = links
    linksField().setCustomValidity(links && !hasLinks(linksField().value) ? LINKS_HINT : '')
    if (creating) nameField().placeholder = links ? 'Opcional: se usa el nombre de la playlist de YouTube' : `Opcional: ${queueName}`
}

// Abre el diálogo y resuelve con lo que eligió la persona
export function askPlaylist({ title, text = '', name = '', create = null, withDelete = false, ok = 'Guardar' }: AskOptions): Promise<AskResult> {
    const dlg = $<HTMLDialogElement>('plDlg')
    $('plDlgTitle').textContent = title
    $('plDlgText').textContent = text
    $('plDlgText').hidden = !text
    $('plSource').hidden = !create
    nameField().value = name
    nameField().required = !create
    nameField().placeholder = ''
    linksField().value = ''
    if (create) {
        const n = create.queueCount
        queueName = create.defaultName
        $<HTMLInputElement>('plSrcQueue').disabled = !n
        $('plSrcQueueText').textContent = n ? plural(n, 'canción', 'canciones') : 'La cola está vacía'
        $<HTMLInputElement>('plSrcEmpty').checked = true
    }
    sync()
    $('plDelete').hidden = !withDelete
    $('plOk').textContent = ok
    dlg.returnValue = ''
    dlg.showModal()
    if (create && $<HTMLInputElement>('plSrcLinks').checked) linksField().focus()
    else { nameField().focus(); nameField().select() }
    return new Promise((resolve) => {
        dlg.addEventListener('close', () => resolve({
            action: (dlg.returnValue || 'cancel') as AskResult['action'],
            name: nameField().value.trim(),
            source: (document.querySelector<HTMLInputElement>('input[name="plSrc"]:checked')?.value || 'empty') as PlaylistSource,
            links: linksField().value,
        }), { once: true })
    })
}

export function init() {
    const dlg = $<HTMLDialogElement>('plDlg')
    for (const id of ['plSrcEmpty', 'plSrcQueue', 'plSrcLinks']) {
        $(id).addEventListener('change', () => { sync(); if ($<HTMLInputElement>('plSrcLinks').checked) linksField().focus() })
    }
    linksField().addEventListener('input', sync)
    $('plCancel').addEventListener('click', () => dlg.close('cancel'))
    $('plDelete').addEventListener('click', () => dlg.close('delete'))
    // Clic fuera del cuadro = cancelar
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close('cancel') })
}
