using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace ChallengersDesktop
{
    internal static class Program
    {
        private static readonly Dictionary<string, string> MimeTypes = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            { ".html", "text/html; charset=utf-8" },
            { ".css", "text/css; charset=utf-8" },
            { ".js", "application/javascript; charset=utf-8" },
            { ".svg", "image/svg+xml" },
            { ".webmanifest", "application/manifest+json" },
            { ".json", "application/json; charset=utf-8" },
            { ".png", "image/png" },
            { ".jpg", "image/jpeg" },
            { ".jpeg", "image/jpeg" },
            { ".ico", "image/x-icon" }
        };

        [STAThread]
        private static int Main(string[] args)
        {
            if (args.Length > 0 && (args[0] == "--check" || args[0] == "--help"))
            {
                Console.WriteLine("Challenger's Sports Management Desktop Launcher");
                Console.WriteLine("Embedded resources: " + string.Join(", ", Assembly.GetExecutingAssembly().GetManifestResourceNames()));
                return 0;
            }

            try
            {
                string targetUrl = "http://localhost/challengers/challengers_app/";
                HttpListener listener = null;

                if (!IsXamppAppAvailable())
                {
                    int port = FindFreePort();
                    listener = new HttpListener();
                    listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
                    listener.Start();
                    targetUrl = "http://127.0.0.1:" + port + "/index.html";

                    Thread serverThread = new Thread(() => ServeLoop(listener))
                    {
                        IsBackground = true
                    };
                    serverThread.Start();
                }

                string browserPath = FindAppBrowser();
                if (!string.IsNullOrEmpty(browserPath))
                {
                    string profileDir = Path.Combine(
                        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                        "ChallengersApp",
                        "BrowserProfile"
                    );
                    Directory.CreateDirectory(profileDir);

                    ProcessStartInfo psi = new ProcessStartInfo
                    {
                        FileName = browserPath,
                        Arguments = string.Format(
                            "--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1280,820 --no-first-run --no-default-browser-check",
                            targetUrl,
                            profileDir
                        ),
                        UseShellExecute = false
                    };

                    using (Process proc = Process.Start(psi))
                    {
                        if (proc != null)
                        {
                            proc.WaitForExit();
                        }
                    }
                }
                else
                {
                    Process.Start(new ProcessStartInfo(targetUrl) { UseShellExecute = true });
                    if (listener != null)
                    {
                        MessageBox.Show(
                            "Challenger's is running at:\n" + targetUrl + "\n\nClick OK when you finish testing to stop the local app server.",
                            "Challenger's Desktop",
                            MessageBoxButtons.OK,
                            MessageBoxIcon.Information
                        );
                    }
                }

                if (listener != null && listener.IsListening)
                {
                    listener.Stop();
                }
                return 0;
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Unable to start Challenger's:\n" + ex.Message,
                    "Challenger's Error",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
                return 1;
            }
        }

        private static bool IsXamppAppAvailable()
        {
            try
            {
                HttpWebRequest req = (HttpWebRequest)WebRequest.Create("http://localhost/challengers/api.php?action=health");
                req.Timeout = 900;
                req.Method = "GET";
                using (HttpWebResponse resp = (HttpWebResponse)req.GetResponse())
                {
                    return resp.StatusCode == HttpStatusCode.OK;
                }
            }
            catch
            {
                return false;
            }
        }

        private static string FindAppBrowser()
        {
            string[] candidates = new[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google", "Chrome", "Application", "chrome.exe")
            };

            foreach (string path in candidates)
            {
                if (!string.IsNullOrEmpty(path) && File.Exists(path))
                {
                    return path;
                }
            }
            return null;
        }

        private static int FindFreePort()
        {
            TcpListener tcp = new TcpListener(IPAddress.Loopback, 0);
            tcp.Start();
            int port = ((IPEndPoint)tcp.LocalEndpoint).Port;
            tcp.Stop();
            return port;
        }

        private static void ServeLoop(HttpListener listener)
        {
            Assembly asm = Assembly.GetExecutingAssembly();
            while (listener.IsListening)
            {
                try
                {
                    HttpListenerContext ctx = listener.GetContext();
                    string relPath = ctx.Request.Url.AbsolutePath.TrimStart('/');
                    if (string.IsNullOrEmpty(relPath))
                    {
                        relPath = "index.html";
                    }

                    // Embedded resource names are prefixed only by filename when passed with /res:path,name
                    string fileName = Path.GetFileName(relPath);
                    using (Stream stream = asm.GetManifestResourceStream(fileName))
                    {
                        if (stream == null)
                        {
                            ctx.Response.StatusCode = 404;
                            byte[] notFound = Encoding.UTF8.GetBytes("Not found: " + fileName);
                            ctx.Response.OutputStream.Write(notFound, 0, notFound.Length);
                            ctx.Response.Close();
                            continue;
                        }

                        string ext = Path.GetExtension(fileName);
                        string mime;
                        if (!MimeTypes.TryGetValue(ext, out mime))
                        {
                            mime = "application/octet-stream";
                        }
                        ctx.Response.ContentType = mime;
                        ctx.Response.StatusCode = 200;
                        stream.CopyTo(ctx.Response.OutputStream);
                        ctx.Response.Close();
                    }
                }
                catch
                {
                    if (!listener.IsListening) break;
                }
            }
        }
    }
}
