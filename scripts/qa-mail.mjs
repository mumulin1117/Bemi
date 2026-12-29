// 只在本机交互终端查看验收邮箱，禁止输出到流水线或验收日志。
import { readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
if (!process.stdout.isTTY) throw Error('请在交互终端运行')
const root = process.env.BEMI_HOME || join(homedir(), '.bemi')
const { email } = JSON.parse(readFileSync(join(root, 'qa.json')))
console.log('测试邮箱', email)
const path = join(root, 'mail', createHash('sha256').update(email).digest('hex') + '.eml')
if (!statSync(path, { throwIfNoEntry: false }) || Date.now() - statSync(path).mtimeMs >= 300000) {
  console.log('请在 Bemi 登录页面请求验证码后再运行')
} else console.log(readFileSync(path, 'utf8'))
