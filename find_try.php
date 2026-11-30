<?php
$app = file_get_contents('c:/xampp/htdocs/challengers/challengers_app/app.js');
$tokens = token_get_all("<?php " . $app); // or parse JS try/catch manually

// Let's find all try blocks and check if they have catch or finally
preg_match_all('/\btry\s*\{/s', $app, $tryMatches, PREG_OFFSET_CAPTURE);
echo "Total try count: " . count($tryMatches[0]) . "\n";

foreach ($tryMatches[0] as $tm) {
    $offset = $tm[1];
    $line = substr_count(substr($app, 0, $offset), "\n") + 1;
    
    // Find the matching closing brace for this try block
    $braceCount = 0;
    $startBrace = strpos($app, '{', $offset);
    $endBrace = -1;
    $len = strlen($app);
    $inStr = false;
    $strCh = '';
    $esc = false;
    
    for ($i = $startBrace; $i < $len; $i++) {
        $c = $app[$i];
        if ($inStr) {
            if ($esc) { $esc = false; continue; }
            if ($c === '\\') { $esc = true; continue; }
            if ($c === $strCh) { $inStr = false; }
            continue;
        }
        if ($c === '"' || $c === "'" || $c === '`') {
            $inStr = true;
            $strCh = $c;
            continue;
        }
        if ($c === '{') $braceCount++;
        if ($c === '}') {
            $braceCount--;
            if ($braceCount === 0) {
                $endBrace = $i;
                break;
            }
        }
    }
    
    if ($endBrace !== -1) {
        // Look at what follows endBrace
        $following = trim(substr($app, $endBrace + 1, 50));
        if (!preg_match('/^(catch|finally)\b/', $following)) {
            echo "Try at line $line is NOT followed by catch/finally! Following: '$following'\n";
            echo "Context: " . substr($app, max(0, $offset - 100), 250) . "\n-------------------\n";
        }
    } else {
        echo "Try at line $line has unclosed brace!\n";
    }
}
