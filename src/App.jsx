import KanbanBoard from './components/KanbanBoard'

const demoColumns = [
  {
    id: 'todo',
    title: 'Todo',
    tasks: [
      {
        id: 'survey',
        title: 'Collect renter feedback',
        description: 'Interview 5 renters to learn how they browse inventory.',
      },
      {
        id: 'pricing',
        title: 'Revisit pricing tiers',
        description: 'Model optional insurance add-ons for premium vehicles.',
      },
    ],
  },
  {
    id: 'progress',
    title: 'In Progress',
    tasks: [
      {
        id: 'auth',
        title: 'Merchant onboarding flow',
        description: 'Reduce required steps and clarify document upload rules.',
      },
      {
        id: 'notifications',
        title: 'Notification center',
        description: 'Consolidate booking, payout, and chat alerts in one hub.',
      },
    ],
  },
  {
    id: 'done',
    title: 'Done',
    tasks: [
      {
        id: 'search',
        title: 'Advanced vehicle filters',
        description: 'Launched beta filters for drivetrain, trim, and packages.',
      },
    ],
  },
]

function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-12 text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-cyan-300/70">Dashboard</p>
          <h1 className="mt-2 text-4xl font-semibold text-white md:text-5xl">Kanban Overview</h1>
          <p className="mt-3 max-w-2xl text-base text-slate-300">
            The reusable Kanban component below accepts any number of columns, their labels,
            and the list of tasks for each column. Plug in your own data to instantly adapt it
            to different teams or workflows.
          </p>
        </div>

        <KanbanBoard
          boardTitle="Product Workstream"
          columns={demoColumns}
          emptyMessage="Nothing scheduled here yet."
        />
      </div>
    </div>
  )
}

export default App