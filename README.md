# Decentralized Freelance Escrow Platform

A Web3 freelance platform where employers can post tasks, deposit crypto into an escrow smart contract, and freelancers receive payments automatically upon verified completion.

## Features

- 🔗 **Wallet Integration**: MetaMask & WalletConnect support
- 💰 **Multi-token Support**: ETH and ERC20 tokens
- 🔒 **Trustless Escrow**: Smart contract-based payments
- 🤖 **AI Verification**: Optional AI-powered task quality assessment
- 📊 **Reputation System**: Ratings, badges, and verified freelancer indicators
- 🔔 **Real-time Notifications**: Task updates, payments, and disputes
- 🎯 **Dual Dashboards**: Separate interfaces for employers and freelancers

## Tech Stack

### Frontend
- React 18 with TypeScript
- Next.js 14
- Tailwind CSS
- Web3Modal for wallet connection
- Ethers.js for blockchain interaction

### Backend
- Node.js with Express
- MongoDB for data persistence
- Socket.io for real-time notifications
- OpenAI API for AI verification

### Smart Contracts
- Solidity
- Hardhat development environment
- OpenZeppelin for security standards
- Deployed on Ethereum Goerli testnet

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   cd frontend && npm install
   cd ../backend && npm install
   cd ../contracts && npm install
   ```

2. **Set up environment variables**:
   - Copy `.env.example` to `.env` in each directory
   - Fill in your API keys and configuration

3. **Start development servers**:
   ```bash
   npm run dev
   ```

4. **Deploy smart contracts**:
   ```bash
   npm run compile
   npm run deploy
   ```

## Project Structure

```
├── frontend/          # React/Next.js frontend
├── backend/           # Node.js/Express API
├── contracts/         # Solidity smart contracts
├── docs/             # Documentation
└── scripts/          # Deployment and utility scripts
```

## Smart Contract Architecture

The platform uses a modular smart contract system:

- **EscrowContract**: Main escrow logic for holding and releasing funds
- **TaskManager**: Manages task lifecycle and verification
- **DisputeResolution**: Handles disputes and arbitration
- **TokenSupport**: Multi-token payment support

## Security Features

- ✅ Multi-signature verification for fund release
- ✅ Time-locked disputes with automatic resolution
- ✅ Upgradeable contracts with proper access controls
- ✅ Comprehensive event logging for transparency
- ✅ Protection against common attack vectors

## Deployment

### Frontend (Vercel)
```bash
cd frontend
vercel --prod
```

### Backend (Railway/Render)
```bash
cd backend
# Deploy to your preferred platform
```

### Smart Contracts (Ethereum Goerli)
```bash
cd contracts
npx hardhat run scripts/deploy.js --network goerli
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details
