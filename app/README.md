# 吉林房产网 App 打包指南

## 项目结构

```
daikan58-app/
├── manifest.json     ← App 配置（App名称、图标、包名、权限）
├── pages.json        ← 页面路由配置
├── App.vue           ← 入口组件
├── main.js           ← 入口 JS
├── pages/
│   └── web/
│       └── web.vue   ← 主页面（WebView 加载 daikan58.cn）
└── README.md         ← 本说明
```

## 打包步骤（HBuilderX 云打包）

### 第一步：下载 HBuilderX

👉 https://www.dcloud.io/hbuilderx.html

选择 **Windows 64位** 版本，下载后正常安装。

---

### 第二步：用 HBuilderX 打开项目

1. 打开 HBuilderX
2. 菜单：**文件** → **导入** → **从本地项目导入**
3. 选择文件夹：`C:\Users\Administrator\WorkBuddy\Claw\daikan58-app`
4. 左侧项目管理器出现「吉林房产网」即成功

---

### 第三步：配置 App 图标（可选）

> 如果跳过这步，使用默认图标也能打包。

1. 准备一张 **1024×1024** 的 PNG 图片（App Logo）
2. 在 HBuilderX 中右键项目 → **发行** → **生成应用资源图片**
3. 按提示上传图片，自动生成各尺寸图标

---

### 第四步：云打包

1. 在 HBuilderX 中点击顶部菜单：**发行**
2. 选择 **原生App-云打包**
3. 打包平台：**Android**
4. 证书：
   - 选择「使用公共测试证书（DClouud）」→ **免证书**，直接打包（有效期1年）
   - 或上传自己的签名证书（永久有效）
5. 打勾 **Android（本体安装包）**
6. 点击 **打包**

> 首次打包需要登录 DCloud 账号（免费注册），每天有 **3次** 免费云打包额度。

---

### 第五步：下载 APK

打包成功后，点击「查看」或「下载」获取 APK 文件。

---

## 常见问题

### Q: 打包失败怎么办？
检查 manifest.json 里的 `appid` 是否被占用，改为随机值（如 `__UNI__DAIKAN58A`）。

### Q: 如何永久有效（不用每年重装）？
上传自己的 Android 签名证书（.jks 或 .keystore），打包时选择该证书。

### Q: 能上架应用宝/华为应用市场吗？
能。拿到签名证书后，在各应用市场开发者后台提交 APK 即可。

### Q: iOS 能打包吗？
能，但需要 Mac 电脑或云打包服务（收费）。
