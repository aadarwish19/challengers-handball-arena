<?php
$app = file_get_contents('c:/xampp/htdocs/challengers/challengers_app/app.js');
$lines = explode("\n", $app);
$total = count($lines);

$edge = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe';
if (!file_exists($edge)) $edge = 'C:\Program Files\Microsoft\Edge\Application\msedge.exe';

// Binary search to find where syntax breaks
$low = 100;
$high = $total;
$firstErrorLine = -1;

// Let's test a slice from line 0 to N wrapped in function test() { ... }
function testSlice($sliceLines, $edge) {
    $code = implode("\n", $sliceLines);
    $html = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><div id="res">OK</div><script>' .
            'window.onerror = function(m,u,l,c){ document.getElementById("res").innerText = "ERR: " + m + " line " + l; };' .
            '</script><script>' .
            '(function() {' . "\n" . $code . "\n" . '})();' .
            '</script></body></html>';
    file_put_contents('c:/xampp/htdocs/challengers/challengers_app/test_bin.html', $html);
    
    $cmd = '"' . $edge . '" --headless=new --disable-gpu --dump-dom "http://localhost/challengers/challengers_app/test_bin.html"';
    $out = shell_exec($cmd);
    if (strpos($out, 'ERR:') !== false) {
        preg_match('/ERR:\s*(.*?)(<\/div>|$)/', $out, $m);
        return $m[1] ?? 'ERR';
    }
    return 'OK';
}

echo "Testing full app.js...\n";
$fullRes = testSlice(array_slice($lines, 1, $total - 2), $edge);
echo "Full app body result: $fullRes\n";
