import type { Environment, NoteSearchHighlights } from '@inkdropapp/types'
import classNames from 'classnames'
import type { Note, TemplateBookId } from 'inkdrop-model'
import type React from 'react'
import { useCallback } from 'react'

import { getEnv } from './env'
import { useNoteUnread } from './use-note-unread'

type NoteListItemLayoutPart = React.ComponentType<{ children?: React.ReactNode }>

type NoteListItemLayout = React.ComponentType<
  React.ComponentPropsWithoutRef<'div'> & { active?: boolean; focused?: boolean; unread?: boolean }
> &
  Record<'Header' | 'Description' | 'Meta' | 'Date', NoteListItemLayoutPart>

const TEMPLATE_BOOK_ID: TemplateBookId = 'template'

const ABSOLUTE_DATE_AFTER_MS = 37 * 24 * 60 * 60 * 1000

interface SimpleNoteListItemViewProps {
  listSortKey: string
  note: Note
  /** Where a keyword search matched the note's title and body */
  highlights?: NoteSearchHighlights
  focused: boolean
  active: boolean
  onClick?: (e: React.MouseEvent, note: Note) => void
  onMiddleClick?: (e: React.MouseEvent, note: Note) => void
  onDblClick?: (e: React.MouseEvent, note: Note) => void
  onContextMenu?: (e: React.MouseEvent, note: Note) => void
  onTagListItemClick?: (e: React.MouseEvent, tagId: string) => void
}

// The components below come from Inkdrop's component registry, looked up on each render so
// other plugins can replace them; they are not created in render.
/* oxlint-disable react/static-components */
export function SimpleNoteListItemView(props: SimpleNoteListItemViewProps) {
  const { components, language } = getEnv()
  const StreamlineIcon = components.getComponentClass('StreamlineIcon')!
  const NoteStatusIcon = components.getComponentClass('NoteStatusIcon')!
  const HighlightedText = components.getComponentClass('HighlightedText')!
  const NoteListItemSummaryView = components.getComponentClass('NoteListItemSummaryView')!
  const NoteListItemShareStatusView = components.getComponentClass('NoteListItemShareStatusView')!
  const TaskProgressView = components.getComponentClass('TaskProgressView')!
  const TagList = components.getComponentClass('TagList')!
  const NoteListItemNotebookLabel = components.getComponentClass('NoteListItemNotebookLabel')
  const RelativeDateTime = components.getComponentClass('RelativeDateTime')!
  const NoteListItemLayout = components.getComponentClass(
    'NoteListItemLayout'
  ) as NoteListItemLayout

  const {
    listSortKey,
    active,
    focused,
    note,
    highlights,
    onClick,
    onDblClick,
    onContextMenu,
    onMiddleClick,
    onTagListItemClick
  } = props
  const {
    _rev,
    title = 'Untitled',
    body,
    bookId,
    status,
    updatedAt,
    createdAt,
    share,
    numOfTasks,
    numOfCheckedTasks,
    tags,
    pinned,
    _conflicts
  } = note
  const isTemplate = bookId === TEMPLATE_BOOK_ID
  const unread = useNoteUnread(note._id)

  const classes = classNames('simple-note-list-item-view', status ? `task-${status}` : '', {
    'is-template': isTemplate,
    'is-official-template': isTemplate && !_rev,
    task: status !== 'none'
  })
  const timestamp = listSortKey === 'createdAt' ? createdAt : updatedAt
  const isTask = typeof numOfTasks === 'number' && numOfTasks > 0

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      onClick?.(e, note)
      e.preventDefault()
      e.stopPropagation()
    },
    [onClick, note]
  )
  const handleDblClick = useCallback(
    (e: React.MouseEvent) => {
      onDblClick?.(e, note)
      e.preventDefault()
      e.stopPropagation()
    },
    [onDblClick, note]
  )
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1) {
        onMiddleClick?.(e, note)
        e.preventDefault()
        e.stopPropagation()
      }
    },
    [onMiddleClick, note]
  )
  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      onContextMenu?.(e, note)
      e.preventDefault()
    },
    [onContextMenu, note]
  )

  return (
    <NoteListItemLayout
      className={classes}
      active={active}
      focused={focused}
      unread={unread}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      onDoubleClick={handleDblClick}
      onMouseDown={handleMouseDown}
    >
      {NoteListItemNotebookLabel && <NoteListItemNotebookLabel note={note} />}
      <NoteListItemLayout.Header>
        {_conflicts && (
          <StreamlineIcon name="warning-bold" className="note-conflicted-icon inline" />
        )}
        {pinned && <StreamlineIcon name="pin-bold" className="note-pin-icon inline" />}
        <NoteStatusIcon status={status} />
        <NoteListItemShareStatusView visibility={share} />
        {highlights ? (
          <HighlightedText highlights={highlights.titleHighlights}>{title}</HighlightedText>
        ) : (
          title
        )}
      </NoteListItemLayout.Header>
      <NoteListItemLayout.Description>
        <NoteListItemLayout.Meta>
          {!isTemplate && (
            <NoteListItemLayout.Date>
              <RelativeDateTime
                value={timestamp}
                format="words"
                absoluteAfterMs={ABSOLUTE_DATE_AFTER_MS}
                locale={language}
              />
            </NoteListItemLayout.Date>
          )}
          {isTask && (
            <TaskProgressView
              numOfTasks={numOfTasks || 0}
              numOfCheckedTasks={numOfCheckedTasks || 0}
            />
          )}
          <TagList tagIds={tags} onClickItem={onTagListItemClick} />
        </NoteListItemLayout.Meta>
        {highlights && (
          <NoteListItemSummaryView
            revId={_rev || ''}
            body={body}
            highlights={highlights.bodyHighlights}
          />
        )}
      </NoteListItemLayout.Description>
    </NoteListItemLayout>
  )
}

export function registerAsNoteListItemView(env: Environment) {
  env.components.registerClass(
    SimpleNoteListItemView as React.ComponentType,
    'CustomNoteListItemView'
  )
}

export function unregisterAsNoteListItemView(env: Environment) {
  env.components.deleteClass(
    SimpleNoteListItemView as React.ComponentType,
    'CustomNoteListItemView'
  )
}
