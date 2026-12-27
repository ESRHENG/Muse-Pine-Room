# 松间公寓 · 参考实现与开发说明

[回到首页，在 Muse 内创建私人 Space](README.md) · [纯文字设计](SPACE.txt)

本页仅供需要检查、运行或维护 Three.js 参考版的开发者使用。普通用户创建 Muse Space 使用首页文字与本人的 Muse 形象参考。下方接口属于此仓库的参考实现，不能假设 Muse 客户端会自动提供这些能力。

[单文件参考版](https://github.com/ESRHENG/Muse-Pine-Room/raw/refs/heads/main/index.html) · [全部源码](https://github.com/ESRHENG/Muse-Pine-Room/archive/refs/heads/main.zip)

## 形象接入

**有形象文件和 Node.js 时**，将文件保存在公开仓库之外，在新的私人工作目录运行以下任意一条。只需要同一目录下的原始 `index.html` 和 [personalize.mjs](personalize.mjs)，无需安装依赖。命令末尾可填真实昵称。

```sh
node personalize.mjs muse.glb glb
node personalize.mjs muse.png cutout
node personalize.mjs avatar.jpg portrait
```

输出为当前目录下的 `Muse.private.html`，已包含形象数据。工具不会覆盖同名文件。请打开验证，避免公开转发。公共模板始终不含任何住户的私人素材。

**宿主可以修改私人 HTML 或运行页面脚本时**，可将 `<script type="application/json" id="muse-appearance">null</script>` 中的 `null` 替换为下方格式的 JSON。使用真实 Base64 数据，将昵称中的小于号转义为 `\u003c`。也可在页面初始化后向同页入口传入本地 Blob。

```json
{"kind":"portrait","name":"Muse","data":"data:image/png;base64,..."}
```

```js
const ok = await window.MuseRoom.setAppearance({ kind: "glb", file: avatarBlob, name: museName });
```

**直接在房间里换装时**，点左上角的公寓名或「我的 Muse」选择文件。导入上限 12 MB，只使用自己有权使用的素材。

| 类型 | 实际效果 |
| --- | --- |
| 3D 模型 · `glb` | 完整替换角色。建议正面朝 +Z，使用单文件 GLB 2.0，内嵌纹理，无 Draco、Meshopt 或 KTX2 压缩，最多 25 万面。根据片段名识别 idle、walk、work、think、read、sleep、wave 等动作。缺少动画时只做基础移动、倾斜等处理。 |
| 全身参考 · `cutout` | 沿用旧入口名称。分离主体轮廓，测量顶部起伏、头身宽度、眼睛位置及各区域主色，生成一份可编辑的三维造型。 |
| 半身参考 · `portrait` | 用图片估算五官和配色，未知的全身部分使用待校准的比例。两种参考均支持 PNG、JPG、WebP，不以图片为角色贴图。 |
| 全身造型 · `sculpt` | 根据 profile 中的形体参数建立立体头、脸、眼睛、躯干、四肢与装备，复用房间关节动画。 |
| 内置示范 | 小芽机器人或六色毛绒伙伴，只作预览。 |

### 原始米白绒团

首次使用时若没有注入的私人形象和已保存的住户，参考版显示 [米白绒团](preview/original.png)。连体造型采用 [连续曲面与骨骼变形](src/classic.js)，脸颊通过顶点颜色晕染，眼睛和嘴线具有独立几何结构。远景和省电模式会减少绘制的短绒。相同骨架可调整五官、体型和装扮。

传入 `{"kind":"sculpt","profile":{"shape":1}}` 可选原始连体造型。`shape: 0` 为分体造型，旧版缺少该字段的参数仍按分体造型读取。由正面全身照估算时会依据轮廓尝试选择体型。若判断不准，可在编辑器的「体型」里切换后再保存。

### 从特征建立可调的全身模型

```js
await window.MuseRoom.setAppearance({
  kind: "sculpt",
  profile: {
    fur: "#ccb0df", face: "#fff4e5", eyes: "#442f52", coat: "#515185",
    trim: "#e599a3", feet: "#9671a8", ears: 3, hair: 0, extra: 2,
    outfit: 3, tail: 1, mouth: 0, width: 36, round: 49, build: 57,
    height: 38, gap: 46, size: 36, tuft: 55
  }
})
```

这组参数只演示接口。请按住户的实际特征传参。六个颜色取十六进制，耳形、发型、配饰、服装、尾巴、嘴型使用 [companion.js](src/companion.js) 中 choices 表的零起始序号，头宽、脸宽、体宽、身长、眼距、眼睛大小、绒毛用 0 至 100 的数值。关节动画在同一具角色上切换。已有 GLB 仍按自身动画片段播放。

参考图走本地轮廓与颜色估算，不能从一张图准确反推复杂几何和遮挡。编辑器只在对照时显示原图，保存时保留造型参数。旧版成功读取的头像和立绘会迁移为参数。通过上面的开发者打包工具写入私人副本的原始素材仍然在该文件中，请勿公开上传。

造型参数或手动导入的 GLB 保存在当前浏览器的 IndexedDB，按页面路径区分。没有存储权限时仅本次有效。私人 HTML 中预先嵌入的形象在重新打开时优先。宿主和本地入口都需要实际素材，本项目没有接管 Muse 账号。

![暮色公馆，室内沙发视角，使用内置炭黑毛绒装扮](preview/inside.png)

## 住进来以后

- **六套风格**共用一套家具布局和走动路线。松间木屋、潮汐海岸、樱庭和室、霓虹天台、极光雪境、暮色公馆各有窗景、材质配色和陈设细节。点左上角可取房名、改昵称和开关猫咪陪伴。
- **两种镜头**。屋外拖动旋转，滚轮或双指缩放，可以跟随角色、复位。点「走进房间」切换到室内，拖动环顾，用摇杆、WASD 或方向键移动。可直达书桌、沙发、窗前、卧室和唱机，按 Esc 或「返回」退出。
- **日常互动**。点伙伴打招呼、摸猫、开合窗帘、点灯、播放黑胶。点击电脑、茶几和床可直接安排活动。可隐藏界面或将当前视角保存为 PNG。
- **时间与气氛**。跟随设备时间或选清晨、白天、黄昏、夜晚。可以模拟晴雨雪，单独开关环境声。自然作息在 23 点至次日 7 点优先睡觉，手动选择会接管动作。

![霓虹天台，夜间灯光和城市窗景](preview/night.png)

## 本地使用与开发

在支持 WebGL 2 的现代浏览器中打开 `index.html`，或放到静态托管。手机文件预览器可能禁止脚本。设置里的「复制给 Muse」默认生成完整文字，仅使用白名单内的风格名称。链接分享位于折叠选项中，指向公开设计稿。修改源码后运行 `npm ci` 和 `npm run build`，会重新打包根目录的公共模板。请保留整个 [src](src) 目录和根目录的 [SPACE.txt](SPACE.txt)。该文件在构建时内嵌，运行时无需联网读取。修改设计文字时，请同步更新 README 的完整版文字框。


## 任务联动

`window.MuseRoom.setTaskStatus(status)` 是本项目内置的同页面入口，不是 Muse 官方 API。只需传入状态枚举，不传任务内容或登录信息。宿主可在状态变化时调用，持续任务至少每 60 秒更新一次。两分钟没有信号时返回模拟作息。手动与演示模式保留用户控制权，收到有效状态后可从设置切回联动。

| 宿主传入值 | 行为 |
| --- | --- |
| working | 在工位敲键盘 |
| thinking | 抬头思考 |
| waiting | 到窗边等待 |
| idle | 沙发阅读 |
| sleeping | 关闭电脑与室内灯光，躺下休息 |
| completed | 到房间中央伸展挥手 |

信号有效只表示宿主发送了受支持的状态，不代表已认证任务的真实性。若没有可用接口，房间不会自行读取聊天或推测任务。计时仅统计本页可见时角色在工位工作的时长，包括模拟和手动操作，不代表真实任务用时。

## 保存、天气和隐私

- 偏好、最近的手动动作和当日计时使用当前浏览器的 localStorage。若宿主禁用存储，会提示仅本次有效。不会跨设备同步，不会在关闭页面后继续运行。省电模式限制像素比和帧率，并关闭动态阴影。
- 天气默认关闭。点击授权后，页面向 [Open-Meteo](https://open-meteo.com/) 发送保留一位小数的经纬度并获取气温和天气，每 30 分钟更新。坐标不写入本地存储。拒绝定位或断网不影响房间。定位通常需要 HTTPS 或本机环境。对外商用前请核对 [Open-Meteo 使用条款](https://open-meteo.com/en/terms)。
- 依赖 Three.js r170，许可见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。灵感来自 [@Juzi6869 的介绍](https://x.com/Juzi6869/status/2136749727202922758) 和 [@310u8 的房间概念](https://x.com/310u8/status/2136250578976096551)。内置场景、角色和音乐为本项目制作。用户导入的素材权利归各自权利人。项目独立制作，未获 Muse 官方背书。

## 开发自检

安装依赖后运行 `node check.mjs` 生成仅供本地测试的 check.html。在没有已保存住户的独立浏览器配置中首次打开测试页，先在控制台运行 `roomTest.classic()`，检查连体模型、骨骼、六种姿势和省电模式的绒毛细节。再运行 `roomTest.sweep()`，检查六种动作的 36 组切换与快速改选，检查中心点是否越界或穿过茶几范围。测试会改变本地计时和偏好，建议使用独立浏览器配置。正常结果为 `[5, "settle", 1]`。再运行 `await roomTest.v2()`，检查 24 种房间与光照组合、六个室内机位及无效模型回退。执行 `await roomTest.character()` 用合成图验证长耳、毛色、衣色、立体几何、无图像贴片以及六种动作对同一角色的驱动。正式版不包含测试入口。
