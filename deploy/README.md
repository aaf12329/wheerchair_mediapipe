# 部署与配置 / Deployment and configuration

## 每一端在哪里跑

| 运行位置 | 源码或组件 | 启动入口 | 职责 |
|---|---|---|---|
| 微信开发者工具、手机微信 | [小程序 JS / WXML / WXSS](../apps/wechat-mini-program/) | `python deploy/run.py mini-program` 后导入该目录 | 注册、登录和资料走 Java。设备、天气和路线使用本地演示数据。 |
| 手机或电脑浏览器 | [Flask 网页模板和 JS](../src/templates/) · [静态资源](../src/static/) | 浏览器打开 Flask 网页地址 | 登录后查看状态和指令记录，使用围栏预览、联系人等网页功能。 |
| 云服务器或开发电脑 | [Flask · Python](../src/server.py) | `python deploy/run.py web`，默认 `127.0.0.1:5000` | 提供网页、会话和模拟监控。登录和注册转给 Java。 |
| 云服务器或开发电脑 | [Spring Boot · Java](../apps/accounts/) | `accounts-build` 后运行 `accounts`，默认 `127.0.0.1:8080/api` | 处理账号注册、密码验证、JWT 和资料，使用 MySQL 保存数据。 |
| 数据库所在主机 | MySQL 8 | 启动 MySQL 服务，再运行 `mysql-init` | 保存用户及应用表，启动 Java 时由 Hibernate 创建或更新表结构。 |
| 轮椅侧的电脑或香橙派 | [Flask · Python](../src/server.py) | `python deploy/run.py device`，默认 `127.0.0.1:9600` | 兼容轮椅设备 HTTP 协议，配置串口后才把动作下发到主控。 |
| 接摄像头的电脑 | [MediaPipe / ONNX · Python](../src/interaction/hand_eye_preview.py) · [模型](../models/) | `python deploy/run.py vision` | 在本机处理摄像头或录像。配置实际串口后可把确认的指令发给主控。 |
| 轮椅主控板 | [STM32F103C8T6 · C](../firmware/stm32_wheelchair/) · [Arduino · C++](../firmware/wheelchair_controller/) | STM32 用 `python deploy/run.py stm32` 编译，Arduino 用各自的工程 | 接收 9600、8N1 串口指令，处理电机输出、停车、低电保护和电池回包。 |

```text
微信小程序 ────────────────► Java 账号服务 ──► MySQL
浏览器 ──► Flask 网页 ─────► Java 账号服务

设备 HTTP 客户端 ──► 轮椅端 Flask ──┐
摄像头 ──► 本机 MediaPipe / ONNX ───┴─► USB 串口 ──► STM32 或 Arduino ──► 电机驱动
```

网页和轮椅端 Flask 是同一份代码的两个启动方式。云端网页的指令记录来自其所在的 Flask 进程。轮椅端的串口数据目前不会同步到云端。一个串口一次由一个进程占用。

## 统一配置文件

先在仓库根目录生成本地配置。命令会生成 MySQL 应用密码、Java JWT 签名密钥和 Flask 会话密钥，已有同名文件时会退出。

```powershell
python deploy/run.py init
```

之后只编辑 `deploy/settings.local.json`。字段和默认值见 [settings.example.json](settings.example.json)。多主机部署时，每台主机可以使用各自的本地文件，通过 `python deploy/run.py --config <文件路径> <组件>` 指定。

| 配置段 | 需要配置什么 |
|---|---|
| `mysql` | 主机、端口、数据库名、应用账号和密码、SSL 模式。 `client` 可填 `mysql` 可执行文件路径，`account_host` 是 MySQL 用户名后的主机规则。 |
| `accounts` | Java 监听地址、端口、JWT 密钥和有效期、Maven 路径、`java_home`。本地演示账号可选，启用时账号服务须监听回环。 |
| `web` | Flask 网页监听地址、端口、会话密钥、Java 账号服务 URL。URL 留空时由 `accounts` 推导。 |
| `device` | 轮椅端 HTTP 地址和端口、允许发指令的客户端 IP。真串口监听局域网地址时必须填写客户端 IP。 |
| `mini_program` | AppID、账号服务 URL、开发者工具域名校验。默认游客预览使用本地 Java；真机使用微信后台已配置的 HTTPS 合法域名。 |
| `vision` | 摄像头编号、可选录像和手势 ONNX 路径。路径留空时使用指定摄像头和仓库里的模型。录像始终用模拟模式。 |
| `hardware` | 串口号和协议、STM32 环境、ADC 参考电压、分压比、左右电机极性。串口留空时用模拟。默认 STM32 台架环境关闭电机输出。 |

小程序的 `runtime.config.js`、`project.config.json` 都由启动器生成，只写入客户端可见的 URL、AppID 和预览选项。修改小程序配置后重新运行 `mini-program`。Git 跟踪示例，本地配置、生成配置和构建输出由 Git 忽略。

## 本机跑通账号和网页

准备 Python 3.10+、MySQL 8、Maven 和 JDK。Java 服务使用 JDK 8 构建和验证过。电脑上有多个 JDK 或 Maven 没有加到 PATH 时，设置 `accounts.java_home` 和 `accounts.maven`。

```powershell
python -m pip install -r deploy/requirements-web.txt
python deploy/run.py mysql-init
python deploy/run.py accounts-build
```

`mysql-init` 使用 MySQL 管理员创建数据库以及独立的应用账号，只授予该数据库的权限。运行时输入管理员密码。已有数据库和账号不会被覆盖，已有账号的密码要与本地配置相符。Java 启动后使用应用账号。

分别在两个终端启动 Java 和 Flask，然后在网页注册一个测试账号。

```powershell
python deploy/run.py accounts
```

```powershell
python deploy/run.py web
```

打开 `http://127.0.0.1:5000/`。 `/ping` 检查 Flask 是否运行。要用浏览器从开发电脑访问同配置的云端回环服务，可以用 SSH 转发，例如 `ssh -NT -L 127.0.0.1:5001:127.0.0.1:5000 user@server`，然后打开 `http://localhost:5001/`。

## 开发者预览、视觉和固件

```powershell
python deploy/run.py mini-program
python -m pip install -r deploy/requirements-vision.txt
python deploy/run.py vision
python deploy/run.py stm32
```

小程序预览由 Java 和 MySQL 处理账号。旧版微信云函数、微信授权登录和短信发送未接到这套部署包。STM32 编译需要 PlatformIO，默认输出在 `firmware/stm32_wheelchair/.pio/build/<环境>/firmware.bin`。使用这份产物烧录才能保留本地配置中的 ADC 和电机极性设置。接线和台架验证见 [STM32 说明](../firmware/stm32_wheelchair/README.md)。

## English quick start

Use `python deploy/run.py init` to create a private local configuration, then edit `deploy/settings.local.json`. Start MySQL, run `mysql-init` and `accounts-build`, and run `accounts` and `web` in separate terminals. Use `mini-program` to generate the WeChat DevTools project configuration. Run `device` or `vision` on the hardware-side host, and use `stm32` to compile the controller firmware. The cloud web profile and default firmware build use simulated or disabled motor outputs.
