import type { Environment, IInkdropPlugin } from '@inkdropapp/types'

import { setEnv } from './env'
import { registerAsNoteListItemView, unregisterAsNoteListItemView } from './note-list-item-view'

class SimpleNoteListPlugin implements IInkdropPlugin {
  activate(env: Environment) {
    setEnv(env)
    registerAsNoteListItemView(env)
  }

  deactivate(env: Environment) {
    unregisterAsNoteListItemView(env)
  }
}

export default new SimpleNoteListPlugin()
