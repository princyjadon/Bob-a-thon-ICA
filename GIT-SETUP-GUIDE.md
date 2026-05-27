# Git Repository Setup Guide

## Prerequisites: Install Git

Git is not currently installed on your system. Follow these steps to install it:

### Windows Installation

1. **Download Git for Windows:**
   - Visit: https://git-scm.com/download/win
   - Download the latest version (64-bit recommended)

2. **Run the Installer:**
   - Execute the downloaded `.exe` file
   - **Recommended settings during installation:**
     - Use Visual Studio Code as Git's default editor
     - Let Git decide the default branch name (will be `main`)
     - Git from the command line and also from 3rd-party software
     - Use bundled OpenSSH
     - Use the OpenSSL library
     - Checkout Windows-style, commit Unix-style line endings
     - Use MinTTY (the default terminal of MSYS2)
     - Default (fast-forward or merge)
     - Git Credential Manager
     - Enable file system caching
     - Enable symbolic links

3. **Verify Installation:**
   - Open a new PowerShell or Command Prompt window
   - Run: `git --version`
   - You should see something like: `git version 2.x.x`

---

## Step 1: Configure Git (First Time Setup)

After installing Git, configure your identity:

```powershell
# Set your name (will appear in commits)
git config --global user.name "Your Name"

# Set your email (will appear in commits)
git config --global user.email "your.email@example.com"

# Set default branch name to 'main'
git config --global init.defaultBranch main

# Optional: Set VS Code as default editor
git config --global core.editor "code --wait"

# Verify your configuration
git config --list
```

---

## Step 2: Initialize Git Repository

Navigate to your project directory and initialize Git:

```powershell
# Navigate to project directory (if not already there)
cd "c:/Sagar/Bob Workspace/Commercial-Lines-Underwriting-Triage"

# Initialize Git repository
git init

# Verify initialization
git status
```

---

## Step 3: Review .gitignore File

Your project already has a `.gitignore` file. Let's verify it contains the right exclusions:

**Current `.gitignore` should include:**
- `node_modules/` - Node.js dependencies
- `*.log` - Log files
- `.DS_Store` - macOS system files
- `Thumbs.db` - Windows thumbnail cache
- `.env` - Environment variables
- `data/submissions/*.json` - Submission data files
- `data/referral-tasks/*.json` - Referral task files

**Note:** The `.gitignore` is already configured to exclude data files while keeping the directory structure (`.gitkeep` files).

---

## Step 4: Stage and Commit Files

```powershell
# Add all files to staging area
git add .

# Check what will be committed
git status

# Create your first commit
git commit -m "Initial commit: Commercial Lines Underwriting Triage System"

# View commit history
git log --oneline
```

---

## Step 5: Create a Remote Repository (Optional)

If you want to push your code to GitHub, GitLab, or another Git hosting service:

### GitHub Setup:

