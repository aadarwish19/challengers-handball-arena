<?php
$f = fopen('C:/Users/ASUS/.gemini/antigravity/brain/cd7a2e72-ef45-46b1-8cfd-e46c850c7d0c/.system_generated/logs/transcript_full.jsonl', 'r');
$num = 1;
while (($raw = fgets($f)) !== false) {
    if ($num === 2060) {
        $j = json_decode($raw, true);
        file_put_contents('c:/xampp/htdocs/challengers/orig_dashboard.txt', $j['tool_calls'][0]['args']['Target']);
        break;
    }
    $num++;
}
fclose($f);
echo "Exported orig_dashboard.txt\n";
