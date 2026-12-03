"""串口响应延迟实测工具（手动运行，会让电机转动）

用途：量化"直走一段时间后请求转向"的延迟，验证固件修复是否生效。

用法（在 PyCharm 里直接 Run，或在终端）：
    .venv\\Scripts\\python.exe serial_latency_test.py

安全前提：车轮必须架空。脚本会先正转 3 秒，再做左右转向各一次。

判定标准：
  - "Moving forward" 只应打印 1 次（说明心跳去重生效）
  - 转向延迟应 < 600ms（修复前约 5000ms 或超时无响应）
"""

import sys
import time

import serial

PORT = "COM8"          # 换 USB 口后改这里
BAUD = 9600
HEARTBEAT_S = 1.0       # 与 serial_link.py 的心跳间隔一致
FORWARD_SECONDS = 3.0
TURN_WAIT_LIMIT = 3.0   # 超过这个时间还没转起来，判为失败


def read_lines(port, window):
    """在 window 秒内收下所有行，返回 (行列表, 每行的到达时刻)。"""
    got = []
    deadline = time.time() + window
    while time.time() < deadline:
        line = port.readline()
        if line:
            text = line.decode("utf-8", "replace").strip()
            if text:
                got.append((text, time.time()))
    return got


def send(port, cmd):
    port.write((cmd + "\n").encode("ascii"))
    port.flush()


def wait_for(port, token, limit, heartbeat_cmd, heartbeat_s=HEARTBEAT_S):
    """持续发心跳（模拟真实运行），等到 token 出现，返回耗时秒数或 None。"""
    start = time.time()
    last_beat = start
    while time.time() - start < limit:
        now = time.time()
        if now - last_beat >= heartbeat_s:
            send(port, heartbeat_cmd)
            last_beat = now
        for text, at in read_lines(port, 0.05):
            print("    fw:", text)
            if token in text:
                return at - start
    return None


def main():
    print("=" * 58)
    print("串口响应延迟实测  —— 请确认车轮已架空！")
    print("=" * 58)
    for i in (3, 2, 1):
        print(f"  {i} 秒后开始…")
        time.sleep(1)

    port = serial.Serial(PORT, BAUD, timeout=0.1)
    time.sleep(2.2)                  # 等 Arduino 复位完成
    port.reset_input_buffer()

    print("\n[1] 前进 %.0f 秒，心跳每 %.1f 秒一次（模拟真实运行）" % (FORWARD_SECONDS, HEARTBEAT_S))
    send(port, "F")
    forward_lines = read_lines(port, FORWARD_SECONDS)
    for text, _ in forward_lines:
        print("    fw:", text)
    repeats = sum(1 for text, _ in forward_lines if "Moving forward" in text)
    print("    → 心跳期间打印 'Moving forward' %d 次（修复后应为 0，含首次共 1 次）" % repeats)

    results = {}
    for label, cmd, token in (("左转", "L", "Turning left"), ("右转", "R", "Turning right")):
        print("\n[2] 直走中请求%s" % label)
        delay = wait_for(port, token, TURN_WAIT_LIMIT, cmd)
        results[label] = delay
        if delay is None:
            print("    ✗ %.1f 秒内没有转起来（失败）" % TURN_WAIT_LIMIT)
        else:
            print("    ✓ 延迟 %.0f ms" % (delay * 1000))
        send(port, "S")
        time.sleep(0.6)
        port.reset_input_buffer()

    send(port, "S")
    send(port, "S")
    time.sleep(0.2)
    port.close()

    print("\n" + "=" * 58)
    print("结果汇总")
    print("=" * 58)
    for label, delay in results.items():
        print("  %s延迟: %s" % (label, "无响应" if delay is None else "%.0f ms" % (delay * 1000)))
    ok = all(d is not None and d < 0.6 for d in results.values())
    print("\n结论:", "✓ 通过（响应正常）" if ok else "✗ 未通过，把上面的输出发出来")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
