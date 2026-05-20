# Builds locally and deploys to EC2
param(
  [string]$StackName  = "SmoothBotStack",
  [string]$KeyFile    = "$env:USERPROFILE\.ssh\smooth-bot-key.pem",
  [string]$RemoteUser = "ec2-user",
  [string]$RemoteDir  = "/home/ec2-user/smooth-bot"
)
$ErrorActionPreference = "Stop"

# Resolve EC2 IP from CloudFormation
Write-Host "Getting EC2 IP from CloudFormation..." -ForegroundColor Cyan
$ip = (aws cloudformation describe-stacks `
  --stack-name $StackName `
  --query "Stacks[0].Outputs[?OutputKey=='PublicIP'].OutputValue" `
  --output text).Trim()

if (-not $ip -or $ip -eq "None") {
  Write-Error "Could not get EC2 IP. Have you run 'npm run infra:deploy' yet?"
  exit 1
}

if (-not (Test-Path $KeyFile)) {
  Write-Error "SSH key not found at $KeyFile. Run 'npm run setup-key' first."
  exit 1
}

$remote   = "${RemoteUser}@${ip}"
$sshOpts  = "-i", $KeyFile, "-o", "StrictHostKeyChecking=no"

# Build TypeScript
Write-Host "Building..." -ForegroundColor Cyan
Set-Location (Split-Path $PSScriptRoot -Parent)
& npm run build

# Ensure remote directory exists
& ssh @sshOpts $remote "mkdir -p $RemoteDir"

# Copy built output + config to EC2
Write-Host "Copying files to $ip..." -ForegroundColor Cyan
& scp @sshOpts -r "dist"                    "${remote}:${RemoteDir}/"
& scp @sshOpts    "package.json"            "${remote}:${RemoteDir}/"
& scp @sshOpts    "package-lock.json"       "${remote}:${RemoteDir}/"
& scp @sshOpts    ".env"                    "${remote}:${RemoteDir}/"

# Install production deps and restart PM2
Write-Host "Restarting bot on EC2..." -ForegroundColor Cyan
$cmd = "cd $RemoteDir && npm install --production --silent && " +
       "(pm2 restart smooth-bot 2>/dev/null || pm2 start dist/index.js --name smooth-bot) && pm2 save"
& ssh @sshOpts $remote $cmd

Write-Host "`nDone!  Bot is live at http://${ip}:5669" -ForegroundColor Green
