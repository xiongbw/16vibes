import { windowsFolder } from './windowsFolder.js'
import { execFile } from 'node:child_process'
import { createInterface } from 'node:readline'
import { join } from 'node:path'

export type Pick = { kind: 'files' | 'folder'; terminal: boolean }
export type Picker = (options: Pick, signal: AbortSignal) => Promise<string[] | null | 'pickerTimeout'>

// Fixed programs only. No transcript name or browser string goes into a script.
export function dialog(platform: string, folder: boolean) {
  if (platform === 'darwin') {
    const script = [
      "ObjC.import('AppKit')", 'const app = $.NSApplication.sharedApplication',
      // The command-line host has no app window. Let the panel join the browser's Space.
      'app.setActivationPolicy($.NSApplicationActivationPolicyAccessory)',
      'const panel = $.NSOpenPanel.openPanel', 'panel.resolvesAliases = false',
      'panel.canChooseFiles = ' + !folder, 'panel.canChooseDirectories = ' + folder,
      'panel.allowsMultipleSelection = ' + !folder,
      'panel.collectionBehavior = $.NSWindowCollectionBehaviorMoveToActiveSpace | $.NSWindowCollectionBehaviorFullScreenAuxiliary',
      'panel.message = /^(zh)/i.test(ObjC.unwrap($.NSLocale.preferredLanguages.firstObject))',
      '  ? "按 Command + Shift + G 粘贴路径" : "Press Command + Shift + G to paste a path"',
      'app.activateIgnoringOtherApps(true)',
      'const response = Number(panel.runModal)', 'const paths = []',
      'if (response !== 0) {',
      '  if (response !== 1) throw Error("Unexpected panel response")',
      '  const urls = panel.URLs',
      '  if (!urls.count) throw Error("Missing selection")',
      '  for (let i = 0; i < urls.count; i++) paths.push(ObjC.unwrap(urls.objectAtIndex(i).path))',
      '}', 'JSON.stringify(paths)'
    ].join('\n')
    return { file: '/usr/bin/osascript', args: ['-l', 'JavaScript', '-e', script] }
  }
  if (platform === 'win32') {
    const script = [
      "$ErrorActionPreference='Stop'", '[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)',
      folder ? windowsFolder : [
        'Add-Type -AssemblyName System.Windows.Forms',
        '$d=New-Object Windows.Forms.OpenFileDialog; $d.Multiselect=$true; $d.DereferenceLinks=$false',
        'if ($d.ShowDialog() -eq "OK") { ConvertTo-Json -Compress -InputObject @($d.FileNames) } else { "[]" }'
      ].join('; ')
    ].join('; ')
    return { file: join(process.env.SystemRoot || 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe'),
      args: ['-NoProfile', '-NonInteractive', '-STA', '-Command', script] }
  }
  if (platform === 'linux') {
    // Use the native GTK dialog with JSON framing. A filename may contain any delimiter.
    const program = [
      'import gi, json', 'gi.require_version("Gtk", "3.0")', 'from gi.repository import Gtk',
      'dialog = Gtk.FileChooserNative.new(None, None, Gtk.FileChooserAction.' +
        (folder ? 'SELECT_FOLDER' : 'OPEN') + ', None, None)',
      'dialog.set_select_multiple(' + (folder ? 'False' : 'True') + ')',
      'dialog.set_local_only(True)',
      'print(json.dumps(dialog.get_filenames() if dialog.run() == Gtk.ResponseType.ACCEPT else []))'
    ].join('\n')
    return { file: '/usr/bin/python3', args: ['-I', '-c', program] }
  }
}

export async function terminalPaths(stdin: NodeJS.ReadableStream, stdout: NodeJS.WritableStream, signal: AbortSignal) {
  signal.throwIfAborted()
  const input = createInterface({ input: stdin, output: stdout, historySize: 0, signal })
  try {
    return await new Promise<string[]>(resolve => {
      // Ctrl+D closes readline without answering its pending question.
      input.once('close', () => resolve([]))
      input.once('SIGINT', () => { input.close(); process.emit('SIGINT', 'SIGINT') })
      input.question('Absolute path · 绝对路径 (Enter to cancel / 回车取消) > ', line => {
        // Explorer's Copy as path wraps the path in quotes. Never evaluate shell syntax.
        const path = line.replace(/^"(.+)"$/, '$1').replace(/^'(.+)'$/, '$1')
        resolve(path ? [path] : [])
      })
    })
  } finally { input.close(); stdin.pause() }
}

export const picker: Picker = async ({ kind, terminal }, signal) => {
  if (terminal) {
    if (!process.stdin.isTTY || !process.stdout.isTTY) return null
    return terminalPaths(process.stdin, process.stdout, signal)
  }
  const command = dialog(process.platform, kind === 'folder')
  if (!command) return null
  const deadline = AbortSignal.timeout(5 * 60_000)
  const stop = AbortSignal.any([signal, deadline])
  return new Promise(resolve => {
    execFile(command.file, command.args, { signal: stop, windowsHide: true, maxBuffer: 256 * 1024 },
      (err, stdout) => {
        if (err) return resolve(deadline.aborted && !signal.aborted ? 'pickerTimeout' : null)
        try {
          const paths: unknown = JSON.parse(stdout)
          resolve(Array.isArray(paths) && paths.every(p => typeof p === 'string' && p.length > 0) ? paths : null)
        } catch { resolve(null) }
      })
  })
}
