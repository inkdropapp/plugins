import { getEnv, t } from './env.js'

type Props = {
  selectedBookId: string | null
  onSelectNotebook: (bookId: string | null) => void
  onCancel: () => void
  onImport: () => void
}

export const ImportWizardNotebookStep = ({
  selectedBookId,
  onSelectNotebook,
  onCancel,
  onImport
}: Props) => {
  const Dialog = getEnv().components.classes.Dialog as any
  const NotebookListBar = getEnv().components.classes.NotebookListBar

  return (
    <>
      <Dialog.Content flex>
        <div className="ui message" style={{ flex: '0 0' }}>
          {t('wizard.selectNotebook')}
        </div>
        <NotebookListBar onItemSelect={onSelectNotebook} />
      </Dialog.Content>
      <Dialog.Actions className="space-between">
        <button className="ui button" onClick={onCancel}>
          {t('wizard.cancel')}
        </button>
        <button className="ui primary button" disabled={!selectedBookId} onClick={onImport}>
          {t('wizard.import')}
        </button>
      </Dialog.Actions>
    </>
  )
}
