param([Parameter(Mandatory)][string]$Data,[Parameter(Mandatory)][string]$Output)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$rph=Get-Content -LiteralPath $Data -Encoding utf8 -Raw | ConvertFrom-Json
$template=@{'1'='RPH TG.1 P.ISLAM TS 25.docx';'3'='RPH TG.3 P.ISLAM TS25.docx';'4'='RPH TG4 P ISLAM TS25.docx'}[[string]$rph.tingkatan]
if (!$template) { throw 'Template Tingkatan 1, 3 atau 4 diperlukan.' }
$source=Join-Path (Join-Path (Split-Path $PSScriptRoot) 'Rujukan') $template
$dest=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
if ((Test-Path -LiteralPath $dest) -or [IO.Path]::GetExtension($dest) -ne '.docx') { throw 'Masukkan nama fail DOCX baharu.' }
function P([string]$text) {
 $runs=foreach($line in ($text -split '\r?\n')) {
   $safe=[Security.SecurityElement]::Escape($line)
   "<w:r><w:rPr><w:rFonts w:ascii='Arial' w:hAnsi='Arial' w:cs='Arial'/><w:sz w:val='19'/><w:szCs w:val='19'/></w:rPr><w:t xml:space='preserve'>$safe</w:t></w:r>"
 }
 "<w:p><w:pPr><w:spacing w:before='0' w:after='0'/></w:pPr>$($runs -join '<w:r><w:br/></w:r>')</w:p>"
}
$fields=[ordered]@{
 'Minggu / Tarikh'="$($rph.minggu) | $($rph.tarikh)"
 'Tingkatan / Kelas'="$($rph.tingkatan) | $($rph.kelas)"
 'Kehadiran / Tempat PdP'="$($rph.kehadiran) | $($rph.tempat)"
 'Mata pelajaran / Masa'="Pendidikan Islam | $($rph.mula) hingga $($rph.tamat)"
 'Bidang / Tajuk'="$($rph.bidang) | $($rph.tajuk)"
 'Standard Kandungan'=$rph.sk
 'Standard Pembelajaran'=$rph.sp
 'Objektif pembelajaran'=$rph.objektif
 'Kriteria kejayaan'=$rph.kriteria
 'Ringkasan aktiviti PdP'=$rph.aktiviti
 'Aras / KBAT / PAK-21'="$($rph.aras) | $($rph.kbat) | $($rph.pak21)"
 'Pentaksiran / EMK / Nilai'="$($rph.pentaksiran) | $($rph.emk) | $($rph.nilai)"
 'BBM / Sumber'="$($rph.bbm) | $($rph.rujukan)"
 'Tahap penguasaan 1–6'="1 [ ]  2 [ ]  3 [ ]  4 [ ]  5 [ ]  6 [ ]    Dipilih $($rph.tp)"
 'Catatan / Tandatangan'=''
 'Refleksi'=$rph.refleksi
}
$rows=foreach($f in $fields.GetEnumerator()) {
 "<w:tr><w:trPr><w:cantSplit/></w:trPr><w:tc><w:tcPr><w:tcW w:w='2600' w:type='dxa'/><w:shd w:fill='DDEBF7'/></w:tcPr>$(P $f.Key)</w:tc><w:tc><w:tcPr><w:tcW w:w='8000' w:type='dxa'/></w:tcPr>$(P $f.Value)</w:tc></w:tr>"
}
Copy-Item -LiteralPath $source -Destination $dest
$z=[IO.Compression.ZipFile]::Open($dest,[IO.Compression.ZipArchiveMode]::Update)
try {
 $entry=$z.GetEntry('word/document.xml')
 $reader=[IO.StreamReader]::new($entry.Open())
 try { [xml]$doc=$reader.ReadToEnd() } finally { $reader.Dispose() }
 $ns=$doc.DocumentElement.NamespaceURI
 $body=$doc.GetElementsByTagName('body',$ns)[0]
 $sect=$body.SelectSingleNode("*[local-name()='sectPr']")
 if (!$sect) { throw 'Template tiada tetapan halaman.' }
 $headerRefs=@($sect.ChildNodes | Where-Object LocalName -eq 'headerReference')
 $defaultHeader=$headerRefs | Where-Object { $_.GetAttribute('type',$ns) -eq 'default' } | Select-Object -First 1
 $firstHeader=$headerRefs | Where-Object { $_.GetAttribute('type',$ns) -eq 'first' } | Select-Object -First 1
 $header=if($defaultHeader){$defaultHeader.CloneNode($true)}elseif($firstHeader){$firstHeader.CloneNode($true)}
 $body.RemoveAll()
 $section=$doc.CreateElement('w','sectPr',$ns)
 if($header){ [void]$header.SetAttribute('type',$ns,'default'); [void]$section.AppendChild($header) }
 $section.InnerXml += "<w:pgSz xmlns:w='$ns' w:w='11906' w:h='16838'/><w:pgMar xmlns:w='$ns' w:top='1550' w:right='650' w:bottom='600' w:left='650' w:header='720' w:footer='0' w:gutter='0'/>"
 $body.InnerXml="<w:tbl xmlns:w='$ns'><w:tblPr><w:tblW w:w='10600' w:type='dxa'/><w:tblLayout w:type='fixed'/><w:tblBorders><w:top w:val='single'/><w:left w:val='single'/><w:bottom w:val='single'/><w:right w:val='single'/><w:insideH w:val='single'/><w:insideV w:val='single'/></w:tblBorders></w:tblPr><w:tblGrid><w:gridCol w:w='2600'/><w:gridCol w:w='8000'/></w:tblGrid>$($rows -join '')</w:tbl>"
 [void]$body.AppendChild($section)
 $entry.Delete()
 $writer=[IO.StreamWriter]::new($z.CreateEntry('word/document.xml').Open(),[Text.UTF8Encoding]::new($false))
 try { $writer.Write($doc.OuterXml) } finally { $writer.Dispose() }
} finally { $z.Dispose() }
Write-Output $dest
