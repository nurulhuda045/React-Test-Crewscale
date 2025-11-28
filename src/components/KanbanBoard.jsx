import { useEffect, useMemo, useRef, useState } from 'react'

const normalizeColumns = (columns = []) =>
  (Array.isArray(columns) ? columns : []).map((column, index) => {
    const tasks = Array.isArray(column?.tasks) ? column.tasks : []
    return {
      id: column?.id ?? column?.title ?? `column-${index}`,
      title: column?.title ?? `Column ${index + 1}`,
      subtitle: column?.subtitle,
      tasks: tasks.map((task, taskIndex) => ({
        id: task?.id ?? `${column?.id ?? index}-task-${taskIndex}`,
        title: task?.title ?? 'Untitled task',
        description: task?.description ?? '',
      })),
    }
  })

const loadPersistedBoard = (key, fallback) => {
  if (typeof window === 'undefined') return null
  try {
    const storedValue = window.localStorage.getItem(key)
    if (!storedValue) return null
    const parsed = JSON.parse(storedValue)
    return normalizeColumns(parsed)
  } catch {
    return fallback ?? null
  }
}

const isTodoColumn = (columnTitle) => columnTitle?.trim().toLowerCase() === 'todo'

const KanbanBoard = ({
  columns = [],
  boardTitle,
  emptyMessage = 'No tasks yet.',
  className = '',
  onBoardChange,
  storageKey,
}) => {
  const derivedStorageKey = useMemo(
    () => storageKey || `kanban:${boardTitle ?? 'default'}`,
    [storageKey, boardTitle],
  )
  const initialColumns = useMemo(() => normalizeColumns(columns), [columns])
  const [boardData, setBoardData] = useState(() => initialColumns)
  const [drafts, setDrafts] = useState({})
  const [hasLoadedPersistedState, setHasLoadedPersistedState] = useState(false)
  const dragDataRef = useRef(null)

  useEffect(() => {
    const persisted = loadPersistedBoard(derivedStorageKey, initialColumns)
    if (persisted) {
      setBoardData(persisted)
    } else {
      setBoardData(initialColumns)
    }
    setHasLoadedPersistedState(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [derivedStorageKey])

  useEffect(() => {
    if (!hasLoadedPersistedState) return

    setBoardData((prev) => {
      const normalized = normalizeColumns(columns)
      const prevIds = prev.map((column) => column.id).join('|')
      const newIds = normalized.map((column) => column.id).join('|')
      if (prevIds === newIds) {
        return prev
      }
      return normalized
    })
  }, [columns, hasLoadedPersistedState])

  useEffect(() => {
    if (!hasLoadedPersistedState || typeof window === 'undefined') return
    try {
      window.localStorage.setItem(derivedStorageKey, JSON.stringify(boardData))
    } catch {
      // ignore persistence errors
    }
  }, [boardData, derivedStorageKey, hasLoadedPersistedState])

  useEffect(() => {
    setDrafts((prev) => {
      const next = { ...prev }
      boardData.forEach((column) => {
        if (!next[column.id]) {
          next[column.id] = { title: '', description: '' }
        }
      })
      return next
    })
  }, [boardData])

  const totalTasks = useMemo(
    () => boardData.reduce((count, column) => count + column.tasks.length, 0),
    [boardData],
  )

  const emitBoardChange = (nextBoard) => {
    if (typeof onBoardChange === 'function') {
      onBoardChange(nextBoard)
    }
  }

  const handleDragStart = (columnId, taskId) => {
    dragDataRef.current = { columnId, taskId }
  }

  const handleDragEnd = () => {
    dragDataRef.current = null
  }

  const handleDrop = (targetColumnId) => {
    const dragData = dragDataRef.current
    if (!dragData) return

    setBoardData((prev) => {
      const sourceColumnIndex = prev.findIndex((col) => col.id === dragData.columnId)
      const targetColumnIndex = prev.findIndex((col) => col.id === targetColumnId)
      if (sourceColumnIndex === -1 || targetColumnIndex === -1) {
        return prev
      }

      const sourceColumn = prev[sourceColumnIndex]
      const taskIndex = sourceColumn.tasks.findIndex((task) => task.id === dragData.taskId)
      if (taskIndex === -1) return prev

      const task = sourceColumn.tasks[taskIndex]
      const nextBoard = prev.map((column, index) => {
        if (index === sourceColumnIndex) {
          const updatedTasks = column.tasks.filter((_, idx) => idx !== taskIndex)
          return { ...column, tasks: updatedTasks }
        }
        if (index === targetColumnIndex) {
          return { ...column, tasks: [...column.tasks, task] }
        }
        return column
      })

      emitBoardChange(nextBoard)
      return nextBoard
    })

    dragDataRef.current = null
  }

  const createTaskId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
    return `task-${Date.now()}`
  }

  const handleDraftChange = (columnId, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [columnId]: {
        ...(prev[columnId] || { title: '', description: '' }),
        [field]: value,
      },
    }))
  }

  const handleAddTask = (columnId) => {
    const draft = drafts[columnId] || { title: '', description: '' }
    const trimmedTitle = draft.title.trim()
    if (!trimmedTitle) {
      return
    }

    setBoardData((prev) => {
      const nextBoard = prev.map((column) => {
        if (column.id !== columnId) return column
        const newTask = {
          id: createTaskId(),
          title: trimmedTitle,
          description: draft.description.trim(),
        }
        return { ...column, tasks: [...column.tasks, newTask] }
      })

      emitBoardChange(nextBoard)
      return nextBoard
    })

    setDrafts((prev) => ({
      ...prev,
      [columnId]: { title: '', description: '' },
    }))
  }

  if (!boardData.length) {
    return (
      <section
        className={`rounded-2xl bg-slate-900/60 p-8 text-center text-slate-300 shadow-2xl shadow-black/30 ring-1 ring-white/10 ${className}`}
      >
        <p>Configure at least one column to render the Kanban board.</p>
      </section>
    )
  }

  const gridStyle =
    boardData.length > 3
      ? { gridTemplateColumns: `repeat(${boardData.length}, minmax(16rem, 1fr))` }
      : undefined

  return (
    <section
      className={`rounded-3xl bg-slate-900/70 p-6 shadow-2xl shadow-black/40 ring-1 ring-white/10 backdrop-blur-lg ${className}`}
    >
      {boardTitle && (
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.4em] text-cyan-300/80">
              Kanban View
            </p>
            <h2 className="text-2xl font-semibold text-white md:text-3xl">{boardTitle}</h2>
          </div>
          <span className="inline-flex items-center rounded-full bg-cyan-500/20 px-4 py-1 text-sm font-medium text-cyan-100">
            {totalTasks} tasks
          </span>
        </header>
      )}

      <div className="overflow-x-auto pb-2">
        <div
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          style={gridStyle}
        >
          {boardData.map((column) => (
            <div
              key={column.id}
              className="flex min-w-[16rem] flex-col rounded-2xl bg-slate-900/80 p-4 shadow-inner shadow-black/40 ring-1 ring-white/10"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                handleDrop(column.id)
              }}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  {column.subtitle && (
                    <p className="text-xs uppercase tracking-wide text-slate-400">{column.subtitle}</p>
                  )}
                  <h3 className="text-lg font-semibold text-white">{column.title}</h3>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
                  {column.tasks.length}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-3">
                {column.tasks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/10 bg-slate-900/40 p-4 text-sm text-slate-400">
                    {emptyMessage}
                  </p>
                ) : (
                  column.tasks.map((task) => (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={() => handleDragStart(column.id, task.id)}
                      onDragEnd={handleDragEnd}
                      className="group cursor-grab rounded-2xl bg-gradient-to-br from-slate-800/90 to-slate-900/90 p-4 shadow-lg shadow-black/30 ring-1 ring-white/5 transition hover:-translate-y-1 hover:ring-cyan-400/40 active:cursor-grabbing"
                    >
                      <h4 className="text-sm font-semibold text-white">{task.title}</h4>
                      {task.description && (
                        <p className="mt-2 text-sm text-slate-300">{task.description}</p>
                      )}
                    </article>
                  ))
                )}
              </div>
              {isTodoColumn(column.title) && (
                <form
                  className="mt-4 space-y-3 rounded-2xl border border-white/5 bg-white/5 p-4 text-sm text-white/80"
                  onSubmit={(event) => {
                    event.preventDefault()
                    handleAddTask(column.id)
                  }}
                >
                  <p className="text-xs font-semibold uppercase tracking-widest text-slate-300">
                    Quick Add
                  </p>
                  <input
                    type="text"
                    placeholder="Task title"
                    value={drafts[column.id]?.title ?? ''}
                    onChange={(event) => handleDraftChange(column.id, 'title', event.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-1 focus:ring-cyan-400/60"
                  />
                  <textarea
                    placeholder="Optional description"
                    value={drafts[column.id]?.description ?? ''}
                    onChange={(event) =>
                      handleDraftChange(column.id, 'description', event.target.value)
                    }
                    rows={3}
                    className="w-full rounded-xl border border-white/10 bg-slate-900/70 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-1 focus:ring-cyan-400/60"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-cyan-500/80 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-cyan-500/40"
                    disabled={!drafts[column.id]?.title?.trim()}
                  >
                    Add Task
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default KanbanBoard

