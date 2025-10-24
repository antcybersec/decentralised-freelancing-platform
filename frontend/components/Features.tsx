import { 
  Shield, 
  Zap, 
  Users, 
  Brain, 
  DollarSign, 
  Globe, 
  Lock, 
  TrendingUp 
} from 'lucide-react'

const features = [
  {
    icon: Shield,
    title: 'Trustless Escrow',
    description: 'Smart contracts hold funds securely until work is completed and verified, eliminating the need for intermediaries.',
  },
  {
    icon: Zap,
    title: 'Instant Payments',
    description: 'Automatic payment release upon task completion with optional AI verification for quality assurance.',
  },
  {
    icon: Users,
    title: 'Global Marketplace',
    description: 'Connect with freelancers and clients worldwide without geographical restrictions or currency barriers.',
  },
  {
    icon: Brain,
    title: 'AI Verification',
    description: 'Optional AI-powered quality assessment for code, design, and content submissions to ensure high standards.',
  },
  {
    icon: DollarSign,
    title: 'Multi-Token Support',
    description: 'Pay and get paid in ETH, ERC-20 tokens, or other supported cryptocurrencies.',
  },
  {
    icon: Globe,
    title: 'Decentralized',
    description: 'Built on blockchain technology with no central authority controlling your funds or data.',
  },
  {
    icon: Lock,
    title: 'Secure & Transparent',
    description: 'All transactions are recorded on-chain with full transparency and immutability.',
  },
  {
    icon: TrendingUp,
    title: 'Reputation System',
    description: 'Build and maintain your reputation through ratings, badges, and verified achievements.',
  },
]

export function Features() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Why Choose Our Platform?
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Experience the future of freelance work with blockchain-powered security, 
            transparency, and efficiency.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-lg hover:border-blue-300 transition-all duration-300"
            >
              <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg mb-4 group-hover:bg-blue-200 transition-colors">
                <feature.icon className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {feature.title}
              </h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* CTA Section */}
        <div className="mt-16 text-center">
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8 border border-blue-200">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              Ready to Get Started?
            </h3>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Join thousands of freelancers and clients who are already using our 
              platform to work together securely and efficiently.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button className="btn btn-primary btn-lg">
                Start as Freelancer
              </button>
              <button className="btn btn-outline btn-lg">
                Post a Task
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
