# Deployment Guide - Home Theater AI Consultant

## Production Deployment

This guide covers deploying the application using Docker Compose in production.

## Prerequisites

- Docker & Docker Compose installed
- OpenAI API key
- Minimum 4GB RAM, 20GB storage
- Ports 80, 5432, 6333, 6379, 8000 available

## Quick Start

### 1. Set Environment Variables

```bash
# Copy the example file
cp .env.production.example .env.production

# Edit with your values
nano .env.production
```

Required variables:
- `OPENAI_API_KEY` - Your OpenAI API key
- `POSTGRES_PASSWORD` - Secure password for PostgreSQL

### 2. Start Services

```bash
# Start all services in production mode
docker-compose -f docker-compose.prod.yml up -d

# Check service status
docker-compose -f docker-compose.prod.yml ps
```

### 3. Initialize Database

```bash
# Wait for services to be healthy (30-60 seconds)
docker-compose -f docker-compose.prod.yml logs -f postgres

# Initialize database schema
docker-compose -f docker-compose.prod.yml exec backend python init_db.py
```

### 4. Ingest Product Data (Optional)

```bash
# Ingest product catalog to Qdrant
docker-compose -f docker-compose.prod.yml exec backend python rag/product_ingestion.py
```

### 5. Verify Deployment

```bash
# Check backend health
curl http://localhost:8000/health

# Check frontend
curl http://localhost:80

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

Application should be available at `http://localhost`

## Service Architecture

### Services

1. **Frontend** (Port 80)
   - Nginx serving React SPA
   - Proxies API/WebSocket to backend

2. **Backend** (Port 8000)
   - FastAPI with multi-agent system
   - WebSocket for real-time consultation
   - 2 workers (configurable)

3. **PostgreSQL** (Port 5432)
   - Room configuration storage
   - Session persistence

4. **Qdrant** (Port 6333, 6334)
   - Vector database for product RAG
   - Acoustic knowledge retrieval

5. **Redis** (Port 6379)
   - Cache for product searches
   - Session state management

## Performance Optimization

### Backend Optimizations

1. **Redis Caching**
   - Product searches cached for 30 minutes
   - Recommendations cached for 1 hour
   - Automatic cache invalidation

2. **Connection Pooling**
   - PostgreSQL: 10 connections, 20 max overflow
   - Pre-ping enabled for connection health

3. **Uvicorn Workers**
   - Default: 2 workers
   - Increase based on CPU cores: `--workers 4`

### Frontend Optimizations

1. **Asset Compression**
   - Gzip enabled in Nginx
   - Static assets cached for 1 year

2. **Code Splitting**
   - Lazy loading for 3D components
   - Route-based splitting

3. **Canvas Performance**
   - Debounced updates (100ms)
   - Batch rendering disabled during operations

## Monitoring

### Health Checks

```bash
# Backend health
curl http://localhost:8000/health

# PostgreSQL
docker-compose -f docker-compose.prod.yml exec postgres pg_isready

# Redis
docker-compose -f docker-compose.prod.yml exec redis redis-cli ping

# Qdrant
curl http://localhost:6333/collections
```

### Logs

```bash
# All services
docker-compose -f docker-compose.prod.yml logs -f

# Specific service
docker-compose -f docker-compose.prod.yml logs -f backend

# Last 100 lines
docker-compose -f docker-compose.prod.yml logs --tail=100 backend
```

### Resource Usage

```bash
# Container stats
docker stats

# Disk usage
docker system df
```

## Scaling

### Horizontal Scaling (Backend)

```yaml
# docker-compose.prod.yml
backend:
  deploy:
    replicas: 3  # Run 3 backend instances
```

### Vertical Scaling (Resources)

```yaml
backend:
  deploy:
    resources:
      limits:
        cpus: '2.0'
        memory: 4G
      reservations:
        cpus: '1.0'
        memory: 2G
```

## Backup & Recovery

### Database Backup

```bash
# Backup PostgreSQL
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U postgres hometheater > backup.sql

# Restore
docker-compose -f docker-compose.prod.yml exec -T postgres psql -U postgres hometheater < backup.sql
```

### Qdrant Backup

```bash
# Create snapshot
curl -X POST "http://localhost:6333/collections/products/snapshots"

# Download snapshot
curl -o products_snapshot.tar "http://localhost:6333/collections/products/snapshots/{snapshot_name}"
```

## Troubleshooting

### Backend Won't Start

```bash
# Check logs
docker-compose -f docker-compose.prod.yml logs backend

# Common issues:
# 1. Missing OPENAI_API_KEY
# 2. Database not ready (wait 30s after postgres start)
# 3. Port 8000 already in use
```

### Frontend 502 Bad Gateway

```bash
# Backend not running or not ready
docker-compose -f docker-compose.prod.yml ps backend

# Check nginx logs
docker-compose -f docker-compose.prod.yml logs frontend
```

### WebSocket Connection Failed

```bash
# Check nginx proxy configuration
docker-compose -f docker-compose.prod.yml exec frontend cat /etc/nginx/conf.d/default.conf

# Verify backend WebSocket endpoint
curl -i -N -H "Connection: Upgrade" -H "Upgrade: websocket" http://localhost:8000/ws/consultation
```

### Redis Connection Issues

```bash
# Check Redis health
docker-compose -f docker-compose.prod.yml exec redis redis-cli ping

# Clear all cache if needed
docker-compose -f docker-compose.prod.yml exec redis redis-cli FLUSHALL
```

### Out of Memory

```bash
# Check memory usage
docker stats

# Reduce workers or increase limits
# Edit docker-compose.prod.yml and restart
```

## Security Considerations

### Production Checklist

- [ ] Change default PostgreSQL password
- [ ] Use HTTPS (add reverse proxy like Traefik/Caddy)
- [ ] Set up firewall rules
- [ ] Enable rate limiting (Nginx)
- [ ] Rotate API keys regularly
- [ ] Enable Redis authentication
- [ ] Review CORS settings in backend
- [ ] Use secrets management (Docker Secrets/Vault)

### SSL/TLS Setup (Optional)

Using Caddy as reverse proxy:

```bash
# Install Caddy
curl https://getcaddy.com | bash -s personal

# Caddyfile
your-domain.com {
    reverse_proxy localhost:80
}

# Start Caddy (auto-provisions SSL)
caddy run
```

## Updating

```bash
# Pull latest changes
git pull

# Rebuild images
docker-compose -f docker-compose.prod.yml build

# Restart services
docker-compose -f docker-compose.prod.yml up -d

# Prune old images
docker image prune -f
```

## Stopping Services

```bash
# Stop all services
docker-compose -f docker-compose.prod.yml down

# Stop and remove volumes (WARNING: deletes data)
docker-compose -f docker-compose.prod.yml down -v
```

## Performance Benchmarks

**Target Metrics:**

- Backend response time: < 10s (full consultation)
- Product search: < 500ms
- WebSocket latency: < 100ms
- Frontend load time: < 2s
- 3D rendering: 60fps

**Load Testing:**

```bash
# Install Apache Bench
sudo apt-get install apache2-utils

# Test backend
ab -n 1000 -c 10 http://localhost:8000/health

# Expected: >100 req/sec
```

## Support

For issues:
1. Check logs first
2. Review troubleshooting section
3. Open GitHub issue with logs

## License

MIT
