// Labels belong to the review board; the product UI remains English.
const labels: Record<string, string> = {
  'Hold to talk':'按住讲话',
  'selected option':'选中效果',
  'Welcome & authentication':'欢迎与登录注册', 'Channels & discovery':'频道与发现',
  'Room states & controls':'频道状态与操作', 'Voice effects & sound stickers':'变声音效与有声表情',
  'Friends & profiles':'好友与用户主页', 'Private messages & video calls':'私聊与视频通话',
  'Settings, wallet & account':'设置、钱包与账户', 'Safety, help & legal':'安全、帮助与协议',
  'Welcome':'欢迎页', 'consent unchecked':'未勾选协议', 'consent accepted':'已同意协议',
  'Login':'登录方式', 'Apple & email':'苹果与邮箱登录', 'email':'邮箱登录', 'signup':'邮箱注册', 'recover':'账户找回', 'login':'登录验证',
  'empty':'空状态', 'ready to continue':'已填写，可继续', 'invalid email':'邮箱格式错误',
  'offline':'连接已断开',
  'Verification':'邮箱验证', 'incorrect code':'验证码错误', 'resend available':'可重新发送', 'account not found':'账户不存在',
  'Recovery complete':'账户找回成功', 'Profile setup':'完善个人资料', 'ready':'准备就绪',
  'microphone':'麦克风权限', 'notifications':'通知权限', 'permission request':'申请权限', 'permission denied':'权限被拒绝',
  'My channels':'我的频道', 'populated':'已有内容', 'listening':'正在收听', 'paused':'已暂停', 'all members':'全部成员',
  'full':'人数已满', 'unavailable':'暂不可用', 'available':'可加入', 'Switch active channel':'切换当前频道', 'confirmation':'确认弹窗',
  'Live':'直播发现', 'For you':'为你推荐', 'Friends':'好友', 'Music':'音乐', 'Chill':'放松', 'no friends on air':'暂无好友开播',
  'Create channel':'创建频道', 'filled':'已填写', 'validation':'输入校验', 'Join':'加入频道', 'enter code':'输入邀请码', 'invalid code':'邀请码错误', 'channel found':'已找到频道',
  'Invite friends':'邀请好友', 'Channel created':'频道创建成功', 'Invite':'频道邀请', 'copied code':'邀请码已复制',
  'Channel details':'频道详情', 'owner':'创建者视角', 'member':'成员视角', 'Leave channel':'离开频道', 'Public channel information':'公开频道信息', 'Edit channel':'编辑频道',
  'Room':'频道房间', 'Ready':'准备就绪', 'Connecting':'连接中', 'Offline':'连接已断开', 'Paused':'已暂停', 'Microphone off':'麦克风关闭',
  'Friend talking':'好友正在讲话', 'Acquiring microphone':'麦克风连接中', 'Transmitting':'正在讲话', 'Nobody listening':'暂无人收听', 'Empty private channel':'空私密频道', 'Channel closed':'频道已关闭',
  'All members':'全部成员', 'Member actions':'成员操作', 'Block member confirmation':'屏蔽成员确认', 'Public room':'公开频道房间', 'connected':'已连接',
  'Voice effects':'变声音效', 'Voice effect':'变声音效', 'Original':'原声', 'Robot':'机器人', 'Retro Radio':'复古电台', 'Space':'太空', 'Chipmunk':'松鼠', 'Giant':'巨人', 'Ghost':'幽灵', 'Underwater':'水下',
  'confirm purchase':'确认购买', 'insufficient coins':'金币不足', 'audition error':'试听失败', 'active pass':'音效使用中',
  'Sound stickers':'有声表情', 'Sound sticker':'有声表情', 'Ha-ha!':'哈哈大笑', 'Nice!':'鼓掌', 'Love it':'爱心', 'Wow!':'惊喜', 'Let’s go!':'庆祝', 'Hey!':'打招呼', 'So cool':'酷酷', 'On fire!':'火热', 'Nooo!':'大哭', 'Sleepy':'困困', 'Mwah!':'亲亲', 'Oops!':'害羞',
  'playback error':'播放失败', 'floating on page':'发送后 · 表情漂浮效果',
  'Friend suggestions':'好友推荐', 'Suggestions':'好友推荐', 'all connected':'已全部添加', 'Requests':'好友申请', 'received & sent':'收到与发出的申请',
  'Find friends':'查找好友', 'results':'搜索结果', 'no results':'无搜索结果',
  'Profile':'用户主页', 'friends':'已是好友', 'none':'尚未添加', 'incoming':'收到好友申请', 'outgoing':'已发送好友申请', 'blocked':'已屏蔽',
  'more options':'更多操作', 'block confirmation':'屏蔽确认', 'remove friend':'移除好友确认', 'invite to channel':'邀请加入频道', 'Friend privacy & safety':'好友隐私与安全',
  'Chat':'私聊', 'conversation':'聊天记录', 'no messages':'暂无消息', 'draft':'消息草稿',
  'emoji picker':'选择表情', 'voice input':'语音输入', 'recording':'录音中', 'cancel recording':'取消录音', 'voice review':'语音发送预览',
  'Video':'视频通话', 'setup':'通话准备', 'permissions':'权限申请', 'denied':'权限被拒绝', 'ringing':'呼叫中', 'mic & camera off':'麦克风和摄像头关闭',
  'Call ended':'通话已结束', 'Call cancelled':'通话已取消', 'No answer':'无人接听', 'Call declined':'通话被拒绝', 'Connection lost':'连接中断', 'friends only':'仅好友可通话',
  'Your space':'个人中心', 'sample profile':'示例个人资料', 'initials avatar':'默认字母头像', 'Edit profile':'编辑个人资料',
  'Sound & feel':'声音与触感', 'Privacy & quiet time':'隐私与免打扰', 'App permissions':'应用权限', 'enabled':'已开启', 'disabled':'已关闭',
  'Color theme':'主题颜色', 'lavender':'薰衣草紫', 'peach':'蜜桃橙', 'mint':'薄荷绿', 'blue':'天空蓝', 'pink':'玫瑰粉',
  'Top up':'金币充值', 'choose pack':'选择套餐', 'success':'充值成功', 'Coin activity':'金币明细', 'Account & access':'账户与登录', 'Log out':'退出登录', 'Delete account':'删除账户',
  'Report user':'举报用户', 'reasons':'选择原因', 'complete':'举报完成', 'Report channel':'举报频道', 'A little help':'帮助中心', 'answers expanded':'展开全部解答',
  'About Bemi':'关于 Bemi', 'User Agreement':'用户协议', 'Privacy Policy':'隐私政策',
  'quick picker':'快捷切换', 'sign in required':'需要先登录', 'channel not found':'频道不存在', 'Details':'频道详情', 'Member':'成员', 'muted':'已静音',
  'Empty channel':'空频道', 'Invite friend':'邀请好友', 'no channels':'暂无可邀请频道', 'Safety':'安全设置', 'Privacy':'隐私设置', 'quiet time & blocked people':'免打扰与屏蔽名单',
  'Account':'账户', 'no linked email':'未绑定邮箱', 'sample playing':'正在试听', 'sending':'发送中',
};
export function atlasLabel(value: string): string {
  return value.split(' · ').map(part => {
    if (/^Public \d+$/.test(part)) return part.replace('Public ', '公开频道 ');
    if (/^\d+ pack$/.test(part)) return part.replace(' pack', ' 金币套餐');
    return labels[part] ?? part;
  }).join(' · ');
}
