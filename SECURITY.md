# Security Considerations

## ⚠️ CRITICAL: Files That Must NEVER Be Committed

### 1. Environment Files with Real Credentials
- ❌ `.env`
- ❌ `.env.local`
- ❌ `.env.production`
- ❌ `backend/.env`
- ❌ `frontend/.env`

✅ **Safe to commit:**
- `.env.example`
- `.env.production.example`

### 2. API Keys and Secrets
- ❌ Any file containing `OPENAI_API_KEY`
- ❌ Database passwords
- ❌ JWT secrets
- ❌ Private keys (*.key, *.pem)

## 🔍 Issues Found in Current Codebase

### ⚠️ MEDIUM RISK: docker-compose.yml

**File:** `docker-compose.yml` (line 9)

```yaml
POSTGRES_PASSWORD: postgres  # ⚠️ Weak default password
```

**Risk:** Weak default password for local development.

**Recommendation:**
- For development: This is acceptable (local only)
- For production: Use `docker-compose.prod.yml` which uses `${POSTGRES_PASSWORD}` from environment

**Status:** ✅ SAFE - Production uses environment variables

### ⚠️ LOW RISK: .env.example

**File:** `backend/.env.example` (line 9)

```
POSTGRES_PASSWORD=postgres  # Example only
```

**Risk:** None - this is an example file showing the format.

**Status:** ✅ SAFE - Example files are meant to be committed

### ✅ GOOD PRACTICES FOUND

1. **All production secrets use environment variables:**
   ```python
   # backend/cache.py
   redis_client = redis.Redis(
       host=os.getenv("REDIS_HOST", "localhost"),  # ✅ Uses env var
   )

   # backend/rag/product_retrieval.py
   api_key=os.getenv("OPENAI_API_KEY")  # ✅ Uses env var
   ```

2. **Docker production setup uses environment injection:**
   ```yaml
   # docker-compose.prod.yml
   environment:
     - OPENAI_API_KEY=${OPENAI_API_KEY}  # ✅ From .env.production
     - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}  # ✅ From .env.production
   ```

3. **No hardcoded API keys found** in Python code ✅

## 📋 Pre-Commit Checklist

Before pushing to a public repository:

- [ ] ✅ `.gitignore` is present and includes `.env` files
- [ ] ✅ No `.env` files (except `.example`) in git history
- [ ] ✅ No `sk-*` (OpenAI keys) in any committed file
- [ ] ✅ No real passwords in docker-compose files
- [ ] ✅ All credentials use `os.getenv()` or `${ENV_VAR}`
- [ ] ✅ `.env.example` files have placeholder values only

## 🛡️ Additional Security Recommendations

### 1. For Production Deployment

```bash
# Generate strong passwords
openssl rand -base64 32

# Set in .env.production (never commit this file)
POSTGRES_PASSWORD=<generated-password>
OPENAI_API_KEY=sk-<your-real-key>
```

### 2. Git History Check

If you're about to push for the first time:

```bash
# Check for exposed secrets in git history
git log --all --full-history --source -- '*/.env'
git grep -i 'sk-' $(git rev-list --all)

# If secrets found, use git-filter-repo to remove
pip install git-filter-repo
git filter-repo --path .env --invert-paths
```

### 3. GitHub Secret Scanning

Once pushed to GitHub, enable:
- ✅ Secret scanning (Settings → Security → Code security)
- ✅ Dependabot alerts
- ✅ Code scanning (CodeQL)

### 4. Environment Variable Management

**Development:**
```bash
# Copy example and fill in real values
cp .env.example .env
nano .env  # Add your keys (this file is gitignored)
```

**Production:**
```bash
# Use secure secret management
# Option 1: Docker secrets
echo "sk-your-key" | docker secret create openai_api_key -

# Option 2: Kubernetes secrets
kubectl create secret generic api-keys \
  --from-literal=openai-api-key=sk-your-key

# Option 3: Environment variables (CI/CD)
export OPENAI_API_KEY=sk-your-key
```

### 5. Regular Security Audits

```bash
# Backend dependencies
cd backend/
pip install safety
safety check

# Frontend dependencies
cd frontend/
npm audit
npm audit fix

# Scan for secrets
npx secretlint "**/*"
```

## 🚨 What To Do If You Accidentally Commit Secrets

1. **DO NOT** just delete the file and commit again (secret stays in history)

2. **Immediately rotate the exposed credential:**
   - OpenAI API key: Regenerate at platform.openai.com
   - Database password: Change in production ASAP

3. **Remove from git history:**
   ```bash
   # Use BFG Repo-Cleaner
   java -jar bfg.jar --delete-files .env
   git reflog expire --expire=now --all
   git gc --prune=now --aggressive
   git push --force
   ```

4. **Notify team** if it's a shared repository

## ✅ Current Status: SAFE TO COMMIT

After reviewing the codebase:

- ✅ No hardcoded API keys found
- ✅ All credentials use environment variables
- ✅ `.gitignore` now includes all sensitive files
- ✅ Example files use placeholder values
- ✅ Production config requires external environment variables

**The repository is SAFE to push to a public GitHub repo.**

## 📚 References

- [GitHub Secret Scanning](https://docs.github.com/en/code-security/secret-scanning)
- [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_CheatSheet.html)
- [.gitignore Best Practices](https://github.com/github/gitignore)
