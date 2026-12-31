import { execFile } from 'node:child_process'
import { serve } from './server.js'

try {
  const { url, close } = await serve()
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
  if (process.stdout.isTTY) console.log('16Vibes · Private launch link / 本机专用，请勿分享\n' + url + '\nCtrl+C · Stop local service / 停止本地服务')
  const command = process.platform === 'darwin' ? '/usr/bin/open' : process.platform === 'win32' ? 'rundll32.exe' : 'xdg-open'
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url]
  execFile(command, args, { timeout: 10000 }, err => {
    if (err && !process.stdout.isTTY) {
      close()
      console.error('Start 16Vibes in an interactive terminal. / 请从交互式终端启动 16Vibes。')
      process.exitCode = 1
    } else if (err) console.log('Open the link above in your browser. / 请在浏览器中打开上面的链接。')
  })
} catch {
  console.error('Cannot start 16Vibes. Build and try again. / 启动失败，请重新构建后重试。')
  process.exitCode = 1
}