1. **Create a GitHub account** (if you don't have one):
   - Visit: https://github.com/signup

2. **Create a new repository:**
   - Go to: https://github.com/new
   - Repository name: `Commercial-Lines-Underwriting-Triage`
   - Description: "Automated underwriting triage system for commercial insurance"
   - Choose: Private or Public
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
   - Click "Create repository"

3. **Connect your local repository to GitHub:**

```powershell
# Add remote repository (replace YOUR_USERNAME with your GitHub username)
git remote add origin https://github.com/YOUR_USERNAME/Commercial-Lines-Underwriting-Triage.git

# Verify remote was added
git remote -v

# Push your code to GitHub
git branch -M main
git push -u origin main
```

### Alternative: Use SSH instead of HTTPS

For better security and convenience:

```powershell
# Generate SSH key (if you don't have one)
ssh-keygen -t ed25519 -C "your.email@example.com"

# Copy the public key
cat ~/.ssh/id_ed25519.pub

# Add the key to GitHub:
# 1. Go to GitHub Settings > SSH and GPG keys
# 2. Click "New SSH key"
# 3. Paste your public key
# 4. Click "Add SSH key"

# Use SSH remote URL instead
git remote add origin git@github.com:YOUR_USERNAME/Commercial-Lines-Underwriting-Triage.git
```

---

## Step 6: Daily Git Workflow

### Making Changes:

```powershell
# Check status of your files
git status

# Stage specific files
git add filename.js

# Or stage all changes
git add .

# Commit with a descriptive message
git commit -m "Add feature: description of what you changed"

# Push to remote repository
git push
```

### Viewing History:

```powershell
# View commit history
git log

# View compact history
git log --oneline

# View changes in a specific commit
git show COMMIT_HASH

# View changes not yet staged
git diff

# View changes that are staged
git diff --cached
```

### Branching (for feature development):

```powershell
# Create a new branch
git branch feature-name

# Switch to the branch
git checkout feature-name

# Or create and switch in one command
git checkout -b feature-name

# List all branches
git branch

# Merge branch back to main
git checkout main
git merge feature-name

# Delete branch after merging
git branch -d feature-name
```

---

## Step 7: Project-Specific Git Practices

### Commit Message Conventions:

Use clear, descriptive commit messages:

```
feat: Add new validation rule for capacity limits
fix: Resolve issue with date parsing in submissions
docs: Update technical documentation
refactor: Simplify referral task creation logic
test: Add test cases for edge scenarios
chore: Update dependencies
```

### Recommended Branching Strategy:

- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/feature-name` - New features
- `bugfix/bug-description` - Bug fixes
- `hotfix/critical-fix` - Urgent production fixes

### What to Commit:

✅ **DO commit:**
- Source code files (`.js`, `.html`, `.css`)
- Configuration files (`.json`, `.gitignore`, `.gitattributes`)
- Documentation (`.md` files)
- Test files
- Directory structure markers (`.gitkeep`)

❌ **DON'T commit:**
- `node_modules/` directory
- Data files in `data/submissions/` and `data/referral-tasks/`
- Log files
- Environment-specific configuration (`.env`)
- IDE-specific files (already in `.gitignore`)

---

## Troubleshooting

### Issue: "Git is not recognized"
**Solution:** Restart your terminal/PowerShell after installing Git, or add Git to your PATH manually.

### Issue: "Permission denied (publickey)"
**Solution:** Set up SSH keys properly or use HTTPS authentication with a personal access token.

### Issue: "Failed to push some refs"
**Solution:** Pull the latest changes first: `git pull origin main --rebase`, then push again.

### Issue: "Merge conflicts"
**Solution:** 
```powershell
# View conflicted files
git status

# Edit files to resolve conflicts (look for <<<<<<, =======, >>>>>> markers)
# After resolving:
git add resolved-file.js
git commit -m "Resolve merge conflict"
```

---

## Quick Reference Commands

```powershell
# Status and information
git status                    # Check current status
git log --oneline            # View commit history
git diff                     # View unstaged changes

# Basic workflow
git add .                    # Stage all changes
git commit -m "message"      # Commit staged changes
git push                     # Push to remote

# Branching
git branch                   # List branches
git checkout -b new-branch   # Create and switch to branch
git merge branch-name        # Merge branch into current

# Undoing changes
git restore filename         # Discard changes in working directory
git restore --staged file    # Unstage file
git reset --soft HEAD~1      # Undo last commit (keep changes)
git reset --hard HEAD~1      # Undo last commit (discard changes)

# Remote operations
git remote -v                # View remote repositories
git pull                     # Fetch and merge from remote
git fetch                    # Fetch from remote (no merge)
```

---

## Next Steps

1. ✅ Install Git for Windows
2. ✅ Configure Git with your name and email
3. ✅ Initialize the repository (`git init`)
4. ✅ Review and verify `.gitignore`
5. ✅ Make your first commit
6. ⬜ (Optional) Create GitHub repository and push code
7. ⬜ Set up branch protection rules on GitHub
8. ⬜ Configure CI/CD pipelines (if needed)

---

## Additional Resources

- **Git Documentation:** https://git-scm.com/doc
- **GitHub Guides:** https://guides.github.com/
- **Git Cheat Sheet:** https://education.github.com/git-cheat-sheet-education.pdf
- **Interactive Git Tutorial:** https://learngitbranching.js.org/

---

## Support

If you encounter any issues:
1. Check the Troubleshooting section above
2. Review Git documentation
3. Search for specific error messages online
4. Ask for help with specific error details

---

**Last Updated:** 2026-05-25