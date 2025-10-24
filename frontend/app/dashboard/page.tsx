'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { DashboardHeader } from '@/components/dashboard/DashboardHeader'
import { DashboardStats } from '@/components/dashboard/DashboardStats'
import { RecentTasks } from '@/components/dashboard/RecentTasks'
import { QuickActions } from '@/components/dashboard/QuickActions'
import { Notifications } from '@/components/dashboard/Notifications'

export default function Dashboard() {
  const [isConnected, setIsConnected] = useState(false)
  const [address, setAddress] = useState('')
  const router = useRouter()

  useEffect(() => {
    // Simulate wallet connection check
    const connected = localStorage.getItem('walletConnected') === 'true'
    const walletAddress = localStorage.getItem('walletAddress') || ''
    setIsConnected(connected)
    setAddress(walletAddress)
    
    if (!connected) {
      router.push('/')
    }
  }, [router])

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Please connect your wallet
          </h1>
          <p className="text-gray-600">
            You need to connect your wallet to access the dashboard.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back!
          </h1>
          <p className="text-gray-600 mt-2">
            Here's what's happening with your tasks and projects.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-8">
            <DashboardStats />
            <RecentTasks />
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <QuickActions />
            <Notifications />
          </div>
        </div>
      </main>
    </div>
  )
}
