<?php
// Let's create an .hta file which runs natively on Windows using MSHTML/Trident engine
// and will write any error or success to a log file!
$hta = <<<'HTA'
<!DOCTYPE html>
<html>
<head>
  <HTA:APPLICATION ID="oHTA" APPLICATIONNAME="Diag" BORDER="none" SHOWINTASKBAR="no" WINDOWSTATE="minimize" />
  <script type="text/javascript">
    var fso = new ActiveXObject("Scripting.FileSystemObject");
    var logFile = fso.CreateTextFile("c:\\xampp\\htdocs\\challengers\\hta_log.txt", true);
    
    window.onerror = function(msg, url, line, col) {
      logFile.WriteLine("ERROR: " + msg + " at " + line + ":" + col);
      logFile.Close();
      window.close();
      return true;
    };
  </script>
  <script type="text/javascript" src="./seed_2014.js"></script>
  <script type="text/javascript">
    logFile.WriteLine("seed_2014 loaded");
  </script>
  <script type="text/javascript" src="./data.js"></script>
  <script type="text/javascript">
    logFile.WriteLine("data.js loaded");
  </script>
  <script type="text/javascript" src="./app.js"></script>
  <script type="text/javascript">
    logFile.WriteLine("app.js loaded successfully!");
    logFile.Close();
    window.close();
  </script>
</head>
<body>
</body>
</html>
HTA;

file_put_contents('c:/xampp/htdocs/challengers/challengers_app/test_diag.hta', $hta);
echo "Created test_diag.hta\n";
