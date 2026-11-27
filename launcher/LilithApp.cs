// LilithApp.exe: opens lilith as a desktop app (desktop\server.mjs --open) without a console window.
// The server opens the app window, and quits on its own shortly after the last window closes.
// Build: csc /target:winexe /win32icon:..\lilith.ico /out:..\LilithApp.exe LilithApp.cs
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

static class LilithApp
{
    static string FindNode()
    {
        foreach (var dir in (Environment.GetEnvironmentVariable("PATH") ?? "").Split(';'))
        {
            try { var p = Path.Combine(dir.Trim().Trim('"'), "node.exe"); if (File.Exists(p)) return p; } catch { }
        }
        var hermes = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "hermes", "node", "node.exe");
        return File.Exists(hermes) ? hermes : null;
    }

    [STAThread]
    static void Main()
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string server = Path.Combine(dir, "desktop", "server.mjs");
        if (!File.Exists(server)) { MessageBox.Show("desktop\\server.mjs not found next to LilithApp.exe:\n" + dir, "Lilith"); return; }
        string node = FindNode();
        if (node == null) { MessageBox.Show("Node.js wasn't found. Install it from nodejs.org, then try again.", "Lilith"); return; }
        Process.Start(new ProcessStartInfo(node, "\"" + server + "\" --open")
        {
            WorkingDirectory = dir,
            UseShellExecute = false,
            CreateNoWindow = true,
        });
    }
}
