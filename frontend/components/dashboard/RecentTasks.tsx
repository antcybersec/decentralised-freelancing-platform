'use client'

import { useState } from 'react'
import Link from 'next/link'
import { 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  ArrowRight,
  DollarSign,
  Calendar
} from 'lucide-react'

const mockTasks = [
  {
    id: 1,
    title: 'React Frontend Development',
    description: 'Build a responsive dashboard with modern UI components',
    status: 'in_progress',
    amount: '$1,200',
    deadline: '2024-01-15',
    client: '0x1234...5678',
    type: 'freelancer'
  },
  {
    id: 2,
    title: 'Smart Contract Audit',
    description: 'Security audit for DeFi protocol',
    status: 'submitted',
    amount: '$2,500',
    deadline: '2024-01-20',
    client: '0x9876...5432',
    type: 'freelancer'
  },
  {
    id: 3,
    title: 'UI/UX Design for Mobile App',
    description: 'Create wireframes and high-fidelity designs',
    status: 'pending',
    amount: '$800',
    deadline: '2024-01-25',
    client: '0x4567...8901',
    type: 'employer'
  },
  {
    id: 4,
    title: 'Content Writing for Blog',
    description: 'Write 10 technical articles about blockchain',
    status: 'completed',
    amount: '$500',
    deadline: '2024-01-10',
    client: '0x2345...6789',
    type: 'freelancer'
  }
]

const statusConfig = {
  pending: {
    icon: Clock,
    label: 'Pending',
    color: 'text-yellow-600 bg-yellow-100'
  },
  in_progress: {
    icon: Clock,
    label: 'In Progress',
    color: 'text-blue-600 bg-blue-100'
  },
  submitted: {
    icon: AlertCircle,
    label: 'Submitted',
    color: 'text-purple-600 bg-purple-100'
  },
  completed: {
    icon: CheckCircle,
    label: 'Completed',
    color: 'text-green-600 bg-green-100'
  }
}

export function RecentTasks() {
  const [activeTab, setActiveTab] = useState('all')

  const filteredTasks = mockTasks.filter(task => {
    if (activeTab === 'all') return true
    if (activeTab === 'my_tasks') return task.type === 'freelancer'
    if (activeTab === 'posted_tasks') return task.type === 'employer'
    return task.status === activeTab
  })

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Recent Tasks
          </h2>
          <Link
            href="/tasks"
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            View all
          </Link>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex space-x-1 bg-gray-100 rounded-lg p-1">
          {[
            { id: 'all', label: 'All Tasks' },
            { id: 'my_tasks', label: 'My Tasks' },
            { id: 'posted_tasks', label: 'Posted Tasks' },
            { id: 'pending', label: 'Pending' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No tasks found
            </h3>
            <p className="text-gray-600 mb-4">
              {activeTab === 'all' 
                ? 'You don\'t have any tasks yet.'
                : 'No tasks match your current filter.'
              }
            </p>
            <Link
              href="/tasks"
              className="btn btn-primary btn-sm"
            >
              Browse Tasks
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTasks.map((task) => {
              const status = statusConfig[task.status as keyof typeof statusConfig]
              const StatusIcon = status.icon

              return (
                <div
                  key={task.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-sm font-medium text-gray-900">
                          {task.title}
                        </h3>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {status.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">
                        {task.description}
                      </p>
                      <div className="flex items-center space-x-4 text-xs text-gray-500">
                        <div className="flex items-center space-x-1">
                          <DollarSign className="h-3 w-3" />
                          <span>{task.amount}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>Due {task.deadline}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <span>Client: {task.client}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-4">
                      <button className="p-1 text-gray-400 hover:text-gray-600">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button className="p-1 text-gray-400 hover:text-gray-600">
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
