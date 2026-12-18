import type { CommandEvent, Environment, IInkdropPlugin } from '@inkdropapp/types'
import { models } from 'inkdrop'

import {
  copyNoteAsHtml,
  copyNoteAsSimpleHtml,
  exportMultipleNotesAsHtml,
  exportNoteAsHtml,
  exportNotesInBook
} from './exporter.js'
import { notifyFailure } from './notify-failure.js'
import { getTranslator } from './translator.js'

class ExportAsHtmlPlugin implements IInkdropPlugin {
  private env: Environment | undefined
  private subscription: { dispose(): void } | undefined

  activate(env: Environment) {
    this.env = env
    this.subscription = env.commands.add(document.body, {
      'export-as-html:selections': e =>
        this.exportAsHtmlCommand(e).catch(notifyFailure(env, 'failed.export')),
      'export-as-html:copy': e =>
        this.copyAsHtmlCommand(e).catch(notifyFailure(env, 'failed.copy')),
      'export-as-html:copy-simple': e =>
        this.copyAsSimpleHtmlCommand(e).catch(notifyFailure(env, 'failed.copySimple')),
      'export-as-html:notebook': e =>
        this.exportNotebook(e).catch(notifyFailure(env, 'failed.exportNotebook'))
    })
  }

  deactivate() {
    this.subscription?.dispose()
    this.env = undefined
  }

  private getEnv(): Environment {
    if (!this.env) {
      throw new Error('export-as-html: env accessed before activate()')
    }
    return this.env
  }

  async exportAsHtmlCommand(e: CommandEvent) {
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
      env.notifications.addInfo(t('started.title'), {
        detail: t('started.detail'),
        dismissable: true
      })
      const exported = await exportMultipleNotesAsHtml(env, noteIds)
      if (exported) {
        env.notifications.addInfo(t('completed'), {
          detail: '',
          dismissable: true
        })
      }
    } else if (noteIds.length === 1) {
      const note = (await models.Note.loadWithId(noteIds[0])).toObject()
      await exportNoteAsHtml(env, note)
    } else {
      env.notifications.addError(t('noNote.title'), {
        detail: t('noNote.detail'),
        dismissable: true
      })
    }
  }

  async copyAsHtmlCommand(e: CommandEvent) {
    const env = this.getEnv()
    const { noteListBar } = env.store.getState()
    const { actionTargetNoteIds } = noteListBar
    const noteId = e.detail?.noteId || actionTargetNoteIds?.[0]
    if (noteId) {
      const note = (await models.Note.loadWithId(noteId)).toObject()
      await copyNoteAsHtml(env, note)
    }
  }

  async copyAsSimpleHtmlCommand(e: CommandEvent) {
    const env = this.getEnv()
    const { noteListBar } = env.store.getState()
    const { actionTargetNoteIds } = noteListBar
    const noteId = e.detail?.noteId || actionTargetNoteIds?.[0]
    if (noteId) {
      const note = (await models.Note.loadWithId(noteId)).toObject()
      await copyNoteAsSimpleHtml(env, note)
    }
  }

  async exportNotebook(e: CommandEvent) {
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

export default new ExportAsHtmlPlugin()
