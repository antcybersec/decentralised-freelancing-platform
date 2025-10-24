'use client'

import { useState } from 'react'
import { 
  Bell, 
  CheckCircle, 
  AlertCircle, 
  Info, 
  X,
  DollarSign,
  Clock,
  User
} from 'lucide-react'

const mockNotifications = [
  {
    id: 1,
    type: 'payment',
    title: 'Payment Received',
    message: 'You received $1,200 for "React Frontend Development"',
    timestamp: '2 hours ago',
    read: false,
    icon: DollarSign,
    color: 'text-green-600 bg-green-100'
  },
  {
    id: 2,
    type: 'task',
    title: 'Task Submitted',
    message: 'Your task "Smart Contract Audit" has been submitted for review',
    timestamp: '4 hours ago',
    read: false,
    icon: CheckCircle,
    color: 'text-blue-600 bg-blue-100'
  },
  {
    id: 3,
    type: 'reminder',
    title: 'Deadline Reminder',
    message: 'Task "UI/UX Design" is due in 2 days',
    timestamp: '1 day ago',
    read: true,
    icon: Clock,
    color: 'text-orange-600 bg-orange-100'
  },
  {
    id: 4,
    type: 'rating',
    title: 'New Rating',
    message: 'You received a 5-star rating from a client',
    timestamp: '2 days ago',
    read: true,
    icon: User,
    color: 'text-purple-600 bg-purple-100'
  },
  {
    id: 5,
    type: 'system',
    title: 'System Update',
    message: 'New features added to the platform',
    timestamp: '3 days ago',
    read: true,
    icon: Info,
    color: 'text-gray-600 bg-gray-100'
  }
]

export function Notifications() {
  const [notifications, setNotifications] = useState(mockNotifications)
  const [showAll, setShowAll] = useState(false)

  const unreadCount = notifications.filter(n => !n.read).length
  const displayedNotifications = showAll ? notifications : notifications.slice(0, 3)

  const markAsRead = (id: number) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true }
          : notification
      )
    )
  }

  const markAllAsRead = () => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    )
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return DollarSign
      case 'task':
        return CheckCircle
      case 'reminder':
        return Clock
      case 'rating':
        return User
      default:
        return Info
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bell className="h-5 w-5 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">
              Notifications
            </h3>
            {unreadCount > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Mark all as read
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {displayedNotifications.length === 0 ? (
          <div className="text-center py-8">
            <Bell className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900 mb-2">
              No notifications
            </h4>
            <p className="text-gray-600">
              You're all caught up! Check back later for updates.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {displayedNotifications.map((notification) => {
              const Icon = getIcon(notification.type)
              
              return (
                <div
                  key={notification.id}
                  className={`flex items-start space-x-3 p-3 rounded-lg border transition-colors ${
                    notification.read 
                      ? 'bg-gray-50 border-gray-200' 
                      : 'bg-blue-50 border-blue-200'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${notification.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">
                          {notification.title}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {notification.timestamp}
                        </p>
                      </div>
                      {!notification.read && (
                        <button
                          onClick={() => markAsRead(notification.id)}
                          className="ml-2 p-1 text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {notifications.length > 3 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button
              onClick={() => setShowAll(!showAll)}
              className="w-full text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              {showAll ? 'Show less' : `Show all ${notifications.length} notifications`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
