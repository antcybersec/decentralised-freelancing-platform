'use client'

import { 
  DollarSign, 
  FileText, 
  Clock, 
  CheckCircle, 
  TrendingUp,
  Users 
} from 'lucide-react'

const stats = [
  {
    name: 'Total Earnings',
    value: '$2,450',
    change: '+12%',
    changeType: 'positive',
    icon: DollarSign,
  },
  {
    name: 'Active Tasks',
    value: '3',
    change: '+1',
    changeType: 'positive',
    icon: FileText,
  },
  {
    name: 'Completed Tasks',
    value: '24',
    change: '+3',
    changeType: 'positive',
    icon: CheckCircle,
  },
  {
    name: 'Pending Reviews',
    value: '2',
    change: '-1',
    changeType: 'negative',
    icon: Clock,
  },
  {
    name: 'Reputation Score',
    value: '4.8',
    change: '+0.2',
    changeType: 'positive',
    icon: TrendingUp,
  },
  {
    name: 'Clients Worked With',
    value: '12',
    change: '+2',
    changeType: 'positive',
    icon: Users,
  },
]

export function DashboardStats() {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6">
        Your Statistics
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <stat.icon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    {stat.name}
                  </p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    stat.changeType === 'positive'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {stat.change}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick insights */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-sm font-medium text-gray-900 mb-3">
          Quick Insights
        </h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Task completion rate</span>
            <span className="font-medium text-gray-900">96%</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Average rating</span>
            <span className="font-medium text-gray-900">4.8/5.0</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Response time</span>
            <span className="font-medium text-gray-900">2.3 hours</span>
          </div>
        </div>
      </div>
    </div>
  )
}
