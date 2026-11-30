<?php
$app = file_get_contents('c:/xampp/htdocs/challengers/challengers_app/app.js');

$len = strlen($app);
$stack = [];
$line = 1;
$inString = false;
$strChar = '';
$escaped = false;
$inComment = false;
$commentType = '';

for ($i = 0; $i < $len; $i++) {
    $c = $app[$i];
    $next = ($i + 1 < $len) ? $app[$i + 1] : '';

    if ($c === "\n") $line++;

    if ($inComment) {
        if ($commentType === '//' && $c === "\n") $inComment = false;
        elseif ($commentType === '/*' && $c === '*' && $next === '/') {
            $inComment = false;
            $i++;
        }
        continue;
    }

    if ($inString) {
        if ($escaped) { $escaped = false; continue; }
        if ($c === '\\') { $escaped = true; continue; }
        if ($c === $strChar) { $inString = false; }
        continue;
    }

    if ($c === '/' && $next === '/') { $inComment = true; $commentType = '//'; $i++; continue; }
    if ($c === '/' && $next === '*') { $inComment = true; $commentType = '/*'; $i++; continue; }

    if ($c === '"' || $c === "'" || $c === '`') {
        $inString = true;
        $strChar = $c;
        $escaped = false;
        continue;
    }

    if ($c === '(' || $c === '[' || $c === '{') {
        $stack[] = [$c, $line, $i];
    } elseif ($c === ')' || $c === ']' || $c === '}') {
        if (empty($stack)) {
            echo "Unexpected closing '$c' at line $line (index $i)\n";
            echo "Context: " . substr($app, max(0, $i - 50), 100) . "\n";
            exit(1);
        }
        $top = array_pop($stack);
        $expected = ($top[0] === '(' ? ')' : ($top[0] === '[' ? ']' : '}'));
        if ($c !== $expected) {
            echo "Mismatched bracket: opened '{$top[0]}' at line {$top[1]}, but closed with '$c' at line $line (index $i)\n";
            echo "Context: " . substr($app, max(0, $i - 50), 100) . "\n";
            exit(1);
        }
    }
}

if (!empty($stack)) {
    echo "Unclosed brackets at end of file:\n";
    foreach ($stack as $s) {
        echo "Opened {$s[0]} at line {$s[1]}\n";
    }
} else {
    echo "All brackets, quotes and strings are perfectly balanced!\n";
}
