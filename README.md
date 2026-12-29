# Bemi

本机开发与验收工程。交接文件在 [handover](handover)，运行入口为 Web、Service 和 iOS。交接原型及其演示登录流程不会进入正式客户端。

## 运行

需要 Node.js 24、npm、coturn、Chrome，iOS 使用 Xcode 26。首次执行 `npm ci`、`npm run build`，依次在两个终端运行 `scripts/turn.sh` 和 `scripts/local.sh`。若 turnserver 未装到 PATH，可通过 TURNSERVER 指定其绝对路径。当前 Mac 本地验收使用 `.artifacts/bottles/runtime/turnserver`。

浏览器和新模拟器访问 [本机服务](http://127.0.0.1:49317)。Web 与 HTTP、WebSocket 同源。本机只监听回环地址，禁止将本机测试邮箱和允许回环中继的 coturn 配置用于外网。签名包已包含页面、脚本、字体及音效，业务请求默认访问设备自身的回环地址。跨设备前需部署可达的 HTTPS/WSS 服务，在打包终端指定 BEMI_SERVICE，另配可达的 TURN_URL、TURN_KEY_FILE 与真实发信配置。不要把证书或密钥值写入项目。

默认数据目录为用户主目录下的 .bemi，权限仅限当前用户。首次运行 `node Service/seed.mjs` 创建隔离测试空间，重复运行会拒绝覆盖。用 `node scripts/qa-mail.mjs` 在本机终端查看测试邮箱，登录发码后再次运行查看本地邮件。验证码一次有效、5 分钟过期。正式发信使用 SMTP_URL 和 MAIL_FROM。真实 StoreKit 1 交易需要 APPLE_KEY_FILE、APPLE_ROOTS、APPLE_KEY_ID、APPLE_ISSUER、APPLE_ENV 及相应环境的 Apple 配置，默认沙盒。正式环境还需 APPLE_APP_ID。当前工程仅使用指定测试包名，正式包名未提供。

## 验收与构建

- `npm test` 在临时 SQLite 数据库执行 HTTP、WebSocket、权限、账本回归。含实际 30 秒租约和呼叫超时。
- `scripts/verify.sh` 在本地两服务启动后执行构建、交接校验、服务测试、音效处理、TURN 双端传输、截图和语言测试。测试脚本使用隔离数据库、真实验证码与服务响应。比较页为 `.artifacts/evidence/compare.html`，需保留与交接图的相对目录。
- `node scripts/review.mjs` 对本地并排页筛选、解码所有首屏和滚动位置补图，生成九组缩略对照图。
- `node scripts/check-account.mjs` 只读统计本机测试账号预置情况和跨域记录。
- `node tests/ios.mjs 15` 与 `node tests/ios.mjs SE` 分别在已启动的同名专用模拟器上运行 XCTest。每次新建临时数据库，使用一次性邮箱注册、同意规则、填写资料，再从设置删除账号。首次准备时用 `xcrun simctl list devices` 核对名称为 Bemi 15 QA、Bemi SE QA，将各自的模拟器标识写入忽略目录 .artifacts/sim15、.artifacts/simSE。测试结束后重新运行安装脚本恢复正常本机服务地址。
- `scripts/build.sh` 构建模拟器和开发签名包，结果为 `.artifacts/Bemi.ipa`。使用本机已安装的 zww_dev 描述文件，签名材料均在仓外。
- `scripts/simulator.sh` 只操作 .artifacts/sim15 和 .artifacts/simSE 内指定且名称匹配的 Bemi 专属模拟器。禁止向安装有 Momeu 的真机 SE 覆盖安装。
- `python3 scripts/audit.py` 对 Git 索引重新做路径与内容扫描。所有验收截图、邮件、运行数据、描述文件和二进制包都留在仓外或 Git 忽略目录。

完整交付边界见 [完成报告](docs/完成报告.md)、[设计核对](docs/逐页验收.md) 和 [入口用例](docs/page-map.md)。
