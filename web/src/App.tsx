import { AddTaskForm } from '@/components/AddTaskForm'
import { TaskList } from '@/components/TaskList'

function App() {
  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto max-w-xl px-4 py-8">
        <header className="mb-6 space-y-4">
          <h1 className="text-2xl font-semibold text-foreground">Todo</h1>
          <AddTaskForm />
        </header>
        <TaskList />
      </main>
    </div>
  )
}

export default App
