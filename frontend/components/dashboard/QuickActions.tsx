'use client'

import Link from 'next/link'
import { 
  Plus, 
  Search, 
  FileText, 
  MessageSquare, 
  Settings,
  TrendingUp,
  Shield,
  Users
} from 'lucide-react'

const actions = [
  {
    title: 'Post a Task',
    description: 'Create a new task for freelancers',
    icon: Plus,
    href: '/tasks/create',
    color: 'bg-blue-100 text-blue-600'
  },
  {
    title: 'Browse Tasks',
    description: 'Find tasks to work on',
    icon: Search,
    href: '/tasks',
    color: 'bg-green-100 text-green-600'
  },
  {
    title: 'View Messages',
    description: 'Check your conversations',
    icon: MessageSquare,
    href: '/messages',
    color: 'bg-purple-100 text-purple-600'
  },
  {
    title: 'Reputation',
    description: 'View your ratings and badges',
    icon: TrendingUp,
    href: '/reputation',
    color: 'bg-yellow-100 text-yellow-600'
  }
]

const quickStats = [
  {
    label: 'Active Tasks',
    value: '3',
    icon: FileText,
    color: 'text-blue-600'
  },
  {
    label: 'Pending Reviews',
    value: '2',
    icon: Shield,
    color: 'text-orange-600'
  },
  {
    label: 'New Messages',
    value: '5',
    icon: MessageSquare,
    color: 'text-green-600'
  }
]

export function QuickActions() {
  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Quick Actions
        </h3>
        <div className="grid grid-cols-1 gap-3">
          {actions.map((action, index) => (
            <Link
              key={index}
              href={action.href}
              className="flex items-center p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mr-3 ${action.color}`}>
                <action.icon className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-medium text-gray-900">
                  {action.title}
                </h4>
                <p className="text-xs text-gray-600">
                  {action.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Quick Stats */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Quick Stats
        </h3>
        <div className="space-y-3">
          {quickStats.map((stat, index) => (
            <div
              key={index}
              className="flex items-center justify-between"
            >
              <div className="flex items-center space-x-3">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                <span className="text-sm text-gray-600">
                  {stat.label}
                </span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {stat.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          💡 Pro Tip
        </h3>
        <p className="text-sm text-gray-700 mb-3">
          Complete your profile and add skills to get more relevant task recommendations.
        </p>
        <Link
          href="/profile"
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          Complete Profile →
        </Link>
      </div>
    </div>
  )
}
