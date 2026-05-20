# Downloads the SSH private key from AWS SSM after 'cdk deploy'
param(
  [string]$StackName = "SmoothBotStack",
  [string]$KeyFile   = "$env:USERPROFILE\.ssh\smooth-bot-key.pem"
)
$ErrorActionPreference = "Stop"

Write-Host "Looking up SSM parameter name from CloudFormation..." -ForegroundColor Cyan

$paramName = (aws cloudformation describe-stacks `
  --stack-name $StackName `
  --query "Stacks[0].Outputs[?OutputKey=='PrivateKeyParam'].OutputValue" `
  --output text).Trim()

if (-not $paramName -or $paramName -eq "None") {
  Write-Error "Could not find PrivateKeyParam output. Have you run 'npm run infra:deploy' yet?"
  exit 1
}

$sshDir = Split-Path $KeyFile -Parent
if (-not (Test-Path $sshDir)) {
  New-Item -ItemType Directory -Path $sshDir | Out-Null
}

Write-Host "Downloading key from SSM ($paramName)..." -ForegroundColor Cyan
$keyLines = aws ssm get-parameter `
  --name $paramName `
  --with-decryption `
  --query "Parameter.Value" `
  --output text

# PowerShell captures multi-line output as a string array; join with LF (not CRLF)
# because OpenSSH on Windows rejects PEM files with Windows line endings
$keyContent = ($keyLines -join "`n").Trim() + "`n"
[System.IO.File]::WriteAllText($KeyFile, $keyContent, [System.Text.Encoding]::ASCII)

Write-Host "Key saved to $KeyFile" -ForegroundColor Green
Write-Host "Run 'npm run deploy' to push the bot to EC2." -ForegroundColor Yellow
