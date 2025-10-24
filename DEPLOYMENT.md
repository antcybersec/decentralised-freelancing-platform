# Deployment Guide

This guide covers deploying the Decentralized Freelance Escrow Platform to various environments.

## Prerequisites

### Required Services
- **MongoDB**: Database for storing user data, tasks, and application state
- **Redis**: Caching and session storage
- **Ethereum/Polygon RPC**: Blockchain network access
- **OpenAI API**: AI verification services
- **Cloudinary**: File storage (optional)

### Required Environment Variables

#### Backend (.env)
```bash
# Server Configuration
PORT=5000
NODE_ENV=production

# Database
MONGODB_URI=mongodb://username:password@host:port/database
REDIS_URL=redis://host:port

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=7d

# Blockchain
ETHEREUM_RPC_URL=https://goerli.infura.io/v3/YOUR_INFURA_KEY
POLYGON_RPC_URL=https://polygon-mumbai.infura.io/v3/YOUR_INFURA_KEY
ESCROW_CONTRACT_ADDRESS=0x...
REPUTATION_CONTRACT_ADDRESS=0x...

# AI Verification
OPENAI_API_KEY=your_openai_api_key

# File Storage
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# CORS
CORS_ORIGIN=https://your-frontend-domain.com
```

#### Frontend (.env.local)
```bash
# API Configuration
NEXT_PUBLIC_API_URL=https://your-api-domain.com
NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_REPUTATION_CONTRACT_ADDRESS=0x...

# Blockchain Networks
NEXT_PUBLIC_ETHEREUM_RPC_URL=https://goerli.infura.io/v3/YOUR_INFURA_KEY
NEXT_PUBLIC_POLYGON_RPC_URL=https://polygon-mumbai.infura.io/v3/YOUR_INFURA_KEY

# Wallet Connection
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

## Deployment Methods

### 1. Docker Compose (Recommended for VPS/Dedicated Server)

#### Prerequisites
- Docker and Docker Compose installed
- Domain name with SSL certificate
- Server with at least 4GB RAM and 2 CPU cores

#### Steps
1. Clone the repository:
```bash
git clone https://github.com/your-username/decentralized-freelance-escrow.git
cd decentralized-freelance-escrow
```

2. Set up environment variables:
```bash
cp backend/env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Edit the files with your actual values
```

3. Deploy with Docker Compose:
```bash
# Make deployment script executable
chmod +x scripts/deploy.sh

# Deploy with Docker
DEPLOYMENT_METHOD=docker ./scripts/deploy.sh
```

4. Configure Nginx (if not using the included configuration):
```bash
# Copy nginx configuration
sudo cp nginx/nginx.conf /etc/nginx/nginx.conf
sudo nginx -t
sudo systemctl reload nginx
```

### 2. Vercel + Railway (Serverless)

#### Frontend (Vercel)
1. Install Vercel CLI:
```bash
npm install -g vercel
```

2. Deploy frontend:
```bash
cd frontend
vercel --prod
```

3. Set environment variables in Vercel dashboard:
- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_ESCROW_CONTRACT_ADDRESS`
- `NEXT_PUBLIC_REPUTATION_CONTRACT_ADDRESS`
- `NEXT_PUBLIC_ETHEREUM_RPC_URL`
- `NEXT_PUBLIC_POLYGON_RPC_URL`
- `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`

#### Backend (Railway)
1. Install Railway CLI:
```bash
npm install -g @railway/cli
```

2. Deploy backend:
```bash
cd backend
railway login
railway up
```

3. Set environment variables in Railway dashboard:
- `MONGODB_URI`
- `JWT_SECRET`
- `ETHEREUM_RPC_URL`
- `POLYGON_RPC_URL`
- `ESCROW_CONTRACT_ADDRESS`
- `REPUTATION_CONTRACT_ADDRESS`
- `OPENAI_API_KEY`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

### 3. Manual Deployment

#### Backend
1. Install dependencies:
```bash
cd backend
npm install
```

2. Build the application:
```bash
npm run build
```

3. Start the server:
```bash
npm start
```

