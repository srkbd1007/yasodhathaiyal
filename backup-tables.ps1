# backup-tables.ps1
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupDir = "backups"

# Create backup folder if doesn't exist
if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
}

Write-Host "=== YASODHA TAILORING BACKUP ===" -ForegroundColor Green
Write-Host "Starting backup at $timestamp" -ForegroundColor Yellow

# List of tables to backup
$tables = @("customers", "orders", "measurements", "payments", "expenses", "gallery", "shop_settings", "tutorials")

$supabaseUrl = "https://sdnuujcdcxeljancolte.supabase.co"
$supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnV1amNkY3hlbGphbmNvbHRlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY5OTgwMzMsImV4cCI6MjA5MjU3NDAzM30.wXKucP7r9N0GQAR781B2Tux_KtXsHfKnMc66V1kbPGo"

foreach ($table in $tables) {
    Write-Host "Backing up $table..."
    
    $url = "$supabaseUrl/rest/v1/$table?select=*"
    
    try {
        $response = Invoke-RestMethod -Uri $url -Headers @{
            "apikey" = $supabaseKey
            "Authorization" = "Bearer $supabaseKey"
        }
        
        $response | ConvertTo-Json -Depth 10 | Out-File "$backupDir/${timestamp}_${table}.json"
        Write-Host "  SUCCESS: $table backed up" -ForegroundColor Green
    }
    catch {
        Write-Host "  FAILED: $table - $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Backup completed! Files saved in: $backupDir" -ForegroundColor Green
Write-Host "Files:"
Get-ChildItem $backupDir | ForEach-Object { Write-Host "  - $($_.Name)" }