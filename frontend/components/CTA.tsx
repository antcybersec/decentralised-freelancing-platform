'use client'

import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useState } from 'react'

export function CTA() {
  const [isConnected, setIsConnected] = useState(false)

  return (
    <section className="py-24 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="flex items-center justify-center mb-6">
            <Sparkles className="h-8 w-8 text-yellow-400 mr-3" />
            <h2 className="text-3xl md:text-4xl font-bold text-white">
              Ready to Transform Your Freelance Experience?
            </h2>
          </div>
          
          <p className="text-xl text-blue-100 mb-8 max-w-3xl mx-auto">
            Join the decentralized future of work. Secure, transparent, and efficient 
            freelance platform powered by blockchain technology.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            {isConnected ? (
              <Link
                href="/dashboard"
                className="btn btn-lg bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
              >
                Go to Dashboard
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => setIsConnected(true)}
                  className="btn btn-lg bg-white text-blue-600 hover:bg-gray-100 px-8 py-4 text-lg font-semibold rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Connect Wallet
                </button>
                <Link
                  href="/tasks"
                  className="btn btn-lg bg-transparent border-2 border-white text-white hover:bg-white hover:text-blue-600 px-8 py-4 text-lg font-semibold rounded-lg transition-all duration-300"
                >
                  Browse Tasks
                </Link>
              </div>
            )}
          </div>

          {/* Benefits list */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <h3 className="text-lg font-semibold text-white mb-2">
                For Freelancers
              </h3>
              <ul className="text-blue-100 text-sm space-y-1">
                <li>• Secure payment guarantees</li>
                <li>• Global client access</li>
                <li>• Build reputation system</li>
                <li>• No payment delays</li>
              </ul>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <h3 className="text-lg font-semibent text-white mb-2">
                For Employers
              </h3>
              <ul className="text-blue-100 text-sm space-y-1">
                <li>• Quality assurance</li>
                <li>• AI verification options</li>
                <li>• Transparent process</li>
                <li>• Dispute resolution</li>
              </ul>
            </div>
            
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <h3 className="text-lg font-semibold text-white mb-2">
                Platform Benefits
              </h3>
              <ul className="text-blue-100 text-sm space-y-1">
                <li>• Low platform fees</li>
                <li>• Multi-token support</li>
                <li>• Decentralized security</li>
                <li>• Global accessibility</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
