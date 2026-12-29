# Bemi 画板、状态和入口用例

164 张画板，163 个参考路由。202 为独立规则页。每行均需验有内容、空、加载、失败和返回。此表为预期，验收结果单独记录。

|编号与原图|模块|页面与状态|交接路由|入口、操作及预期|Figma|
|---|---|---|---|---|---|
|[001](../handover/01-设计/屏幕/001.png)|欢迎与登录注册|欢迎页 · 未勾选协议|?atlas=welcome-1|启动或退出登录 → 勾选协议解锁 Apple、邮箱 005 和注册 008，协议与隐私 → 177/178|[2:27](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-27)|
|[002](../handover/01-设计/屏幕/002.png)|欢迎与登录注册|欢迎页 · 已同意协议|?atlas=welcome-2|启动或退出登录 → 勾选协议解锁 Apple、邮箱 005 和注册 008，协议与隐私 → 177/178|[2:224](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-224)|
|[003](../handover/01-设计/屏幕/003.png)|欢迎与登录注册|登录方式 · 苹果与邮箱登录|?atlas=login-3|启动或退出登录 → 勾选协议解锁 Apple、邮箱 005 和注册 008，协议与隐私 → 177/178|[2:336](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-336)|
|[004](../handover/01-设计/屏幕/004.png)|欢迎与登录注册|登录方式 · 已同意协议|?atlas=login-4|启动或退出登录 → 勾选协议解锁 Apple、邮箱 005 和注册 008，协议与隐私 → 177/178|[2:420](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-420)|
|[005](../handover/01-设计/屏幕/005.png)|欢迎与登录注册|邮箱登录 · 空状态|?atlas=email-5|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:480](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-480)|
|[006](../handover/01-设计/屏幕/006.png)|欢迎与登录注册|邮箱登录 · 已填写，可继续|?atlas=email-6|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:563](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-563)|
|[007](../handover/01-设计/屏幕/007.png)|欢迎与登录注册|邮箱登录 · 邮箱格式错误|?atlas=email-7|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:628](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-628)|
|[008](../handover/01-设计/屏幕/008.png)|欢迎与登录注册|邮箱注册 · 空状态|?atlas=signup-8|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:696](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-696)|
|[009](../handover/01-设计/屏幕/009.png)|欢迎与登录注册|邮箱注册 · 已填写，可继续|?atlas=signup-9|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:760](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-760)|
|[010](../handover/01-设计/屏幕/010.png)|欢迎与登录注册|邮箱注册 · 邮箱格式错误|?atlas=signup-10|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:823](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-823)|
|[011](../handover/01-设计/屏幕/011.png)|欢迎与登录注册|账户找回 · 空状态|?atlas=recover-11|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:885](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-885)|
|[012](../handover/01-设计/屏幕/012.png)|欢迎与登录注册|账户找回 · 已填写，可继续|?atlas=recover-12|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:949](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-949)|
|[013](../handover/01-设计/屏幕/013.png)|欢迎与登录注册|账户找回 · 邮箱格式错误|?atlas=recover-13|登录 005、注册 008、找回 011 → 输入邮箱，格式错误原页提示，继续 → 验证 017/016/018|[2:1012](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1012)|
|[016](../handover/01-设计/屏幕/016.png)|欢迎与登录注册|邮箱验证 · 邮箱注册|?atlas=verify-16|发码 → 填六位，倒计时结束重发，错误留页，不存在转注册，成功 → 202/022/029|[2:1190](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1190)|
|[017](../handover/01-设计/屏幕/017.png)|欢迎与登录注册|邮箱验证 · 登录验证|?atlas=verify-17|发码 → 填六位，倒计时结束重发，错误留页，不存在转注册，成功 → 202/022/029|[2:1246](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1246)|
|[018](../handover/01-设计/屏幕/018.png)|欢迎与登录注册|邮箱验证 · 账户找回|?atlas=verify-18|发码 → 填六位，倒计时结束重发，错误留页，不存在转注册，成功 → 202/022/029|[2:1292](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1292)|
|[019](../handover/01-设计/屏幕/019.png)|欢迎与登录注册|邮箱验证 · 验证码错误|?atlas=verify-19|发码 → 填六位，倒计时结束重发，错误留页，不存在转注册，成功 → 202/022/029|[2:1338](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1338)|
|[020](../handover/01-设计/屏幕/020.png)|欢迎与登录注册|邮箱验证 · 可重新发送|?atlas=verify-20|发码 → 填六位，倒计时结束重发，错误留页，不存在转注册，成功 → 202/022/029|[2:1387](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1387)|
|[021](../handover/01-设计/屏幕/021.png)|欢迎与登录注册|邮箱验证 · 账户不存在|?atlas=verify-21|发码 → 填六位，倒计时结束重发，错误留页，不存在转注册，成功 → 202/022/029|[2:1433](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1433)|
|[022](../handover/01-设计/屏幕/022.png)|欢迎与登录注册|账户找回成功|?atlas=recovered-22|找回验证成功 → 继续登录|[2:1482](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1482)|
|[023](../handover/01-设计/屏幕/023.png)|欢迎与登录注册|完善个人资料 · 空状态|?atlas=setup-23|社区规则 → 选头像，输入 2–26 字名称 → 025|[2:1521](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1521)|
|[024](../handover/01-设计/屏幕/024.png)|欢迎与登录注册|完善个人资料 · 准备就绪|?atlas=setup-24|社区规则 → 选头像，输入 2–26 字名称 → 025|[2:1594](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1594)|
|[025](../handover/01-设计/屏幕/025.png)|欢迎与登录注册|麦克风权限 · 申请权限|?atlas=microphone-25|资料完成 → 依次申请麦克风、通知，可跳过或去设置 → 029/030|[2:1648](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1648)|
|[026](../handover/01-设计/屏幕/026.png)|欢迎与登录注册|麦克风权限 · 权限被拒绝|?atlas=microphone-26|资料完成 → 依次申请麦克风、通知，可跳过或去设置 → 029/030|[2:1699](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1699)|
|[027](../handover/01-设计/屏幕/027.png)|欢迎与登录注册|通知权限 · 申请权限|?atlas=notifications-27|资料完成 → 依次申请麦克风、通知，可跳过或去设置 → 029/030|[2:1746](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1746)|
|[028](../handover/01-设计/屏幕/028.png)|欢迎与登录注册|通知权限 · 权限被拒绝|?atlas=notifications-28|资料完成 → 依次申请麦克风、通知，可跳过或去设置 → 029/030|[2:1789](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1789)|
|[029](../handover/01-设计/屏幕/029.png)|频道与发现|我的频道 · 已有内容|?atlas=home-29|首页 → 创建 045、加入 048、成员 033、详情 054/055、加入房间 059 或切换 039、暂停或恢复|[2:1839](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-1839)|
|[030](../handover/01-设计/屏幕/030.png)|频道与发现|我的频道 · 空状态|?atlas=home-30|首页 → 创建 045、加入 048、成员 033、详情 054/055、加入房间 059 或切换 039、暂停或恢复|[2:2006](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2006)|
|[031](../handover/01-设计/屏幕/031.png)|频道与发现|我的频道 · 正在收听|?atlas=home-31|首页 → 创建 045、加入 048、成员 033、详情 054/055、加入房间 059 或切换 039、暂停或恢复|[2:2107](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2107)|
|[032](../handover/01-设计/屏幕/032.png)|频道与发现|我的频道 · 已暂停|?atlas=home-32|首页 → 创建 045、加入 048、成员 033、详情 054/055、加入房间 059 或切换 039、暂停或恢复|[2:2241](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2241)|
|[033](../handover/01-设计/屏幕/033.png)|频道与发现|我的频道 · 全部成员|?atlas=home-33|首页 → 创建 045、加入 048、成员 033、详情 054/055、加入房间 059 或切换 039、暂停或恢复|[2:2364](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2364)|
|[034](../handover/01-设计/屏幕/034.png)|频道与发现|公开频道 70 · 空状态|?atlas=public-34|公开频道 → 滑动或点选 70–74，同步数字，详情 057，加入 073/074，满员或离线禁用|[2:2582](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2582)|
|[035](../handover/01-设计/屏幕/035.png)|频道与发现|公开频道 71 · 可加入|?atlas=public-35|公开频道 → 滑动或点选 70–74，同步数字，详情 057，加入 073/074，满员或离线禁用|[2:2759](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2759)|
|[036](../handover/01-设计/屏幕/036.png)|频道与发现|公开频道 72 · 可加入|?atlas=public-36|公开频道 → 滑动或点选 70–74，同步数字，详情 057，加入 073/074，满员或离线禁用|[2:2890](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-2890)|
|[037](../handover/01-设计/屏幕/037.png)|频道与发现|公开频道 73 · 人数已满|?atlas=public-37|公开频道 → 滑动或点选 70–74，同步数字，详情 057，加入 073/074，满员或离线禁用|[2:3026](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3026)|
|[038](../handover/01-设计/屏幕/038.png)|频道与发现|公开频道 74 · 暂不可用|?atlas=public-38|公开频道 → 滑动或点选 70–74，同步数字，详情 057，加入 073/074，满员或离线禁用|[2:3162](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3162)|
|[039](../handover/01-设计/屏幕/039.png)|频道与发现|切换当前频道 · 确认弹窗|?atlas=public-39|已在频道内 → 切换前确认，取消留在原房，确认释放原发言权|[2:3290](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3290)|
|[040](../handover/01-设计/屏幕/040.png)|频道与发现|直播发现 · 为你推荐|?atlas=live-40|发现 → 只选好友正在收听的频道，进入对应房间，空时无推荐|[2:3477](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3477)|
|[044](../handover/01-设计/屏幕/044.png)|频道与发现|直播发现 · 暂无好友开播|?atlas=live-44|发现 → 只选好友正在收听的频道，进入对应房间，空时无推荐|[2:3774](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3774)|
|[045](../handover/01-设计/屏幕/045.png)|频道与发现|创建频道 · 空状态|?atlas=create-45|创建或编辑 → 名称与介绍校验，创建成功 052，编辑保存 054，返回取消|[2:3848](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3848)|
|[046](../handover/01-设计/屏幕/046.png)|频道与发现|创建频道 · 已填写|?atlas=create-46|创建或编辑 → 名称与介绍校验，创建成功 052，编辑保存 054，返回取消|[2:3906](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3906)|
|[047](../handover/01-设计/屏幕/047.png)|频道与发现|创建频道 · 输入校验|?atlas=create-47|创建或编辑 → 名称与介绍校验，创建成功 052，编辑保存 054，返回取消|[2:3958](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-3958)|
|[048](../handover/01-设计/屏幕/048.png)|频道与发现|加入频道 · 输入邀请码|?atlas=join-48|加入口或邀请链接 → 先登录后恢复邀请码，查找 → 049/050，打开 → 加入，旧码拒绝|[2:4010](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4010)|
|[049](../handover/01-设计/屏幕/049.png)|频道与发现|加入频道 · 邀请码错误|?atlas=join-49|加入口或邀请链接 → 先登录后恢复邀请码，查找 → 049/050，打开 → 加入，旧码拒绝|[2:4062](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4062)|
|[050](../handover/01-设计/屏幕/050.png)|频道与发现|加入频道 · 已找到频道|?atlas=join-50|加入口或邀请链接 → 先登录后恢复邀请码，查找 → 049/050，打开 → 加入，旧码拒绝|[2:4110](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4110)|
|[051](../handover/01-设计/屏幕/051.png)|频道与发现|邀请好友|?atlas=invite-51|创建成功或邀请好友 → 复制链接或邀请码，进入房间或返回详情|[2:4203](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4203)|
|[052](../handover/01-设计/屏幕/052.png)|频道与发现|频道创建成功|?atlas=invite-52|创建成功或邀请好友 → 复制链接或邀请码，进入房间或返回详情|[2:4278](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4278)|
|[053](../handover/01-设计/屏幕/053.png)|频道与发现|频道邀请 · 邀请码已复制|?atlas=invite-53|创建成功或邀请好友 → 复制链接或邀请码，进入房间或返回详情|[2:4338](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4338)|
|[054](../handover/01-设计/屏幕/054.png)|频道与发现|频道详情 · 创建者视角|?atlas=details-54|房间信息 → 成员列表 070、邀请 051，创建者可编辑 058、重置、删除 056，成员只能离开|[2:4395](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4395)|
|[055](../handover/01-设计/屏幕/055.png)|频道与发现|频道详情 · 成员视角|?atlas=details-55|房间信息 → 成员列表 070、邀请 051，创建者可编辑 058、重置、删除 056，成员只能离开|[2:4558](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4558)|
|[056](../handover/01-设计/屏幕/056.png)|频道与发现|删除频道 · 确认弹窗|?atlas=details-56|房间信息 → 成员列表 070、邀请 051，创建者可编辑 058、重置、删除 056，成员只能离开|[2:4682](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4682)|
|[057](../handover/01-设计/屏幕/057.png)|频道与发现|公开频道信息|?atlas=public-details-57|房间信息 → 成员列表 070、邀请 051，创建者可编辑 058、重置、删除 056，成员只能离开|[2:4847](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4847)|
|[058](../handover/01-设计/屏幕/058.png)|频道与发现|编辑频道|?atlas=edit-channel-58|创建或编辑 → 名称与介绍校验，创建成功 052，编辑保存 054，返回取消|[2:4958](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-4958)|
|[180](../handover/01-设计/屏幕/180.png)|频道与发现|加入频道 · 需要先登录|?atlas=join-180|加入口或邀请链接 → 先登录后恢复邀请码，查找 → 049/050，打开 → 加入，旧码拒绝|[2:5153](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5153)|
|[183](../handover/01-设计/屏幕/183.png)|频道与发现|编辑频道 · 输入校验|?atlas=edit-channel-183|创建或编辑 → 名称与介绍校验，创建成功 052，编辑保存 054，返回取消|[2:5237](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5237)|
|[059](../handover/01-设计/屏幕/059.png)|频道状态与操作|频道房间 · 准备就绪|?atlas=room-59|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:5286](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5286)|
|[060](../handover/01-设计/屏幕/060.png)|频道状态与操作|频道房间 · 连接中|?atlas=room-60|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:5496](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5496)|
|[061](../handover/01-设计/屏幕/061.png)|频道状态与操作|频道房间 · 连接已断开|?atlas=room-61|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:5653](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5653)|
|[062](../handover/01-设计/屏幕/062.png)|频道状态与操作|频道房间 · 已暂停|?atlas=room-62|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:5809](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5809)|
|[063](../handover/01-设计/屏幕/063.png)|频道状态与操作|频道房间 · 麦克风关闭|?atlas=room-63|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:5961](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5961)|
|[064](../handover/01-设计/屏幕/064.png)|频道状态与操作|频道房间 · 好友正在讲话|?atlas=room-64|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:6113](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6113)|
|[065](../handover/01-设计/屏幕/065.png)|频道状态与操作|频道房间 · 麦克风连接中|?atlas=room-65|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:6282](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6282)|
|[066](../handover/01-设计/屏幕/066.png)|频道状态与操作|频道房间 · 按住讲话 · 正在讲话|?atlas=room-66|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:6431](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6431)|
|[067](../handover/01-设计/屏幕/067.png)|频道状态与操作|频道房间 · 暂无人收听|?atlas=room-67|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:6619](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6619)|
|[068](../handover/01-设计/屏幕/068.png)|频道状态与操作|频道房间 · 空私密频道|?atlas=room-68|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:6724](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6724)|
|[069](../handover/01-设计/屏幕/069.png)|频道状态与操作|频道房间 · 频道已关闭|?atlas=room-69|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:6885](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6885)|
|[070](../handover/01-设计/屏幕/070.png)|频道状态与操作|频道房间 · 全部成员|?atlas=room-70|查看全部 → 选成员，主页 112/113、静音、屏蔽确认 072、举报 169，完成返回|[2:6942](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-6942)|
|[071](../handover/01-设计/屏幕/071.png)|频道状态与操作|频道房间 · 成员操作|?atlas=room-71|查看全部 → 选成员，主页 112/113、静音、屏蔽确认 072、举报 169，完成返回|[2:7169](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-7169)|
|[072](../handover/01-设计/屏幕/072.png)|频道状态与操作|频道房间 · 屏蔽成员确认|?atlas=room-72|查看全部 → 选成员，主页 112/113、静音、屏蔽确认 072、举报 169，完成返回|[2:7377](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-7377)|
|[073](../handover/01-设计/屏幕/073.png)|频道状态与操作|公开频道房间 · 已连接|?atlas=public-room-73|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:7549](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-7549)|
|[074](../handover/01-设计/屏幕/074.png)|频道状态与操作|公开频道房间 · 空状态|?atlas=public-room-74|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:7702](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-7702)|
|[184](../handover/01-设计/屏幕/184.png)|频道状态与操作|成员 · 已静音|?atlas=room-184|查看全部 → 选成员，主页 112/113、静音、屏蔽确认 072、举报 169，完成返回|[2:7796](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-7796)|
|[185](../handover/01-设计/屏幕/185.png)|频道状态与操作|成员 · 已屏蔽|?atlas=room-185|查看全部 → 选成员，主页 112/113、静音、屏蔽确认 072、举报 169，完成返回|[2:7998](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-7998)|
|[186](../handover/01-设计/屏幕/186.png)|频道状态与操作|空频道 · 已暂停|?atlas=room-186|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:8192](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-8192)|
|[187](../handover/01-设计/屏幕/187.png)|频道状态与操作|空频道 · 连接已断开|?atlas=room-187|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:8304](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-8304)|
|[201](../handover/01-设计/屏幕/201.png)|频道状态与操作|公开频道房间 · 按住讲话 · 正在讲话|?atlas=public-room-201|加入 → 默认收听，按住申请 → 获权才发声，松手或打断停发，暂停、重连、离开、成员 070、变声 076、表情 088|[2:8421](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-8421)|
|[076](../handover/01-设计/屏幕/076.png)|变声音效与有声表情|变声音效 · 选中效果|?atlas=room-76|变声面板 → 试听、选择、确认 083，余额不足转 160，启用或还原原声|[2:8605](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-8605)|
|[083](../handover/01-设计/屏幕/083.png)|变声音效与有声表情|变声音效 · 确认购买|?atlas=room-83|变声面板 → 试听、选择、确认 083，余额不足转 160，启用或还原原声|[2:9186](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-9186)|
|[084](../handover/01-设计/屏幕/084.png)|变声音效与有声表情|变声音效 · 金币不足|?atlas=room-84|变声面板 → 试听、选择、确认 083，余额不足转 160，启用或还原原声|[2:9410](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-9410)|
|[085](../handover/01-设计/屏幕/085.png)|变声音效与有声表情|变声音效 · 试听失败|?atlas=room-85|变声面板 → 试听、选择、确认 083，余额不足转 160，启用或还原原声|[2:9830](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-9830)|
|[086](../handover/01-设计/屏幕/086.png)|变声音效与有声表情|变声音效 · 音效使用中|?atlas=room-86|变声面板 → 试听、选择、确认 083，余额不足转 160，启用或还原原声|[2:10242](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-10242)|
|[088](../handover/01-设计/屏幕/088.png)|变声音效与有声表情|有声表情 · 选中效果|?atlas=room-88|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:10653](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-10653)|
|[099](../handover/01-设计/屏幕/099.png)|变声音效与有声表情|有声表情 · 金币不足|?atlas=room-99|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:11015](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-11015)|
|[100](../handover/01-设计/屏幕/100.png)|变声音效与有声表情|有声表情 · 已暂停|?atlas=room-100|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:11376](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-11376)|
|[101](../handover/01-设计/屏幕/101.png)|变声音效与有声表情|有声表情 · 播放失败|?atlas=room-101|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:11736](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-11736)|
|[102](../handover/01-设计/屏幕/102.png)|变声音效与有声表情|有声表情 · 发送后表情漂浮效果|?atlas=room-102|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:12097](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-12097)|
|[198](../handover/01-设计/屏幕/198.png)|变声音效与有声表情|变声音效 · 正在试听|?atlas=room-198|变声面板 → 试听、选择、确认 083，余额不足转 160，启用或还原原声|[2:12248](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-12248)|
|[199](../handover/01-设计/屏幕/199.png)|变声音效与有声表情|有声表情 · 正在试听|?atlas=room-199|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:12658](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-12658)|
|[200](../handover/01-设计/屏幕/200.png)|变声音效与有声表情|有声表情 · 发送中|?atlas=room-200|声音表情面板 → 试听、发送，暂停阻止，余额不足转 160，成功漂浮，失败提示|[2:13017](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13017)|
|[103](../handover/01-设计/屏幕/103.png)|好友与用户主页|好友 · 已有内容|?atlas=friends-103|好友 → 搜索 109、推荐 105、申请 107，接受或拒绝、撤回，点头像进主页|[2:13381](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13381)|
|[104](../handover/01-设计/屏幕/104.png)|好友与用户主页|好友 · 空状态|?atlas=friends-104|好友 → 搜索 109、推荐 105、申请 107，接受或拒绝、撤回，点头像进主页|[2:13506](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13506)|
|[105](../handover/01-设计/屏幕/105.png)|好友与用户主页|好友推荐|?atlas=suggestions-105|好友 → 搜索 109、推荐 105、申请 107，接受或拒绝、撤回，点头像进主页|[2:13593](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13593)|
|[106](../handover/01-设计/屏幕/106.png)|好友与用户主页|好友推荐 · 已全部添加|?atlas=suggestions-106|好友 → 搜索 109、推荐 105、申请 107，接受或拒绝、撤回，点头像进主页|[2:13743](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13743)|
|[107](../handover/01-设计/屏幕/107.png)|好友与用户主页|好友申请 · 收到与发出的申请|?atlas=requests-107|好友 → 搜索 109、推荐 105、申请 107，接受或拒绝、撤回，点头像进主页|[2:13824](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13824)|
|[108](../handover/01-设计/屏幕/108.png)|好友与用户主页|好友申请 · 空状态|?atlas=requests-108|好友 → 搜索 109、推荐 105、申请 107，接受或拒绝、撤回，点头像进主页|[2:13947](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-13947)|
|[109](../handover/01-设计/屏幕/109.png)|好友与用户主页|查找好友 · 空状态|?atlas=find-109|查找 → 搜索昵称，点结果查看关系或申请，无结果修改搜索|[2:14024](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14024)|
|[110](../handover/01-设计/屏幕/110.png)|好友与用户主页|查找好友 · 搜索结果|?atlas=find-110|查找 → 搜索昵称，点结果查看关系或申请，无结果修改搜索|[2:14077](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14077)|
|[111](../handover/01-设计/屏幕/111.png)|好友与用户主页|查找好友 · 无搜索结果|?atlas=find-111|查找 → 搜索昵称，点结果查看关系或申请，无结果修改搜索|[2:14131](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14131)|
|[112](../handover/01-设计/屏幕/112.png)|好友与用户主页|用户主页 · 已是好友|?atlas=friend-112|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14181](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14181)|
|[113](../handover/01-设计/屏幕/113.png)|好友与用户主页|用户主页 · 尚未添加|?atlas=friend-113|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14293](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14293)|
|[115](../handover/01-设计/屏幕/115.png)|好友与用户主页|用户主页 · 已发送好友申请|?atlas=friend-115|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14458](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14458)|
|[117](../handover/01-设计/屏幕/117.png)|好友与用户主页|用户主页 · 更多操作|?atlas=friend-117|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14622](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14622)|
|[118](../handover/01-设计/屏幕/118.png)|好友与用户主页|用户主页 · 屏蔽确认|?atlas=friend-118|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14753](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14753)|
|[119](../handover/01-设计/屏幕/119.png)|好友与用户主页|用户主页 · 移除好友确认|?atlas=friend-119|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14858](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14858)|
|[120](../handover/01-设计/屏幕/120.png)|好友与用户主页|用户主页 · 邀请加入频道|?atlas=friend-120|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:14963](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-14963)|
|[121](../handover/01-设计/屏幕/121.png)|好友与用户主页|好友隐私与安全|?atlas=safety-121|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:15102](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15102)|
|[188](../handover/01-设计/屏幕/188.png)|好友与用户主页|邀请好友 · 暂无可邀请频道|?atlas=friend-188|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:15166](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15166)|
|[189](../handover/01-设计/屏幕/189.png)|好友与用户主页|安全设置 · 屏蔽确认|?atlas=safety-189|主页 → 加好友或撤回、私聊 122、视频 136、邀请 120、更多 117、安全 121、屏蔽 118、移除 119、举报 169|[2:15252](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15252)|
|[122](../handover/01-设计/屏幕/122.png)|私聊与视频通话|私聊 · 聊天记录|?atlas=chat-122|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:15336](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15336)|
|[123](../handover/01-设计/屏幕/123.png)|私聊与视频通话|私聊 · 暂无消息|?atlas=chat-123|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:15476](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15476)|
|[124](../handover/01-设计/屏幕/124.png)|私聊与视频通话|私聊 · 暂不可用|?atlas=chat-124|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:15549](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15549)|
|[125](../handover/01-设计/屏幕/125.png)|私聊与视频通话|私聊 · 更多操作|?atlas=chat-125|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:15678](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15678)|
|[126](../handover/01-设计/屏幕/126.png)|私聊与视频通话|私聊 · 消息草稿|?atlas=chat-126|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:15836](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-15836)|
|[130](../handover/01-设计/屏幕/130.png)|私聊与视频通话|私聊 · 选择表情|?atlas=chat-130|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:16385](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-16385)|
|[131](../handover/01-设计/屏幕/131.png)|私聊与视频通话|私聊 · 语音输入|?atlas=chat-131|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:16561](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-16561)|
|[132](../handover/01-设计/屏幕/132.png)|私聊与视频通话|私聊 · 录音中|?atlas=chat-132|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:16684](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-16684)|
|[133](../handover/01-设计/屏幕/133.png)|私聊与视频通话|私聊 · 取消录音|?atlas=chat-133|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:16814](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-16814)|
|[134](../handover/01-设计/屏幕/134.png)|私聊与视频通话|私聊 · 语音发送预览|?atlas=chat-134|好友会话 → 输入文字、表情 130、图片、录音 131–134 取消或预览发送，更多 125，视频 136|[2:16945](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-16945)|
|[136](../handover/01-设计/屏幕/136.png)|私聊与视频通话|视频通话 · 权限申请|?atlas=video-136|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17181](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17181)|
|[139](../handover/01-设计/屏幕/139.png)|私聊与视频通话|视频通话 · 呼叫中|?atlas=video-139|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17386](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17386)|
|[140](../handover/01-设计/屏幕/140.png)|私聊与视频通话|视频通话 · 已连接|?atlas=video-140|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17451](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17451)|
|[141](../handover/01-设计/屏幕/141.png)|私聊与视频通话|视频通话 · 麦克风和摄像头关闭|?atlas=video-141|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17530](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17530)|
|[142](../handover/01-设计/屏幕/142.png)|私聊与视频通话|视频通话 · 通话已结束|?atlas=video-142|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17580](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17580)|
|[143](../handover/01-设计/屏幕/143.png)|私聊与视频通话|视频通话 · 通话已取消|?atlas=video-143|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17646](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17646)|
|[144](../handover/01-设计/屏幕/144.png)|私聊与视频通话|视频通话 · 无人接听|?atlas=video-144|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17706](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17706)|
|[145](../handover/01-设计/屏幕/145.png)|私聊与视频通话|视频通话 · 通话被拒绝|?atlas=video-145|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17766](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17766)|
|[146](../handover/01-设计/屏幕/146.png)|私聊与视频通话|视频通话 · 连接中断|?atlas=video-146|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17826](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17826)|
|[147](../handover/01-设计/屏幕/147.png)|私聊与视频通话|视频通话 · 仅好友可通话|?atlas=video-147|好友通话 → 授权、呼叫、接听或拒绝、切麦克风和相机、挂断，超时或掉线显示结果后返回|[2:17886](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17886)|
|[148](../handover/01-设计/屏幕/148.png)|设置、钱包与账户|个人中心 · 示例个人资料|?atlas=profile-148|个人中心 → 编辑 150、金币 160、声音 151、隐私 152、权限 153、帮助 174、关于 176、账户 165、协议 177/178、删除 167|[2:17925](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-17925)|
|[149](../handover/01-设计/屏幕/149.png)|设置、钱包与账户|个人中心 · 默认字母头像|?atlas=profile-149|个人中心 → 编辑 150、金币 160、声音 151、隐私 152、权限 153、帮助 174、关于 176、账户 165、协议 177/178、删除 167|[2:18052](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18052)|
|[150](../handover/01-设计/屏幕/150.png)|设置、钱包与账户|编辑个人资料|?atlas=edit-profile-150|编辑头像、昵称、简介 → 保存回个人中心，取消放弃|[2:18175](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18175)|
|[151](../handover/01-设计/屏幕/151.png)|设置、钱包与账户|声音与触感|?atlas=audio-151|声音与触感 → 主题 155、切换提示音、触感与好友提醒|[2:18236](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18236)|
|[152](../handover/01-设计/屏幕/152.png)|设置、钱包与账户|隐私与免打扰|?atlas=privacy-152|隐私 → 免打扰、屏蔽列表、解除后不恢复好友|[2:18322](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18322)|
|[153](../handover/01-设计/屏幕/153.png)|设置、钱包与账户|应用权限 · 已开启|?atlas=permissions-153|权限 → 检查系统状态，授权或打开设置，返回刷新|[2:18380](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18380)|
|[154](../handover/01-设计/屏幕/154.png)|设置、钱包与账户|应用权限 · 已关闭|?atlas=permissions-154|权限 → 检查系统状态，授权或打开设置，返回刷新|[2:18438](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18438)|
|[155](../handover/01-设计/屏幕/155.png)|设置、钱包与账户|主题颜色 · 薰衣草紫|?atlas=theme-155|主题或快捷选择 → 切换五色，保存，返回复查|[2:18496](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18496)|
|[156](../handover/01-设计/屏幕/156.png)|设置、钱包与账户|主题颜色 · 蜜桃橙|?atlas=theme-156|主题或快捷选择 → 切换五色，保存，返回复查|[2:18555](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18555)|
|[157](../handover/01-设计/屏幕/157.png)|设置、钱包与账户|主题颜色 · 薄荷绿|?atlas=theme-157|主题或快捷选择 → 切换五色，保存，返回复查|[2:18610](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18610)|
|[158](../handover/01-设计/屏幕/158.png)|设置、钱包与账户|主题颜色 · 天空蓝|?atlas=theme-158|主题或快捷选择 → 切换五色，保存，返回复查|[2:18665](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18665)|
|[159](../handover/01-设计/屏幕/159.png)|设置、钱包与账户|主题颜色 · 玫瑰粉|?atlas=theme-159|主题或快捷选择 → 切换五色，保存，返回复查|[2:18720](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18720)|
|[160](../handover/01-设计/屏幕/160.png)|设置、钱包与账户|金币充值 · 选中效果|?atlas=coins-160|钱包 → 七档选购，确认 161，验单成功 162，恢复购买，明细 163/164|[2:18775](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18775)|
|[161](../handover/01-设计/屏幕/161.png)|设置、钱包与账户|金币充值 · 确认弹窗|?atlas=coins-161|钱包 → 七档选购，确认 161，验单成功 162，恢复购买，明细 163/164|[2:18922](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-18922)|
|[162](../handover/01-设计/屏幕/162.png)|设置、钱包与账户|金币充值 · 充值成功|?atlas=coins-162|钱包 → 七档选购，确认 161，验单成功 162，恢复购买，明细 163/164|[2:19087](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19087)|
|[163](../handover/01-设计/屏幕/163.png)|设置、钱包与账户|金币明细 · 已有内容|?atlas=history-163|钱包 → 七档选购，确认 161，验单成功 162，恢复购买，明细 163/164|[2:19239](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19239)|
|[164](../handover/01-设计/屏幕/164.png)|设置、钱包与账户|金币明细 · 空状态|?atlas=history-164|钱包 → 七档选购，确认 161，验单成功 162，恢复购买，明细 163/164|[2:19293](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19293)|
|[165](../handover/01-设计/屏幕/165.png)|设置、钱包与账户|账户与登录|?atlas=account-165|账户与登录 → 检查绑定，退出确认 166 或删除 167|[2:19324](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19324)|
|[166](../handover/01-设计/屏幕/166.png)|设置、钱包与账户|退出登录 · 确认弹窗|?atlas=account-166|账户与登录 → 检查绑定，退出确认 166 或删除 167|[2:19388](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19388)|
|[167](../handover/01-设计/屏幕/167.png)|设置、钱包与账户|删除账户 · 确认弹窗|?atlas=delete-167|删除账户 → 展示后果，输入 DELETE，确认删除后回欢迎页，取消返回|[2:19469](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19469)|
|[168](../handover/01-设计/屏幕/168.png)|设置、钱包与账户|删除账户 · 准备就绪|?atlas=delete-168|删除账户 → 展示后果，输入 DELETE，确认删除后回欢迎页，取消返回|[2:19521](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19521)|
|[179](../handover/01-设计/屏幕/179.png)|设置、钱包与账户|主题颜色 · 快捷切换|?atlas=home-179|主题或快捷选择 → 切换五色，保存，返回复查|[2:5003](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-5003)|
|[190](../handover/01-设计/屏幕/190.png)|设置、钱包与账户|声音与触感 · 已关闭|?atlas=audio-190|声音与触感 → 主题 155、切换提示音、触感与好友提醒|[2:19573](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19573)|
|[191](../handover/01-设计/屏幕/191.png)|设置、钱包与账户|隐私设置 · 免打扰与屏蔽名单|?atlas=privacy-191|隐私 → 免打扰、屏蔽列表、解除后不恢复好友|[2:19658](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19658)|
|[192](../handover/01-设计/屏幕/192.png)|设置、钱包与账户|账户 · 未绑定邮箱|?atlas=account-192|账户与登录 → 检查绑定，退出确认 166 或删除 167|[2:19724](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19724)|
|[169](../handover/01-设计/屏幕/169.png)|安全、帮助与协议|举报用户 · 选择原因|?atlas=report-169|成员或频道 → 选原因、填描述、提交，成功 171/173，取消不提交|[2:19792](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19792)|
|[170](../handover/01-设计/屏幕/170.png)|安全、帮助与协议|举报用户 · 已填写|?atlas=report-170|成员或频道 → 选原因、填描述、提交，成功 171/173，取消不提交|[2:19857](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19857)|
|[171](../handover/01-设计/屏幕/171.png)|安全、帮助与协议|举报用户 · 举报完成|?atlas=report-171|成员或频道 → 选原因、填描述、提交，成功 171/173，取消不提交|[2:19915](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19915)|
|[172](../handover/01-设计/屏幕/172.png)|安全、帮助与协议|举报频道 · 选择原因|?atlas=channel-report-172|成员或频道 → 选原因、填描述、提交，成功 171/173，取消不提交|[2:19950](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-19950)|
|[173](../handover/01-设计/屏幕/173.png)|安全、帮助与协议|举报频道 · 举报完成|?atlas=channel-report-173|成员或频道 → 选原因、填描述、提交，成功 171/173，取消不提交|[2:20030](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-20030)|
|[174](../handover/01-设计/屏幕/174.png)|安全、帮助与协议|帮助中心|?atlas=help-174|帮助 → 展开与收起问题，应用内反馈|[2:20065](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-20065)|
|[175](../handover/01-设计/屏幕/175.png)|安全、帮助与协议|帮助中心 · 展开全部解答|?atlas=help-175|帮助 → 展开与收起问题，应用内反馈|[2:20132](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-20132)|
|[176](../handover/01-设计/屏幕/176.png)|安全、帮助与协议|关于 Bemi|?atlas=about-176|关于或登录协议 → 阅读协议和隐私草案，返回原页|[2:20211](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-20211)|
|[177](../handover/01-设计/屏幕/177.png)|安全、帮助与协议|用户协议|?atlas=terms-177|关于或登录协议 → 阅读协议和隐私草案，返回原页|[2:20259](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-20259)|
|[178](../handover/01-设计/屏幕/178.png)|安全、帮助与协议|隐私政策|?atlas=policy-178|关于或登录协议 → 阅读协议和隐私草案，返回原页|[2:20340](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=2-20340)|
|[202](../handover/01-设计/屏幕/202.png)|安全、帮助与协议|注册 · 社区规则|仅设计稿|未同意当前版 → 同意落库 → 023 或返回首页，拒绝不能继续|[51:620](https://www.figma.com/design/7mZOSIR4IVC3lI9Nrk53jo/?node-id=51-620)|
