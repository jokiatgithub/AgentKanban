import { useState, useEffect, useCallback } from 'react'
import { api } from './api/client'
import type { Agent, Task, Goal, Comment, Document, ActivityLog, TaskStatus, TaskUpdate } from './types'
import AgentBar from './components/AgentBar'
import GoalsPanel from './components/GoalsPanel'
import ActivityFeed from './components/ActivityFeed'
import KanbanBoard from './components/KanbanBoard'
import TaskDetailModal from './components/TaskDetailModal'
import GoalEditPanel from './components/GoalEditPanel'
import DocumentViewer from './components/DocumentViewer'

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function App() {
  // ============================================================
  // STATE: All the data we fetch from the API
  // ============================================================
  const [agents, setAgents] = useState<Agent[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [activityReferenceTime, setActivityReferenceTime] = useState(0)
  const [activeGoalCount, setActiveGoalCount] = useState(0)

  // ============================================================
  // STATE: UI filters and selections
  // ============================================================
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null)
  const [selectedGoal, setSelectedGoal] = useState<number | null>(null)
  const [goalsCollapsed, setGoalsCollapsed] = useState(false)
  const [activityCollapsed, setActivityCollapsed] = useState(false)

  // ============================================================
  // STATE: Modals and panels
  // ============================================================
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [taskComments, setTaskComments] = useState<Comment[]>([])
  const [taskDocuments, setTaskDocuments] = useState<Document[]>([])
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [creatingGoal, setCreatingGoal] = useState(false)
  const [viewingDocument, setViewingDocument] = useState<Document | null>(null)

  // ============================================================
  // STATE: Loading and errors
  // ============================================================
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // ============================================================
  // DATA FETCHING: Load all data from the API
  // ============================================================
  const fetchAll = useCallback(async () => {
    try {
      // Fetch agents, tasks, goals, and activity in parallel
      const [agentsData, tasksData, goalsData, activityData, dashData] = await Promise.all([
        api.getAgents(),
        api.getTasks(),
        api.getGoals(),
        api.getActivity({ limit: 100 }),
        api.getDashboard(),
      ])
      setAgents(agentsData)
      setTasks(tasksData)
      setGoals(goalsData)
      setActivities(activityData)
      setActivityReferenceTime(Date.now())
      setActiveGoalCount(dashData.active_goals)
      setError(null)
    } catch (err: unknown) {
      console.error('Failed to fetch data:', err)
      setError(getErrorMessage(err, 'Failed to connect to API'))
    } finally {
      setLoading(false)
    }
  }, [])

  // Fetch data on mount and auto-refresh every 30 seconds
  useEffect(() => {
    fetchAll()
    const interval = setInterval(fetchAll, 30000)
    return () => clearInterval(interval)
  }, [fetchAll])

  // ============================================================
  // FILTERED DATA: Apply agent and goal filters
  // ============================================================
  const filteredTasks = tasks.filter(task => {
    // Filter by selected agent
    if (selectedAgent && task.assigned_to !== selectedAgent) return false
    // Filter by selected goal
    if (selectedGoal && task.goal_id !== selectedGoal) return false
    return true
  })

  const filteredActivities = activities.filter(activity => {
    if (selectedAgent && activity.agent_id !== selectedAgent) return false
    return true
  })

  // ============================================================
  // TASK DETAIL: When a task is clicked, load its comments and docs
  // ============================================================
  const handleTaskClick = async (task: Task) => {
    setSelectedTask(task)
    try {
      const [comments, documents] = await Promise.all([
        api.getComments(task.id),
        api.getDocuments(task.id),
      ])
      setTaskComments(comments)
      setTaskDocuments(documents)
    } catch (err) {
      console.error('Failed to load task details:', err)
    }
  }

  const handleCloseTaskDetail = () => {
    setSelectedTask(null)
    setTaskComments([])
    setTaskDocuments([])
  }

  // ============================================================
  // TASK ACTIONS: Transition, update, comment
  // ============================================================
  const handleTransitionTask = async (taskId: number, status: TaskStatus, agentId: string) => {
    try {
      await api.transitionTask(taskId, status, agentId)
      await fetchAll() // Refresh all data
      // Refresh task detail if open
      if (selectedTask?.id === taskId) {
        const updated = await api.getTask(taskId)
        setSelectedTask(updated)
      }
    } catch (err: unknown) {
      alert(getErrorMessage(err, 'Failed to transition task'))
    }
  }

  const handleUpdateTask = async (taskId: number, updates: TaskUpdate) => {
    try {
      await api.updateTask(taskId, updates)
      await fetchAll()
      if (selectedTask?.id === taskId) {
        const updated = await api.getTask(taskId)
        setSelectedTask(updated)
      }
    } catch (err: unknown) {
      alert(getErrorMessage(err, 'Failed to update task'))
    }
  }

  const handleAddComment = async (taskId: number, content: string) => {
    try {
      await api.createComment(taskId, { agent_id: 'human', content, type: 'comment' })
      // Refresh comments
      const comments = await api.getComments(taskId)
      setTaskComments(comments)
      // Refresh activity
      const activityData = await api.getActivity({ limit: 100 })
      setActivities(activityData)
      setActivityReferenceTime(Date.now())
    } catch (err: unknown) {
      alert(getErrorMessage(err, 'Failed to add comment'))
    }
  }

  // ============================================================
  // GOAL ACTIONS: Create, edit, delete
  // ============================================================
  const handleSaveGoal = async (id: number | null, data: { title: string; description: string; status?: string }) => {
    try {
      if (id) {
        await api.updateGoal(id, data)
      } else {
        await api.createGoal({ title: data.title, description: data.description })
      }
      await fetchAll()
      setEditingGoal(null)
      setCreatingGoal(false)
    } catch (err: unknown) {
      alert(getErrorMessage(err, 'Failed to save goal'))
    }
  }

  const handleDeleteGoal = async (id: number) => {
    if (!confirm('Are you sure you want to delete this goal?')) return
    try {
      // The API doesn't have a delete endpoint, so we'll mark it completed
      await api.updateGoal(id, { status: 'completed' })
      await fetchAll()
    } catch (err: unknown) {
      alert(getErrorMessage(err, 'Failed to delete goal'))
    }
  }

  // ============================================================
  // AGENT SELECTION: Toggle filter
  // ============================================================
  const handleSelectAgent = (agentId: string | null) => {
    setSelectedAgent(prev => prev === agentId ? null : agentId)
  }

  const handleSelectGoal = (goalId: number | null) => {
    setSelectedGoal(prev => prev === goalId ? null : goalId)
  }

  // ============================================================
  // CREATE TASK: Placeholder for now
  // ============================================================
  const handleCreateTask = (status: TaskStatus) => {
    // TODO: Open a create task form
    alert(`Create task in ${status.replaceAll('_', ' ')} coming soon!`)
  }

  // ============================================================
  // LOADING STATE
  // ============================================================
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0f]">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-pulse">🐺</div>
          <div className="text-gray-400 text-sm">Loading HQ Dashboard...</div>
        </div>
      </div>
    )
  }

  // ============================================================
  // ERROR STATE
  // ============================================================
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#0a0a0f]">
        <div className="text-center max-w-md">
          <div className="text-4xl mb-4">⚠️</div>
          <div className="text-red-400 text-sm mb-2">Failed to connect</div>
          <div className="text-gray-500 text-xs mb-4">{error}</div>
          <button
            onClick={fetchAll}
            className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-500"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // ============================================================
  // MAIN LAYOUT: Agent bar → 3-panel view
  // ============================================================
  return (
    <div className="flex flex-col h-screen bg-[#0a0a0f] text-gray-200">
      {/* ---- Top: Header + Agent bar ---- */}
      <header className="flex items-center gap-3 px-4 py-2 border-b border-[#1e1e2e] bg-[#0d0d14] shrink-0">
        {/* Logo + Title */}
        <div className="flex items-center gap-2 shrink-0 mr-2">
          <span className="text-xl">🐺</span>
          <div>
            <div className="text-sm font-semibold text-white leading-tight">HQ Dashboard</div>
            <div className="text-[10px] text-gray-500 leading-tight">Agent Command</div>
          </div>
        </div>

        {/* Agent pills */}
        <AgentBar
          agents={agents}
          selectedAgent={selectedAgent}
          onSelectAgent={handleSelectAgent}
          activeGoals={activeGoalCount}
        />
      </header>

      {/* ---- Main content: 3 panels ---- */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Goals Panel */}
        <GoalsPanel
          goals={goals}
          tasks={tasks}
          agents={agents}
          selectedGoal={selectedGoal}
          onSelectGoal={handleSelectGoal}
          onEditGoal={setEditingGoal}
          onDeleteGoal={handleDeleteGoal}
          onCreateGoal={() => setCreatingGoal(true)}
          collapsed={goalsCollapsed}
          onToggleCollapse={() => setGoalsCollapsed(!goalsCollapsed)}
        />

        {/* Center: Activity Feed */}
        <ActivityFeed
          activities={filteredActivities}
          agents={agents}
          currentTime={activityReferenceTime}
          collapsed={activityCollapsed}
          onToggleCollapse={() => setActivityCollapsed(!activityCollapsed)}
        />

        {/* Right: Kanban Board (takes remaining space) */}
        <KanbanBoard
          tasks={filteredTasks}
          goals={goals}
          agents={agents}
          onTaskClick={handleTaskClick}
          onCreateTask={handleCreateTask}
        />
      </div>

      {/* ---- Modals & Overlays ---- */}

      {/* Task Detail Modal */}
      {selectedTask && (
        <TaskDetailModal
          key={`${selectedTask.id}:${selectedTask.updated_at}`}
          task={selectedTask}
          goals={goals}
          agents={agents}
          comments={taskComments}
          documents={taskDocuments}
          onClose={handleCloseTaskDetail}
          onTransition={handleTransitionTask}
          onUpdateTask={handleUpdateTask}
          onAddComment={handleAddComment}
          onViewDocument={setViewingDocument}
        />
      )}

      {/* Goal Edit Panel */}
      {(editingGoal || creatingGoal) && (
        <GoalEditPanel
          key={editingGoal ? `${editingGoal.id}:${editingGoal.updated_at}` : 'create-goal'}
          goal={editingGoal}
          onSave={handleSaveGoal}
          onClose={() => { setEditingGoal(null); setCreatingGoal(false) }}
        />
      )}

      {/* Document Viewer */}
      {viewingDocument && (
        <DocumentViewer
          document={viewingDocument}
          onClose={() => setViewingDocument(null)}
        />
      )}
    </div>
  )
}

export default App
