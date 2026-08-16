#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
番茄钟 - 桌面番茄工作法计时器
Pomodoro Timer - A clean desktop Pomodoro technique timer

功能 / Features:
  - 25分钟工作 / 5分钟短休息 / 15分钟长休息
  - 环形进度条倒计时显示
  - 开始、暂停、重置控制
  - 会话计数追踪
  - 桌面通知 + 声音提醒
  - 窗口置顶开关
  - 可自定义时长
  - 迷你模式

依赖 / Dependencies: 仅 Python 标准库 (tkinter, winsound/playsound)
"""

import tkinter as tk
from tkinter import ttk, messagebox
import time
import threading
import os
import sys

# ── 平台检测 ──────────────────────────────────────────────
IS_WINDOWS = sys.platform == "win32"
IS_MAC = sys.platform == "darwin"

# ── 声音播放 ──────────────────────────────────────────────
def play_sound():
    """跨平台播放提示音"""
    try:
        if IS_WINDOWS:
            import winsound
            for freq in (523, 659, 784, 1047):
                winsound.Beep(freq, 150)
        elif IS_MAC:
            os.system("afplay /System/Library/Sounds/Glass.aiff 2>/dev/null")
        else:
            os.system("paplay /usr/share/sounds/freedesktop/stereo/complete.oga 2>/dev/null || "
                      "aplay /usr/share/sounds/alsa/Front_Center.wav 2>/dev/null || "
                      "echo -e '\a'")
    except Exception:
        pass


# ── 通知弹出 ──────────────────────────────────────────────
def show_notification(title, message):
    """跨平台桌面通知"""
    try:
        if IS_WINDOWS:
            from win10toast import ToastNotifier  # 可选依赖
            ToastNotifier().show_toast(title, message, duration=5, threaded=True)
    except ImportError:
        pass

    try:
        if IS_MAC:
            os.system(f'''osascript -e 'display notification "{message}" with title "{title}"' ''')
        elif IS_WINDOWS:
            import subprocess
            subprocess.run([
                "powershell", "-Command",
                f"[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications,"
                f" ContentType = WindowsRuntime] > $null;"
                f"$template = [Windows.UI.Notifications.ToastNotificationManager]::"
                f"GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02);"
                f"$template.GetElementsByTagName('text')[0].AppendChild("
                f"$template.CreateTextNode('{title}')) > $null;"
                f"$template.GetElementsByTagName('text')[1].AppendChild("
                f"$template.CreateTextNode('{message}')) > $null;"
            ], shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            os.system(f'notify-send "{title}" "{message}" 2>/dev/null')
    except Exception:
        pass


# ═══════════════════════════════════════════════════════════
#  主应用类
# ═══════════════════════════════════════════════════════════

class PomodoroApp:
    """番茄钟主应用"""

    # ── 默认时长 (秒) ──
    WORK_TIME = 25 * 60       # 25 分钟
    SHORT_BREAK = 5 * 60      # 5 分钟
    LONG_BREAK = 15 * 60      # 15 分钟
    LONG_BREAK_INTERVAL = 4   # 每 4 个番茄后长休息

    # ── 颜色主题 ──
    COLOR_WORK = "#E74C3C"         # 番茄红 - 工作
    COLOR_WORK_DARK = "#C0392B"    # 深红 - 按钮按下
    COLOR_SHORT_BREAK = "#2ECC71"  # 翠绿 - 短休息
    COLOR_LONG_BREAK = "#3498DB"   # 蓝色 - 长休息
    COLOR_PAUSE = "#F39C12"        # 橙色 - 暂停
    COLOR_BG = "#1E1E2E"           # 深色背景
    COLOR_SURFACE = "#2B2B3D"      # 表面色
    COLOR_TEXT = "#CDD6F4"         # 文字色
    COLOR_SUBTEXT = "#6C7086"      # 次要文字
    COLOR_RING_BG = "#3B3B50"      # 进度环背景
    COLOR_BUTTON = "#45475A"       # 按钮色
    COLOR_BUTTON_HOVER = "#585B70"

    # ── 字体 ──
    FONT_UI = "Microsoft YaHei UI"
    FONT_MONO = "Consolas"
    FONT_DOT = "Arial"

    # ── 模式配置 (单一数据源) ──
    MODE_COLORS = {
        "work": COLOR_WORK,
        "short_break": COLOR_SHORT_BREAK,
        "long_break": COLOR_LONG_BREAK,
    }
    MODE_LABELS = {
        "work": "🍅 专注工作",
        "short_break": "☕ 短休息",
        "long_break": "🌴 长休息",
    }
    MODE_BUTTON_TEXTS = {
        "work": "🍅 工作",
        "short_break": "☕ 短休",
        "long_break": "🌴 长休",
    }

    def __init__(self):
        self.root = tk.Tk()
        self.root.title("🍅 番茄钟")
        self.root.geometry("420x580")
        self.root.resizable(False, False)
        self.root.configure(bg=self.COLOR_BG)

        try:
            self.root.iconbitmap(default="tomato.ico")
        except Exception:
            pass

        # ── 状态变量 ──
        self.remaining = self.WORK_TIME
        self.total_duration = self.WORK_TIME
        self.is_running = False
        self.is_paused = False
        self.current_mode = "work"
        self.session_count = 0
        self.always_on_top = tk.BooleanVar(value=True)

        # ── 构建界面 ──
        self._build_ui()

        # ── 置顶 ──
        self.root.attributes("-topmost", True)

        # ── 定时器线程 ──
        self._timer_thread = None
        self._stop_event = threading.Event()

        # ── 绑定关闭事件 ──
        self.root.protocol("WM_DELETE_WINDOW", self._on_close)

    # ── 按钮工厂 ──────────────────────────────────────

    def _create_button(self, parent, text, command, style="secondary",
                       font_size=None, bold=False, padx=None, pady=None,
                       side=None, padx_pack=None, **kwargs):
        """统一的按钮创建工厂。

        Args:
            style: "primary" (主题色) 或 "secondary" (灰色)
        """
        if style == "primary":
            bg, fg, abg, afg = self.COLOR_WORK, "white", self.COLOR_WORK_DARK, "white"
        else:
            bg, fg, abg, afg = self.COLOR_BUTTON, self.COLOR_TEXT, self.COLOR_BUTTON_HOVER, self.COLOR_TEXT

        # 默认值
        if font_size is None:
            font_size = 12 if bold else 10
        if padx is None:
            padx = 24 if bold else 16
        if pady is None:
            pady = 10 if bold else 6

        font = (self.FONT_UI, font_size, "bold" if bold else "normal")
        btn = tk.Button(
            parent, text=text, font=font,
            bg=bg, fg=fg, activebackground=abg, activeforeground=afg,
            relief="flat", bd=0, cursor="hand2",
            padx=padx, pady=pady, command=command, **kwargs,
        )
        if side is not None:
            btn.pack(side=side, padx=padx_pack if padx_pack is not None else 5)
        return btn

    def _create_label(self, parent, text, font_size=11, fg=None, bold=False,
                      anchor=None, width=None, **kwargs):
        """统一的标签创建辅助。"""
        if fg is None:
            fg = self.COLOR_TEXT
        font = (self.FONT_UI, font_size, "bold" if bold else "normal")
        lbl = tk.Label(parent, text=text, font=font, fg=fg, bg=self.COLOR_BG, **kwargs)
        if anchor:
            lbl.config(anchor=anchor)
        if width:
            lbl.config(width=width)
        return lbl

    # ── 界面构建 ──────────────────────────────────────

    def _build_ui(self):
        """构建完整用户界面"""
        # 标题栏
        title_frame = tk.Frame(self.root, bg=self.COLOR_BG)
        title_frame.pack(pady=(25, 5))

        self.mode_label = self._create_label(
            title_frame, self.MODE_LABELS["work"],
            font_size=16, fg=self.COLOR_WORK, bold=True,
        )
        self.mode_label.pack()

        # ── 环形进度条画布 ──
        self.canvas_size = 280
        self.canvas = tk.Canvas(
            self.root,
            width=self.canvas_size,
            height=self.canvas_size,
            bg=self.COLOR_BG,
            highlightthickness=0,
        )
        self.canvas.pack(pady=10)

        # 预创建环形进度条元素（后续通过 itemconfig 更新，避免每秒删除重建）
        cx = self.canvas_size // 2
        cy = self.canvas_size // 2
        r = 110
        thickness = 12

        self._ring_bg = self.canvas.create_arc(
            cx - r, cy - r, cx + r, cy + r,
            start=0, extent=359.9,
            style="arc", outline=self.COLOR_RING_BG, width=thickness,
        )
        self._ring_progress = self.canvas.create_arc(
            cx - r, cy - r, cx + r, cy + r,
            start=90, extent=-359.9,
            style="arc", outline=self.COLOR_WORK, width=thickness,
        )
        dot_r = 6
        self._ring_dot = self.canvas.create_oval(
            cx - dot_r, cy - r - dot_r,
            cx + dot_r, cy - r + dot_r,
            fill=self.COLOR_WORK, outline="",
        )

        # ── 时间显示 (在画布中央) ──
        self.time_text = self.canvas.create_text(
            self.canvas_size // 2,
            self.canvas_size // 2 - 8,
            text=self._format_time(self.remaining),
            font=(self.FONT_MONO, 44, "bold"),
            fill=self.COLOR_TEXT,
        )

        # ── 会话计数 (画布中央下方) ──
        self.session_text = self.canvas.create_text(
            self.canvas_size // 2,
            self.canvas_size // 2 + 42,
            text="🍅 × 0",
            font=(self.FONT_UI, 12),
            fill=self.COLOR_SUBTEXT,
        )

        # ── 控制按钮 ──
        btn_frame = tk.Frame(self.root, bg=self.COLOR_BG)
        btn_frame.pack(pady=15)

        self.start_btn = self._create_button(
            btn_frame, "▶  开始", self._toggle_timer,
            style="primary", font_size=12, bold=True, padx=24, pady=10,
            side="left",
        )
        self.reset_btn = self._create_button(
            btn_frame, "↺  重置", self._reset,
            style="secondary", font_size=12, padx=24, pady=10,
            side="left",
        )

        # ── 模式切换按钮 ──
        mode_frame = tk.Frame(self.root, bg=self.COLOR_BG)
        mode_frame.pack(pady=5)

        self.work_btn = self._create_button(
            mode_frame, self.MODE_BUTTON_TEXTS["work"],
            lambda: self._switch_mode("work"),
            style="primary", font_size=10, padx=16, pady=6,
            side="left", padx_pack=3,
        )
        self.short_break_btn = self._create_button(
            mode_frame, self.MODE_BUTTON_TEXTS["short_break"],
            lambda: self._switch_mode("short_break"),
            style="secondary", font_size=10, padx=16, pady=6,
            side="left", padx_pack=3,
        )
        self.long_break_btn = self._create_button(
            mode_frame, self.MODE_BUTTON_TEXTS["long_break"],
            lambda: self._switch_mode("long_break"),
            style="secondary", font_size=10, padx=16, pady=6,
            side="left", padx_pack=3,
        )

        # ── 进度圆点 ──
        self.dots_frame = tk.Frame(self.root, bg=self.COLOR_BG)
        self.dots_frame.pack(pady=10)
        self.dot_labels = []
        self._build_dots()

        # ── 底部设置栏 ──
        bottom_frame = tk.Frame(self.root, bg=self.COLOR_BG)
        bottom_frame.pack(side="bottom", fill="x", padx=20, pady=15)

        self.pin_check = tk.Checkbutton(
            bottom_frame,
            text="📌 置顶",
            variable=self.always_on_top,
            font=(self.FONT_UI, 9),
            fg=self.COLOR_SUBTEXT,
            bg=self.COLOR_BG,
            selectcolor=self.COLOR_SURFACE,
            activebackground=self.COLOR_BG,
            activeforeground=self.COLOR_TEXT,
            command=self._toggle_always_on_top,
        )
        self.pin_check.pack(side="left")

        self._create_button(
            bottom_frame, "⚙ 设置", self._open_settings,
            style="secondary", font_size=9, bold=False, padx=12, pady=4,
            side="right",
        )

    def _build_dots(self):
        """创建 / 重建进度圆点"""
        for dot in self.dot_labels:
            dot.destroy()
        self.dot_labels.clear()
        for i in range(self.LONG_BREAK_INTERVAL):
            dot = tk.Label(
                self.dots_frame,
                text="○",
                font=(self.FONT_DOT, 16),
                fg=self.COLOR_SUBTEXT,
                bg=self.COLOR_BG,
            )
            dot.pack(side="left", padx=4)
            self.dot_labels.append(dot)

    # ── 绘制方法 ──────────────────────────────────────

    def _draw_progress_ring(self, ratio):
        """更新环形进度条（仅修改 extent / fill，不删除重建）

        Args:
            ratio: 0.0 ~ 1.0, 剩余时间比例
        """
        color = self._get_current_color()

        if ratio <= 0:
            self.canvas.itemconfig(self._ring_progress, state="hidden")
            self.canvas.itemconfig(self._ring_dot, state="hidden")
        else:
            self.canvas.itemconfig(self._ring_progress, state="normal",
                                   extent=-ratio * 360, outline=color)
            self.canvas.itemconfig(self._ring_dot, state="normal", fill=color)

    def _get_current_color(self):
        """获取当前模式对应颜色 (O(1) 字典查找，无分配)"""
        return self.MODE_COLORS[self.current_mode]

    @staticmethod
    def _format_time(seconds):
        """秒数 → MM:SS 格式"""
        m, s = divmod(max(0, int(seconds)), 60)
        return f"{m:02d}:{s:02d}"

    # ── 定时器逻辑 ────────────────────────────────────

    def _toggle_timer(self):
        """开始 / 暂停切换"""
        if not self.is_running:
            self._start()
        else:
            self._pause()

    def _update_start_button(self):
        """集中管理开始按钮的文本和颜色"""
        if self.is_running:
            self.start_btn.config(text="⏸  暂停", bg=self.COLOR_PAUSE)
        elif self.is_paused:
            self.start_btn.config(text="▶  继续", bg=self.COLOR_WORK)
        else:
            self.start_btn.config(text="▶  开始", bg=self.COLOR_WORK)

    def _start(self):
        """开始计时"""
        if self.remaining <= 0:
            self._reset_current_mode()

        self.is_running = True
        self.is_paused = False
        self._update_start_button()
        self._update_mode_button_styles()

        self._stop_event.clear()
        self._timer_thread = threading.Thread(target=self._countdown, daemon=True)
        self._timer_thread.start()

    def _pause(self):
        """暂停计时"""
        self.is_running = False
        self.is_paused = True
        self._stop_event.set()
        self._update_start_button()

    def _reset(self):
        """重置当前阶段"""
        self._stop_event.set()
        self.is_running = False
        self.is_paused = False
        self._update_start_button()
        self._reset_current_mode()
        self._update_display()

    def _countdown(self):
        """计时线程 - 每秒减一"""
        while not self._stop_event.is_set() and self.remaining > 0:
            time.sleep(1)
            if self._stop_event.is_set():
                return
            self.remaining -= 1
            self.root.after(0, self._update_display)

        if self.remaining <= 0:
            self.root.after(0, self._on_timer_end)

    def _on_timer_end(self):
        """计时结束处理"""
        self.is_running = False
        self.is_paused = False
        self._update_start_button()

        # 播放声音
        threading.Thread(target=play_sound, daemon=True).start()

        if self.current_mode == "work":
            # 完成一个番茄
            self.session_count += 1
            self._update_dots()
            show_notification(
                "🍅 番茄完成！",
                f"已专注 {self.WORK_TIME // 60} 分钟。共完成 {self.session_count} 个番茄。",
            )

            # 判断下一个是长休还是短休
            if self.session_count % self.LONG_BREAK_INTERVAL == 0:
                self._switch_mode("long_break")
                show_notification(
                    "🌴 该长休息了",
                    f"你已经完成了 {self.LONG_BREAK_INTERVAL} 个番茄，"
                    f"休息 {self.LONG_BREAK // 60} 分钟吧！",
                )
            else:
                self._switch_mode("short_break")
        else:
            mode_name = "短休息" if self.current_mode == "short_break" else "长休息"
            show_notification("⏰ 休息结束", f"{mode_name}时间到，准备开始新的番茄！")
            self._switch_mode("work")

        self._update_display()

    def _update_display(self):
        """更新界面显示"""
        ratio = self.remaining / self.total_duration if self.total_duration > 0 else 0
        self._draw_progress_ring(ratio)
        self.canvas.itemconfig(self.time_text, text=self._format_time(self.remaining))
        self.canvas.itemconfig(
            self.session_text,
            text=f"🍅 × {self.session_count}",
        )

    def _reset_current_mode(self):
        """根据当前模式重置剩余时间"""
        durations = {
            "work": self.WORK_TIME,
            "short_break": self.SHORT_BREAK,
            "long_break": self.LONG_BREAK,
        }
        self.remaining = durations[self.current_mode]
        self.total_duration = self.remaining

    # ── 模式切换 ──────────────────────────────────────

    def _switch_mode(self, mode):
        """切换到指定模式"""
        if mode == self.current_mode:
            return  # 已在目标模式，无需操作

        if self.is_running:
            self._stop_event.set()
            self.is_running = False
            self.is_paused = False
            self._update_start_button()

        self.current_mode = mode
        self._reset_current_mode()

        # 更新模式标签
        self.mode_label.config(
            text=self.MODE_LABELS[mode],
            fg=self._get_current_color(),
        )

        self._update_mode_button_styles()
        self._update_display()

    def _update_mode_button_styles(self):
        """更新模式按钮的高亮状态"""
        active_color = self._get_current_color()
        for mode, btn in [
            ("work", self.work_btn),
            ("short_break", self.short_break_btn),
            ("long_break", self.long_break_btn),
        ]:
            if mode == self.current_mode:
                btn.config(bg=active_color, fg="white")
            else:
                btn.config(bg=self.COLOR_BUTTON, fg=self.COLOR_TEXT)

    def _update_dots(self):
        """更新进度圆点"""
        completed = self.session_count % self.LONG_BREAK_INTERVAL
        for i, dot in enumerate(self.dot_labels):
            if i < completed:
                dot.config(text="●", fg=self.COLOR_WORK)
            elif i == completed:
                dot.config(text="◐" if self.is_running else "○", fg=self.COLOR_SUBTEXT)
            else:
                dot.config(text="○", fg=self.COLOR_SUBTEXT)

    # ── 窗口控制 ──────────────────────────────────────

    def _toggle_always_on_top(self):
        """切换窗口置顶"""
        self.root.attributes("-topmost", self.always_on_top.get())

    def _on_close(self):
        """关闭窗口"""
        self._stop_event.set()
        self.root.destroy()

    # ── 设置对话框 ────────────────────────────────────

    def _open_settings(self):
        """打开设置窗口"""
        was_running = self.is_running
        if was_running:
            self._pause()

        DIALOG_W, DIALOG_H = 340, 340
        dialog = tk.Toplevel(self.root)
        dialog.title("⚙ 设置")
        dialog.geometry(f"{DIALOG_W}x{DIALOG_H}")
        dialog.resizable(False, False)
        dialog.configure(bg=self.COLOR_BG)
        dialog.transient(self.root)
        dialog.grab_set()

        # 居中
        dialog.update_idletasks()
        x = self.root.winfo_x() + (self.root.winfo_width() - DIALOG_W) // 2
        y = self.root.winfo_y() + (self.root.winfo_height() - DIALOG_H) // 2
        dialog.geometry(f"+{x}+{y}")

        self._create_label(
            dialog, "自定义时长（分钟）",
            font_size=12, fg=self.COLOR_TEXT, bold=True,
        ).pack(pady=(20, 15))

        entries = {}
        settings = [
            ("🍅 工作时间", "work", self.WORK_TIME // 60),
            ("☕ 短休息", "short_break", self.SHORT_BREAK // 60),
            ("🌴 长休息", "long_break", self.LONG_BREAK // 60),
            ("📊 长休间隔（个番茄）", "interval", self.LONG_BREAK_INTERVAL),
        ]

        for label_text, key, default_val in settings:
            row = tk.Frame(dialog, bg=self.COLOR_BG)
            row.pack(pady=6)

            self._create_label(
                row, label_text, font_size=11, width=18, anchor="e",
            ).pack(side="left", padx=(0, 10))

            var = tk.StringVar(value=str(default_val))
            entry = tk.Entry(
                row,
                textvariable=var,
                font=(self.FONT_MONO, 12),
                width=5,
                justify="center",
                bg=self.COLOR_SURFACE,
                fg=self.COLOR_TEXT,
                insertbackground=self.COLOR_TEXT,
                relief="flat",
                bd=0,
            )
            entry.pack(side="left")
            entries[key] = var

        # 按钮行
        btn_row = tk.Frame(dialog, bg=self.COLOR_BG)
        btn_row.pack(pady=20)

        self._create_button(
            btn_row, "💾 保存",
            lambda: self._save_settings(entries, dialog),
            style="primary", font_size=11, bold=True, padx=24, pady=8,
            side="left",
        )
        self._create_button(
            btn_row, "取消", dialog.destroy,
            style="secondary", font_size=11, padx=24, pady=8,
            side="left",
        )

        dialog.wait_window()

        if was_running:
            self._start()

    def _save_settings(self, entries, dialog):
        """验证并保存设置（从 _open_settings 中提取为独立方法）"""
        try:
            w = int(entries["work"].get())
            s = int(entries["short_break"].get())
            l = int(entries["long_break"].get())
            interval = int(entries["interval"].get())

            if w < 1 or s < 1 or l < 1 or interval < 1:
                raise ValueError("时长必须 ≥ 1 分钟")
            if w > 120 or s > 60 or l > 60:
                raise ValueError("时长不能超过合理范围")

            self.WORK_TIME = w * 60
            self.SHORT_BREAK = s * 60
            self.LONG_BREAK = l * 60
            self.LONG_BREAK_INTERVAL = interval

            self._build_dots()
            self.session_count = 0
            self._switch_mode("work")
            self._update_dots()

            dialog.destroy()
        except ValueError as e:
            messagebox.showwarning("输入错误", str(e), parent=dialog)

    # ── 运行 ──────────────────────────────────────────

    def run(self):
        """启动应用"""
        self.root.mainloop()


# ═══════════════════════════════════════════════════════════
#  入口
# ═══════════════════════════════════════════════════════════

if __name__ == "__main__":
    app = PomodoroApp()
    app.run()