#### Frontend
1. Install dependencies:
```bash
cd frontend
npm install
```

2. Build the application:
```bash
npm run build
```

3. Start the server:
```bash
npm start
```

## Smart Contract Deployment

### Prerequisites
- Node.js 18+
- Hardhat installed
- Private key with testnet ETH
- Infura/Alchemy API keys

### Steps
1. Install dependencies:
```bash
cd contracts
npm install
```

2. Set up environment variables:
```bash
cp env.example .env
# Edit .env with your values
```

3. Compile contracts:
```bash
npx hardhat compile
```

4. Run tests:
```bash
npx hardhat test
```

5. Deploy to Goerli:
```bash
npx hardhat run scripts/deploy.js --network goerli
```

6. Deploy to Polygon Mumbai:
```bash
npx hardhat run scripts/deploy.js --network mumbai
```

7. Verify contracts (optional):
```bash
npx hardhat verify --network goerli <CONTRACT_ADDRESS>
npx hardhat verify --network mumbai <CONTRACT_ADDRESS>
```

## Database Setup

### MongoDB
1. Create a MongoDB Atlas account or set up a local MongoDB instance
2. Create a database named `freelance-escrow`
3. Create collections:
   - `users`
   - `tasks`
   - `notifications`
   - `ratings`

### Redis
1. Set up Redis instance (local or cloud)
2. Configure connection string in environment variables

## SSL/HTTPS Setup

### Using Let's Encrypt
1. Install Certbot:
```bash
sudo apt install certbot python3-certbot-nginx
```

2. Obtain SSL certificate:
```bash
sudo certbot --nginx -d your-domain.com
```

3. Set up auto-renewal:
```bash
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## Monitoring and Logs

### Application Logs
```bash
# Docker Compose logs
docker-compose logs -f

# Individual service logs
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Database Monitoring
- MongoDB Atlas provides built-in monitoring
- Set up alerts for connection issues and performance

### Blockchain Monitoring
- Monitor contract events using services like The Graph
- Set up alerts for failed transactions

## Security Considerations

### Environment Variables
- Never commit `.env` files to version control
- Use different secrets for different environments
- Rotate secrets regularly

### Database Security
- Use strong passwords
- Enable authentication
- Restrict network access
- Regular backups

### Smart Contract Security
- Audit contracts before mainnet deployment
- Use multi-signature wallets for admin functions
- Implement proper access controls

## Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Check MongoDB connection
mongosh "mongodb://username:password@host:port/database"

# Check Redis connection
redis-cli ping
```

#### Blockchain Connection Issues
```bash
# Test RPC endpoints
curl -X POST -H "Content-Type: application/json" \
  --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
  YOUR_RPC_URL
```

#### Frontend Build Issues
```bash
# Clear Next.js cache
rm -rf .next
npm run build
```

#### Backend Issues
```bash
# Check Node.js version
node --version

# Check dependencies
npm audit
npm audit fix
```

## Performance Optimization

### Frontend
- Enable Next.js image optimization
- Use CDN for static assets
- Implement proper caching headers

### Backend
- Use Redis for caching
- Implement rate limiting
- Optimize database queries
- Use connection pooling

### Database
- Create proper indexes
- Monitor query performance
- Regular maintenance

## Backup Strategy

### Database Backups
```bash
# MongoDB backup
mongodump --uri="mongodb://username:password@host:port/database" --out=backup/

# Restore from backup
mongorestore --uri="mongodb://username:password@host:port/database" backup/
```

### Smart Contract Backups
- Store contract source code and ABI
- Keep deployment scripts and addresses
- Document all contract interactions

## Scaling Considerations

### Horizontal Scaling
- Use load balancers for multiple backend instances
- Implement database sharding
- Use CDN for static assets

### Vertical Scaling
- Monitor resource usage
- Upgrade server specifications as needed
- Optimize application performance

## Maintenance

### Regular Tasks
- Update dependencies
- Monitor security vulnerabilities
- Backup databases
- Review and rotate secrets
- Monitor blockchain network status

### Updates
- Test updates in staging environment
- Use blue-green deployment for zero downtime
- Monitor application health after updates
