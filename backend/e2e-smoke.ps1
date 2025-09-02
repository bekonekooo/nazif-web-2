# ----- E2E SMOKE TEST -----
$ErrorActionPreference = "Stop"
function Json($o) { $o | ConvertTo-Json -Depth 8 }
$base = "http://localhost:4000"

Write-Host "==> Sağlık kontrolü $base/"
try {
  $root = Invoke-RestMethod -Uri "$base/" -Method Get
  Write-Host "   OK:" $root.msg
} catch {
  Write-Error "Backend ayakta değil. Ayrı terminalde 'npm run dev' çalışıyor olmalı."
  exit 1
}

Write-Host "==> Ürünleri çek"
$prods = @()
try { $prods = Invoke-RestMethod -Uri "$base/api/products" -Method Get } catch {}

if (-not $prods -or $prods.Count -eq 0) {
  Write-Host "   (Boş) Örnek ürün eklenecek…"
  try {
    Invoke-RestMethod -Uri "$base/api/auth/register" -Method Post -ContentType "application/json" -Body (Json @{
      name="Admin"; email="admin@test.com"; password="123456"
    }) | Out-Null
  } catch {}

  $backendPath = Split-Path -Parent $MyInvocation.MyCommand.Path
  Push-Location $backendPath
  node src/makeAdmin.js admin@test.com | Out-Null
  Pop-Location

  $admin = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  Invoke-RestMethod -Uri "$base/api/auth/admin/login" -Method Post -ContentType "application/json" -WebSession $admin -Body (Json @{
    email="admin@test.com"; password="123456"
  }) | Out-Null

  Invoke-RestMethod -Uri "$base/api/products" -Method Post -ContentType "application/json" -WebSession $admin -Body (Json @{
    name="Regresyon Model"; price=499; image="https://picsum.photos/seed/glass/800/600"; description="Auto"
  }) | Out-Null

  $prods = Invoke-RestMethod -Uri "$base/api/products" -Method Get
}

$id = $prods[0]._id
Write-Host "   ✔ Ürün hazır: $id"

Write-Host "==> Guest checkout (pending sipariş)"
$guestPayload = Json @{
  items = @(@{ productId = $id; quantity = 1 })
  buyer = @{ name="Guest"; email="guest@x.com"; address="İstanbul" }
}
$guestOrder = Invoke-RestMethod -Uri "$base/api/checkout/place-order" -Method Post -ContentType "application/json" -Body $guestPayload
Write-Host ("   ✔ Guest order: " + (Json $guestOrder))

Write-Host "==> Kullanıcı login + checkout"
try {
  Invoke-RestMethod -Uri "$base/api/auth/register" -Method Post -ContentType "application/json" -Body (Json @{
    name="Berkay"; email="berkay@test.com"; password="123456"
  }) | Out-Null
} catch {}

$userSess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/login" -Method Post -ContentType "application/json" -WebSession $userSess -Body (Json @{
  email="berkay@test.com"; password="123456"
}) | Out-Null

$userOrdersBefore = Invoke-RestMethod -Uri "$base/api/orders/my" -Method Get -WebSession $userSess
Write-Host ("   (Önce) Siparişlerim: " + ($userOrdersBefore.Count | ForEach-Object { $_ }))

$userPayload = Json @{
  items = @(@{ productId = $id; quantity = 2 })
  buyer = @{ name="Berkay"; email="berkay@test.com"; address="Ankara" }
}
$userOrder = Invoke-RestMethod -Uri "$base/api/checkout/place-order" -Method Post -ContentType "application/json" -WebSession $userSess -Body $userPayload
Write-Host ("   ✔ User order: " + (Json $userOrder))

$userOrdersAfter = Invoke-RestMethod -Uri "$base/api/orders/my" -Method Get -WebSession $userSess
Write-Host ("   (Sonra) Siparişlerim: " + ($userOrdersAfter.Count | ForEach-Object { $_ }))

Write-Host "==> Admin — siparişleri listele & durum güncelle"
$admin2 = New-Object Microsoft.PowerShell.Commands.WebRequestSession
Invoke-RestMethod -Uri "$base/api/auth/admin/login" -Method Post -ContentType "application/json" -WebSession $admin2 -Body (Json @{
  email="admin@test.com"; password="123456"
}) | Out-Null

$orders = Invoke-RestMethod -Uri "$base/api/orders" -Method Get -WebSession $admin2
if (-not $orders -or $orders.Count -eq 0) {
  Write-Error "Sistemde sipariş yok"
  exit 1
}
$someId = $orders[0]._id

$upd = Invoke-RestMethod -Uri "$base/api/orders/$someId" -Method Put -ContentType "application/json" -WebSession $admin2 -Body (Json @{
  status = "shipped"
})
Write-Host ("   ✔ Güncellendi: " + $upd._id + " -> " + $upd.status)

Write-Host "`n==> REGRESYON TAMAM ✔"
