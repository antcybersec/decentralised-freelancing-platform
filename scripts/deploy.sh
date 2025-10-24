#!/bin/bash

# Decentralized Freelance Escrow Platform Deployment Script
# This script deploys the entire platform to production

set -e

echo "🚀 Starting deployment of Decentralized Freelance Escrow Platform..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required environment variables are set
check_env_vars() {
    print_status "Checking environment variables..."
    
    required_vars=(
        "ETHEREUM_RPC_URL"
        "POLYGON_RPC_URL"
        "ESCROW_CONTRACT_ADDRESS"
        "REPUTATION_CONTRACT_ADDRESS"
        "OPENAI_API_KEY"
        "MONGODB_URI"
        "JWT_SECRET"
    )
    
    missing_vars=()
    for var in "${required_vars[@]}"; do
        if [ -z "${!var}" ]; then
            missing_vars+=("$var")
        fi
    done
    
    if [ ${#missing_vars[@]} -ne 0 ]; then
        print_error "Missing required environment variables:"
        printf '%s\n' "${missing_vars[@]}"
        exit 1
    fi
    
    print_success "All required environment variables are set"
}

# Install dependencies
install_dependencies() {
    print_status "Installing dependencies..."
    
    # Root dependencies
    if [ -f "package.json" ]; then
        npm install
    fi
    
    # Frontend dependencies
    if [ -d "frontend" ]; then
        print_status "Installing frontend dependencies..."
        cd frontend
        npm install
        cd ..
    fi
    
    # Backend dependencies
    if [ -d "backend" ]; then
        print_status "Installing backend dependencies..."
        cd backend
        npm install
        cd ..
    fi
    
    # Smart contracts dependencies
    if [ -d "contracts" ]; then
        print_status "Installing smart contract dependencies..."
        cd contracts
        npm install
        cd ..
    fi
    
    print_success "Dependencies installed successfully"
}

# Build smart contracts
build_contracts() {
    print_status "Building smart contracts..."
    
    if [ -d "contracts" ]; then
        cd contracts
        
        # Compile contracts
        print_status "Compiling smart contracts..."
        npx hardhat compile
        
        # Run tests
        print_status "Running smart contract tests..."
        npx hardhat test
        
        cd ..
        print_success "Smart contracts built and tested successfully"
    else
        print_warning "Contracts directory not found, skipping contract build"
    fi
}

# Deploy smart contracts
deploy_contracts() {
    print_status "Deploying smart contracts..."
    
    if [ -d "contracts" ]; then
        cd contracts
        
        # Deploy to Goerli testnet
        print_status "Deploying to Goerli testnet..."
        npx hardhat run scripts/deploy.js --network goerli
        
        # Deploy to Polygon Mumbai testnet
        print_status "Deploying to Polygon Mumbai testnet..."
        npx hardhat run scripts/deploy.js --network mumbai
        
        cd ..
        print_success "Smart contracts deployed successfully"
    else
        print_warning "Contracts directory not found, skipping contract deployment"
    fi
}

# Build frontend
build_frontend() {
    print_status "Building frontend..."
    
    if [ -d "frontend" ]; then
        cd frontend
        
        # Build Next.js application
        print_status "Building Next.js application..."
        npm run build
        
        cd ..
        print_success "Frontend built successfully"
    else
        print_warning "Frontend directory not found, skipping frontend build"
    fi
}

# Build backend
build_backend() {
    print_status "Building backend..."
    
    if [ -d "backend" ]; then
        cd backend
        
        # Run backend tests
        print_status "Running backend tests..."
        npm test
        
        cd ..
        print_success "Backend built and tested successfully"
    else
        print_warning "Backend directory not found, skipping backend build"
    fi
}

# Deploy with Docker
deploy_docker() {
    print_status "Deploying with Docker..."
    
    # Stop existing containers
    print_status "Stopping existing containers..."
    docker-compose down || true
    
    # Build and start containers
    print_status "Building and starting containers..."
    docker-compose up -d --build
    
    # Wait for services to be ready
    print_status "Waiting for services to be ready..."
    sleep 30
    
    # Check if services are running
    print_status "Checking service health..."
    if docker-compose ps | grep -q "Up"; then
        print_success "All services are running"
    else
        print_error "Some services failed to start"
        docker-compose logs
        exit 1
    fi
}

# Deploy to Vercel (Frontend)
deploy_vercel() {
    print_status "Deploying frontend to Vercel..."
    
    if [ -d "frontend" ] && command -v vercel &> /dev/null; then
        cd frontend
        
        # Deploy to Vercel
        vercel --prod --yes
        
        cd ..
        print_success "Frontend deployed to Vercel successfully"
    else
        print_warning "Vercel CLI not found or frontend directory not found, skipping Vercel deployment"
    fi
}

# Deploy to Railway (Backend)
deploy_railway() {
    print_status "Deploying backend to Railway..."
    
    if [ -d "backend" ] && command -v railway &> /dev/null; then
        cd backend
        
        # Deploy to Railway
        railway up --detach
        
        cd ..
        print_success "Backend deployed to Railway successfully"
    else
        print_warning "Railway CLI not found or backend directory not found, skipping Railway deployment"
    fi
}

# Run database migrations
run_migrations() {
    print_status "Running database migrations..."
    
    if [ -d "backend" ]; then
        cd backend
        
        # Run database seed script
        if [ -f "src/scripts/seed.js" ]; then
            print_status "Seeding database..."
            npm run seed
        fi
        
        cd ..
        print_success "Database migrations completed"
    else
        print_warning "Backend directory not found, skipping database migrations"
    fi
}

# Main deployment function
main() {
    echo "=========================================="
    echo "🚀 Decentralized Freelance Escrow Platform"
    echo "=========================================="
    
    # Check environment variables
    check_env_vars
    
    # Install dependencies
    install_dependencies
    
    # Build smart contracts
    build_contracts
    
    # Deploy smart contracts
    deploy_contracts
    
    # Build frontend
    build_frontend
    
    # Build backend
    build_backend
    
    # Run database migrations
    run_migrations
    
    # Choose deployment method
    case "${DEPLOYMENT_METHOD:-docker}" in
        "docker")
            deploy_docker
            ;;
        "vercel-railway")
            deploy_vercel
            deploy_railway
            ;;
        "local")
            print_status "Starting local development servers..."
            npm run dev
            ;;
        *)
            print_error "Invalid deployment method: $DEPLOYMENT_METHOD"
            print_status "Available methods: docker, vercel-railway, local"
            exit 1
            ;;
    esac
    
    print_success "🎉 Deployment completed successfully!"
    print_status "Frontend: http://localhost:3000"
    print_status "Backend API: http://localhost:5000"
    print_status "Database: MongoDB on port 27017"
}

# Run main function
main "$@"
