import { 
  UserPlus, 
  FileText, 
  Shield, 
  CheckCircle, 
  DollarSign 
} from 'lucide-react'

const steps = [
  {
    icon: UserPlus,
    title: 'Connect Wallet',
    description: 'Connect your MetaMask or other Web3 wallet to get started.',
    step: '01'
  },
  {
    icon: FileText,
    title: 'Create or Accept Task',
    description: 'Employers post tasks with requirements, freelancers browse and accept.',
    step: '02'
  },
  {
    icon: Shield,
    title: 'Funds in Escrow',
    description: 'Payment is held securely in smart contract until work is completed.',
    step: '03'
  },
  {
    icon: CheckCircle,
    title: 'Submit & Verify',
    description: 'Freelancer submits work, employer reviews and approves.',
    step: '04'
  },
  {
    icon: DollarSign,
    title: 'Automatic Payment',
    description: 'Funds are automatically released to freelancer upon approval.',
    step: '05'
  }
]

export function HowItWorks() {
  return (
    <section className="py-24 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            How It Works
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Simple, secure, and transparent process for both freelancers and employers.
          </p>
        </div>

        <div className="relative">
          {/* Connection lines for desktop */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-0.5 bg-blue-200 transform -translate-y-1/2 z-0"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 relative z-10">
            {steps.map((step, index) => (
              <div
                key={index}
                className="text-center group"
              >
                <div className="relative mb-6">
                  <div className="w-16 h-16 bg-white rounded-full shadow-lg border-4 border-blue-100 flex items-center justify-center mx-auto group-hover:border-blue-300 group-hover:shadow-xl transition-all duration-300">
                    <step.icon className="h-8 w-8 text-blue-600" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {step.step}
                  </div>
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Additional info */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Shield className="h-6 w-6 text-green-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              Secure by Design
            </h4>
            <p className="text-gray-600 text-sm">
              Smart contracts ensure funds are only released when work is completed and verified.
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-6 w-6 text-purple-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">
              Quality Assurance
            </h4>
            <p className="text-gray-600 text-sm">
              Optional AI verification and peer review ensure high-quality deliverables.
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-6 w-6 text-yellow-600" />
            </div>
            <h4 className="text-lg font-semibent text-gray-900 mb-2">
              Fair Pricing
            </h4>
            <p className="text-gray-600 text-sm">
              Low platform fees and transparent pricing with no hidden costs.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
