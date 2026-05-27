# Git Quick Reference Card

## 🚀 Getting Started (One-Time Setup)

```powershell
# 1. Install Git from: https://git-scm.com/download/win

# 2. Configure Git (replace with your details)
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
git config --global init.defaultBranch main

# 3. Initialize repository in your project
cd "c:/Sagar/Bob Workspace/Commercial-Lines-Underwriting-Triage"
git init

# 4. Make first commit
git add .
git commit -m "Initial commit: Commercial Lines Underwriting Triage System"
```

---

## 📋 Daily Workflow

### Check Status
```powershell
git status                    # See what's changed
git log --oneline            # View recent commits
git diff                     # See unstaged changes
```

### Save Your Work
```powershell
# Stage changes
git add .                    # Stage all files
git add filename.js          # Stage specific file

# Commit changes
git commit -m "Brief description of changes"

# Push to remote (if configured)
git push
```

### Common Commit Message Patterns
```
feat: Add new feature
fix: Fix bug in validation
docs: Update documentation
refactor: Improve code structure
test: Add test cases
chore: Update dependencies
```

---

## 🌿 Branching

```powershell
# Create and switch to new branch
git checkout -b feature-name

# Switch between branches
git checkout main
git checkout feature-name

# List all branches
git branch

# Merge branch into current branch
git merge feature-name

# Delete branch
git branch -d feature-name
```

---

## 🔄 Working with Remote Repository

### First Time Setup (GitHub)
```powershell
# Add remote repository
git remote add origin https://github.com/USERNAME/REPO.git

# Push to remote
git branch -M main
git push -u origin main
```

### Regular Updates
```powershell
git pull                     # Get latest changes
git push                     # Send your changes
git fetch                    # Check for updates (no merge)
```

---

## ⏪ Undo Changes

```powershell
# Discard changes in working directory
git restore filename.js

# Unstage file (keep changes)
git restore --staged filename.js

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes) ⚠️
git reset --hard HEAD~1

# Revert a specific commit (creates new commit)
git revert COMMIT_HASH
```

---

## 🔍 Viewing History

```powershell
# View commit history
git log
git log --oneline
git log --graph --oneline --all

# View specific commit
git show COMMIT_HASH

# View file history
git log -- filename.js

# Search commits
git log --grep="search term"
```

---

## 🆘 Troubleshooting

### "Git is not recognized"
- Restart terminal after installing Git
- Or add Git to PATH manually

### "Permission denied"
- Set up SSH keys or use HTTPS with token
- Check: https://docs.github.com/en/authentication

### "Merge conflict"
```powershell
# 1. View conflicted files
git status

# 2. Edit files (look for <<<<<<, =======, >>>>>> markers)
# 3. After fixing:
git add resolved-file.js
git commit -m "Resolve merge conflict"
```

### "Failed to push"
```powershell
# Pull first, then push
git pull origin main --rebase
git push
```

---

## 📁 Your Project's Git Configuration

### Files Already Configured:
- ✅ `.gitignore` - Excludes data files, node_modules, logs
- ✅ `.gitattributes` - Ensures consistent line endings
- ✅ `.gitkeep` files - Preserves directory structure

### What Gets Committed:
- ✅ Source code (`.js`, `.html`, `.css`)
- ✅ Documentation (`.md` files)
- ✅ Configuration files
- ✅ Test samples
- ✅ Directory structure markers

### What Gets Ignored:
- ❌ `node_modules/`
- ❌ Data files in `data/submissions/` and `data/referral-tasks/`
- ❌ Log files
- ❌ IDE settings (`.vscode/`)
- ❌ MCP request files

---

## 🎯 Next Steps

1. **Install Git:** Download from https://git-scm.com/download/win
2. **Configure:** Set your name and email
3. **Initialize:** Run `git init` in your project
4. **First Commit:** Stage and commit all files
5. **Optional:** Create GitHub repo and push

📖 **Full Guide:** See `GIT-SETUP-GUIDE.md` for detailed instructions

---

**Quick Help:** `git --help` or `git COMMAND --help`