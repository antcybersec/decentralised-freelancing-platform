import { TrendingUp, Users, DollarSign, Shield } from 'lucide-react'

const stats = [
  {
    icon: Users,
    value: '10,000+',
    label: 'Active Users',
    description: 'Freelancers and employers worldwide'
  },
  {
    icon: DollarSign,
    value: '$2.5M+',
    label: 'Total Volume',
    description: 'In secure escrow transactions'
  },
  {
    icon: Shield,
    value: '99.9%',
    label: 'Success Rate',
    description: 'Tasks completed successfully'
  },
  {
    icon: TrendingUp,
    value: '150+',
    label: 'Countries',
    description: 'Global reach and accessibility'
  }
]

export function Stats() {
  return (
    <section className="py-16 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
            Trusted by Thousands Worldwide
          </h2>
          <p className="text-lg text-gray-600">
            Join the growing community of freelancers and employers
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="text-center group hover:scale-105 transition-transform duration-300"
            >
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg transition-shadow">
                <stat.icon className="h-8 w-8 text-white" />
              </div>
              <div className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
                {stat.value}
              </div>
              <div className="text-lg font-semibold text-gray-700 mb-1">
                {stat.label}
              </div>
              <div className="text-sm text-gray-500">
                {stat.description}
              </div>
            </div>
          ))}
        </div>

        {/* Additional trust indicators */}
        <div className="mt-16 pt-8 border-t border-gray-200">
          <div className="text-center">
            <p className="text-sm text-gray-500 mb-6">
              Secured by industry-leading blockchain technology
            </p>
            <div className="flex flex-wrap justify-center items-center gap-8 opacity-60">
              <div className="text-sm font-semibold text-gray-400">
                Ethereum
              </div>
              <div className="text-sm font-semibold text-gray-400">
                Polygon
              </div>
              <div className="text-sm font-semibold text-gray-400">
                MetaMask
              </div>
              <div className="text-sm font-semibold text-gray-400">
                WalletConnect
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
