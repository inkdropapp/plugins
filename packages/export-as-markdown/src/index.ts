import type { CommandEvent, Environment, IInkdropPlugin } from '@inkdropapp/types'
import { models } from 'inkdrop'

import { exportAll, exportMultipleNotes, exportNotesInBook, exportSingleNote } from './exporter.js'
import { notifyFailure } from './notify-failure.js'
import { getTranslator } from './translator.js'

class ExportAsMarkdownPlugin implements IInkdropPlugin {
  private env: Environment | undefined
  private subscription: { dispose(): void } | undefined

  activate(env: Environment) {
    this.env = env
    this.subscription = env.commands.add(document.body, {
      'export-as-markdown:all': () =>
        this.exportAll().catch(notifyFailure(env, 'failed.exportAll')),
      'export-as-markdown:selections': e =>
        this.exportSelectedNotes(e).catch(notifyFailure(env, 'failed.export')),
      'export-as-markdown:notebook': e =>
        this.exportBook(e).catch(notifyFailure(env, 'failed.exportNotebook'))
    })
  }

  deactivate() {
    this.subscription?.dispose()
    this.env = undefined
  }

  private getEnv(): Environment {
    if (!this.env) {
      throw new Error('export-as-markdown: env accessed before activate()')
    }
    return this.env
  }

  async exportAll() {
    await exportAll(this.getEnv())
  }

  async exportSelectedNotes(e: CommandEvent) {
    const env = this.getEnv()
    const t = getTranslator(env)
    const { noteListBar, editingNote } = env.store.getState()
    const { actionTargetNoteIds } = noteListBar
    const noteIds: string[] = e.detail?.noteId
      ? [e.detail.noteId]
      : actionTargetNoteIds.length > 0
        ? actionTargetNoteIds
        : editingNote
          ? [editingNote._id]
          : []
    if (noteIds.length > 1) {
      const exported = await exportMultipleNotes(env, noteIds)
      if (exported) {
        env.notifications.addInfo(t('completed'), {
          detail: '',
          dismissable: true
        })
      }
    } else if (noteIds.length === 1) {
      const note = (await models.Note.loadWithId(noteIds[0])).toObject()
      await exportSingleNote(env, note)
    } else {
      env.notifications.addError(t('noNote.title'), {
        detail: t('noNote.detail'),
        dismissable: true
      })
    }
  }

  async exportBook(e: CommandEvent) {
    const env = this.getEnv()
    const t = getTranslator(env)
    const {
      bookList: { bookForContextMenu }
    } = env.store.getState()
    const bookId = e.detail?.bookId || bookForContextMenu?._id
    if (bookId) {
      await exportNotesInBook(env, bookId)
    } else {
      env.notifications.addError(t('noNotebook.title'), {
        detail: t('noNotebook.detail'),
        dismissable: true
      })
    }
  }
}

export default new ExportAsMarkdownPlugin()
